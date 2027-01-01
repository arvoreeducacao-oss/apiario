import { linesFrom, splitLines } from "./scribe";
import {
  audioPart,
  meetingWraps,
  type OwnerKey,
  type PartKind,
  type RandomBytes,
  sealPart,
  transcriptPart,
} from "./seal";

export type Recording = {
  id: string;
  startedAt: number;
  mime: string;
  recordedMs: number;
  closed: boolean;
  owner: OwnerKey;
  meetingId: string | null;
  sentBytes: number;
  parts: number;
  cutMs: number;
  restarts: number;
  ended: boolean;
  lines: number;
  transcript: "waiting" | "done" | "left";
  transcriptTries: number;
  title?: string;
  eventId?: string;
};

export type Answer = { status: number; body: unknown };

export type DeliveryTools = {
  read: (id: string, offset: number, length: number) => Promise<Uint8Array>;
  request: (method: "POST" | "PUT", path: string, body: unknown) => Promise<Answer>;
  transcribe: (recording: Recording, grant: TranscriptionGrant) => Promise<unknown>;
  refreshOwner: () => Promise<OwnerKey | null>;
  save: (recording: Recording) => Promise<void>;
  random: RandomBytes;
};

export type TranscriptionGrant = {
  url: string;
  token: string;
  model: string;
  language: string;
  keyterms: string[];
};

export class DeliveryRefused extends Error {}

const TAKE = 0;
const READ_BYTES = 512 * 1024;
const TRANSCRIPT_TRIES = 3;
const MAX_RESTARTS = 1;

function field(body: unknown, name: string): unknown {
  return typeof body === "object" && body !== null ? (body as Record<string, unknown>)[name] : undefined;
}

function refusal(answer: Answer): DeliveryRefused {
  const message = field(answer.body, "message");
  return new DeliveryRefused(typeof message === "string" ? message : `status ${answer.status}`);
}

function isRefusal({ status }: Answer): boolean {
  return status >= 400 && status < 500 && ![401, 408, 425, 429].includes(status);
}

function assertAccepted(answer: Answer): void {
  if (answer.status >= 200 && answer.status < 300) {
    return;
  }
  throw isRefusal(answer) ? refusal(answer) : new Error(`status ${answer.status}`);
}

export function assertSender({ owner }: Recording, email: string): void {
  if (owner.email.toLowerCase() !== email.toLowerCase()) {
    throw new DeliveryRefused(`Gravada com a conta ${owner.email}. Entre com ela para mandar.`);
  }
}

export function newRecording(
  start: { id: string; startedAt: number; mime: string; title?: string; eventId?: string },
  owner: OwnerKey,
): Recording {
  return {
    ...start,
    owner,
    recordedMs: 0,
    closed: false,
    meetingId: null,
    sentBytes: 0,
    parts: 0,
    cutMs: 0,
    restarts: 0,
    ended: false,
    lines: 0,
    transcript: "waiting",
    transcriptTries: 0,
  };
}

export function isDelivered(recording: Recording): boolean {
  return recording.closed && recording.ended && recording.transcript !== "waiting";
}

export async function deliver(initial: Recording, tools: DeliveryTools): Promise<Recording> {
  let recording = initial;

  const change = async (next: Partial<Recording>) => {
    recording = { ...recording, ...next };
    await tools.save(recording);
  };

  const meeting = async (): Promise<string> => {
    if (recording.meetingId) {
      return recording.meetingId;
    }
    const answer = await tools.request("POST", "/api/meetings", {
      sources: ["mic"],
      onEndFolderId: null,
      ...(recording.eventId ? { calendarEventId: recording.eventId } : {}),
      e2e: { fields: {}, wraps: meetingWraps(recording.owner, tools.random) },
    });
    assertAccepted(answer);
    const id = field(answer.body, "id");
    if (typeof id !== "string") {
      throw new Error("the meeting came without an id");
    }
    await change({ meetingId: id });
    return id;
  };

  const put = async (kind: PartKind, seq: number, plain: Uint8Array): Promise<"sent" | "built"> => {
    for (let attempt = 0; ; attempt += 1) {
      const meetingId = await meeting();
      const { owner } = recording;
      const answer = await tools.request(
        "PUT",
        `/api/meetings/${encodeURIComponent(meetingId)}/sealed/${kind}/${seq}?source=mic&keyVersion=${owner.version}`,
        sealPart({ meetingId, kind, seq, plain, owner }, tools.random),
      );
      const code = field(answer.body, "error");
      if (answer.status === 409 && code === "built") {
        return "built";
      }
      if (answer.status === 409 && code === "stale-key" && attempt === 0) {
        const fresh = await tools.refreshOwner();
        if (!fresh) {
          throw refusal(answer);
        }
        await change({ owner: fresh });
        continue;
      }
      assertAccepted(answer);
      return "sent";
    }
  };

  const startOver = async () => {
    if (recording.restarts >= MAX_RESTARTS) {
      throw new DeliveryRefused("the meeting was closed before the audio arrived");
    }
    await change({
      meetingId: null,
      sentBytes: 0,
      parts: 0,
      cutMs: 0,
      ended: false,
      restarts: recording.restarts + 1,
    });
  };

  const sendAudio = async () => {
    for (;;) {
      const audio = await tools.read(recording.id, recording.sentBytes, READ_BYTES);
      if (audio.byteLength === 0) {
        return;
      }
      const { startedAt, mime, parts, cutMs, recordedMs, title } = recording;
      const plain = audioPart(
        {
          v: 1,
          take: TAKE,
          part: parts,
          startedAt: Math.round(startedAt),
          offsetMs: Math.round(cutMs),
          mime,
          ...(parts === 0 && title ? { title } : {}),
        },
        audio,
      );
      if ((await put("audio", parts, plain)) === "built") {
        await startOver();
        continue;
      }
      await change({
        sentBytes: recording.sentBytes + audio.byteLength,
        parts: parts + 1,
        cutMs: recordedMs,
      });
      if (audio.byteLength < READ_BYTES) {
        return;
      }
    }
  };

  const endMeeting = async () => {
    const answer = await tools.request("POST", `/api/meetings/${await meeting()}/stop`, {});
    if (answer.status !== 404) {
      assertAccepted(answer);
    }
    await change({ ended: true });
  };

  const askTranscript = async (): Promise<TranscriptionGrant | null> => {
    const answer = await tools.request("POST", "/api/transcription/token", {
      mode: "batch",
      retention: "zero",
    });
    if ([404, 409, 503].includes(answer.status)) {
      return null;
    }
    assertAccepted(answer);
    return answer.body as TranscriptionGrant;
  };

  const sendTranscript = async () => {
    if (recording.transcriptTries >= TRANSCRIPT_TRIES) {
      await change({ transcript: "left" });
      return;
    }
    await change({ transcriptTries: recording.transcriptTries + 1 });
    const grant = await askTranscript();
    if (!grant) {
      await change({ transcript: "left" });
      return;
    }
    const chunks = splitLines(linesFrom(await tools.transcribe(recording, grant)));
    for (const [index, lines] of chunks.entries()) {
      if (index >= recording.lines) {
        if ((await put("transcript", index, transcriptPart(TAKE, lines))) === "built") {
          break;
        }
        await change({ lines: index + 1 });
      }
    }
    await change({ transcript: "done" });
  };

  await sendAudio();
  if (recording.closed && !recording.meetingId) {
    await change({ ended: true, transcript: "left" });
    return recording;
  }
  if (recording.closed && !recording.ended) {
    await endMeeting();
  }
  if (recording.ended && recording.transcript === "waiting") {
    await sendTranscript();
  }
  return recording;
}
