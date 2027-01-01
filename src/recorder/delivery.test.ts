import sodium from "libsodium-wrappers";

import { concat, fromUtf8, lengthPrefixed, toBase64Url, utf8 } from "@/bytes/bytes";
import {
  type Answer,
  assertSender,
  deliver,
  DeliveryRefused,
  type DeliveryTools,
  isDelivered,
  newRecording,
  type Recording,
} from "./delivery";
import type { OwnerKey } from "./seal";

const GRANT = { url: "https://scribe.example.com", token: "t", model: "m", language: "pt", keyterms: [] };
const random = (length: number) => Uint8Array.from(sodium.randombytes_buf(length));

type Box = { publicKey: Uint8Array; privateKey: Uint8Array };

function ownerWith(box: Box, version = 1): OwnerKey {
  return {
    email: "ana@example.com",
    version,
    publicIdentity: toBase64Url(concat([box.publicKey, new Uint8Array(32)])),
    accountSignature: "",
    endorsement: null,
  };
}

function openPart(box: Box, meetingId: string, place: string, sealed: Uint8Array): Uint8Array {
  const key = sodium.crypto_box_seal_open(sealed.subarray(0, 80), box.publicKey, box.privateKey);
  return sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
    null,
    sealed.subarray(111),
    concat([
      utf8("zumzum/content/v1"),
      lengthPrefixed(utf8(meetingId)),
      lengthPrefixed(utf8(place)),
    ]),
    sealed.subarray(87, 111),
    key,
  );
}

function setup(audio: Uint8Array) {
  const box = sodium.crypto_box_keypair();
  const server = {
    box,
    audio,
    meetings: 0,
    opened: [] as unknown[],
    parts: new Map<string, Uint8Array>(),
    ended: [] as string[],
    refuse: null as ((path: string) => Answer | null) | null,
    saved: null as Recording | null,
    fresh: null as OwnerKey | null,
    heard: 0,
  };
  const request: DeliveryTools["request"] = async (_method, path, body) => {
    const refused = server.refuse?.(path);
    if (refused) {
      return refused;
    }
    if (path === "/api/meetings") {
      server.meetings += 1;
      server.opened.push(body);
      return { status: 201, body: { id: `m${server.meetings}` } };
    }
    if (path.endsWith("/stop")) {
      server.ended.push(path);
      return { status: 200, body: {} };
    }
    if (path === "/api/transcription/token") {
      return { status: 200, body: GRANT };
    }
    const [, meeting, kind, seq] = /meetings\/(\w+)\/sealed\/(\w+)\/(\d+)/.exec(path) ?? [];
    server.parts.set(`${meeting} web/${kind}/mic/${seq}`, body as Uint8Array);
    return { status: 200, body: { ok: true } };
  };
  const tools: DeliveryTools = {
    request,
    random,
    read: async (_id, offset, length) => server.audio.subarray(offset, offset + length),
    transcribe: async () => {
      server.heard += 1;
      return [
        { text: "Bom", start: 0, end: 0.3, speaker_id: "a" },
        { text: " ", type: "spacing" },
        { text: "dia.", start: 0.3, end: 0.6, speaker_id: "a" },
        { text: "Oi.", start: 1, end: 1.2, speaker_id: "b" },
      ];
    },
    refreshOwner: async () => server.fresh,
    save: async (recording) => {
      server.saved = recording;
    },
  };
  const received = (meeting: string) =>
    [...server.parts]
      .filter(([name]) => name.startsWith(`${meeting} web/audio`))
      .map(([name, sealed]) => {
        const plain = openPart(server.box, meeting, name.split(" ")[1] ?? "", sealed);
        const end = 4 + new DataView(plain.buffer, plain.byteOffset).getUint32(0, false);
        return { header: JSON.parse(fromUtf8(plain.subarray(4, end))), audio: plain.subarray(end) };
      });
  const recording = newRecording(
    { id: "r1", startedAt: 1000, mime: "audio/ogg" },
    ownerWith(box),
  );
  return { server, tools, recording, received };
}

beforeAll(() => sodium.ready);

it("sends what is new while the meeting goes on, then closes it with the text", async () => {
  const { server, tools, recording, received } = setup(random(1000));
  const first = await deliver({ ...recording, recordedMs: 4000 }, tools);
  expect(first).toMatchObject({ meetingId: "m1", sentBytes: 1000, parts: 1, cutMs: 4000, ended: false });

  const more = random(600);
  server.audio = concat([server.audio, more]);
  const last = await deliver({ ...first, recordedMs: 9000, closed: true }, tools);

  expect(isDelivered(last)).toBe(true);
  expect(server.saved).toEqual(last);
  expect(server.ended).toEqual(["/api/meetings/m1/stop"]);
  const parts = received("m1");
  expect(concat(parts.map(({ audio }) => audio))).toEqual(server.audio);
  expect(parts.map(({ header }) => header)).toEqual([
    { v: 1, take: 0, part: 0, startedAt: 1000, offsetMs: 0, mime: "audio/ogg" },
    { v: 1, take: 0, part: 1, startedAt: 1000, offsetMs: 4000, mime: "audio/ogg" },
  ]);
  const text = server.parts.get("m1 web/transcript/mic/0") ?? new Uint8Array();
  expect(JSON.parse(fromUtf8(openPart(server.box, "m1", "web/transcript/mic/0", text)))).toEqual({
    v: 1,
    take: 0,
    lines: [
      { speaker: 1, text: "Bom dia.", startMs: 0, endMs: 600 },
      { speaker: 2, text: "Oi.", startMs: 1000, endMs: 1200 },
    ],
  });
});

it("says which meeting of the calendar it is, and the name only inside the first sealed part", async () => {
  const { server, tools, recording, received } = setup(random(1000));
  const named = { ...recording, title: "Planejamento", eventId: "abc_20270104T120000Z" };
  const first = await deliver({ ...named, recordedMs: 4000 }, tools);
  server.audio = concat([server.audio, random(600)]);
  await deliver({ ...first, closed: true }, tools);
  expect(server.opened).toEqual([expect.objectContaining({ calendarEventId: "abc_20270104T120000Z" })]);
  expect(JSON.stringify(server.opened)).not.toContain("Planejamento");
  expect(received("m1").map(({ header }) => header.title)).toEqual(["Planejamento", undefined]);
});

it("sends whole milliseconds, because the iPhone clock brings decimals", async () => {
  const { server, tools, recording, received } = setup(random(1000));
  const first = await deliver(
    { ...recording, startedAt: 1798664460654.394, recordedMs: 4000.6 },
    tools,
  );
  server.audio = concat([server.audio, random(600)]);
  await deliver({ ...first, closed: true }, tools);
  expect(received("m1").map(({ header }) => [header.startedAt, header.offsetMs])).toEqual([
    [1798664460654, 0],
    [1798664460654, 4001],
  ]);
});

it("sends one part per call while the file keeps growing", async () => {
  const { server, tools, recording } = setup(random(100));
  const read = tools.read;
  tools.read = async (...args) => {
    const bytes = await read(...args);
    server.audio = concat([server.audio, random(100)]);
    return bytes;
  };
  const first = await deliver(recording, tools);
  expect(first).toMatchObject({ parts: 1, sentBytes: 100 });
});

it("opens no meeting when nothing was recorded", async () => {
  const { server, tools, recording } = setup(new Uint8Array());
  const done = await deliver({ ...recording, closed: true }, tools);
  expect(isDelivered(done)).toBe(true);
  expect(server.meetings).toBe(0);
});

it("cuts a long audio in parts the server accepts", async () => {
  const { server, tools, recording, received } = setup(new Uint8Array(1_300_000).fill(5));
  await deliver({ ...recording, closed: true }, tools);
  expect(received("m1").map(({ audio }) => audio.byteLength)).toEqual([524288, 524288, 251424]);
  expect([...server.parts.values()].every((part) => part.byteLength < 2 * 1024 * 1024)).toBe(true);
});

it("goes on from where it stopped when the network comes back", async () => {
  const { server, tools, recording, received } = setup(new Uint8Array(1_300_000).fill(5));
  server.refuse = (path) => (path.includes("/audio/1") ? { status: 502, body: null } : null);
  await expect(deliver({ ...recording, closed: true }, tools)).rejects.not.toBeInstanceOf(DeliveryRefused);
  expect(server.saved).toMatchObject({ sentBytes: 524288, parts: 1 });

  server.refuse = null;
  const done = await deliver(server.saved as Recording, tools);
  expect(isDelivered(done)).toBe(true);
  expect(server.meetings).toBe(1);
  expect(concat(received("m1").map(({ audio }) => audio)).byteLength).toBe(1_300_000);
});

it("seals again with the new key when the account changed it", async () => {
  const { server, tools, recording } = setup(random(10));
  const box = sodium.crypto_box_keypair();
  server.fresh = ownerWith(box, 2);
  server.refuse = (path) =>
    path.includes("keyVersion=1") ? { status: 409, body: { error: "stale-key" } } : null;
  await deliver({ ...recording, closed: true }, tools);
  const sealed = server.parts.get("m1 web/audio/mic/0") ?? new Uint8Array();
  expect(openPart(box, "m1", "web/audio/mic/0", sealed).byteLength).toBeGreaterThan(10);
});

it("stops when the new key is not confirmed", async () => {
  const { server, tools, recording } = setup(random(10));
  server.refuse = (path) =>
    path.includes("/sealed/") ? { status: 409, body: { error: "stale-key", message: "mudou" } } : null;
  await expect(deliver({ ...recording, closed: true }, tools)).rejects.toThrow("mudou");
});

it("opens another meeting when the computer closed the first one without the audio", async () => {
  const { server, tools, recording, received } = setup(random(50));
  server.refuse = (path) =>
    path.includes("/m1/sealed/") ? { status: 409, body: { error: "built" } } : null;
  const done = await deliver({ ...recording, closed: true }, tools);
  expect(done).toMatchObject({ meetingId: "m2", restarts: 1 });
  expect(concat(received("m2").map(({ audio }) => audio))).toEqual(server.audio);
});

it("leaves the text to the computer when the server has no transcriber", async () => {
  const { server, tools, recording } = setup(random(10));
  server.refuse = (path) => (path.endsWith("/token") ? { status: 503, body: null } : null);
  const done = await deliver({ ...recording, closed: true }, tools);
  expect(done.transcript).toBe("left");
  expect(isDelivered(done)).toBe(true);
});

it("tries the text three times and then leaves it to the computer", async () => {
  const { server, tools, recording } = setup(random(10));
  const failing = {
    ...tools,
    transcribe: async () => {
      server.heard += 1;
      throw new Error("offline");
    },
  };
  let current: Recording = { ...recording, closed: true };
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await expect(deliver(current, failing)).rejects.toThrow("offline");
    current = server.saved as Recording;
  }
  expect((await deliver(current, failing)).transcript).toBe("left");
  expect(server.heard).toBe(3);
  expect(server.ended).toHaveLength(1);
});

it("never sends the recording of one account from another", () => {
  const owner = ownerWith(sodium.crypto_box_keypair());
  const recording = newRecording({ id: "r1", startedAt: 1, mime: "audio/ogg" }, owner);
  expect(() => assertSender(recording, "Ana@example.com")).not.toThrow();
  expect(() => assertSender(recording, "caio@example.com")).toThrow(DeliveryRefused);
});
