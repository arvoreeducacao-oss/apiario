import type { SharedBatch } from "../../modules/share-inbox";
import {
  filesWaiting,
  forgetShared,
  giveShared,
  openedByShare,
  partScript,
  shareAddress,
  shareEventOf,
  talkAddress,
} from "./shared";

let mockBatch: SharedBatch | null = null;
const mockRead = jest.fn<Promise<string>, [string, number, number, number]>();
const mockRemove = jest.fn<void, [string]>();
const mockOfferTalk = jest.fn<void, [string, string]>();
const mockForgetTalks = jest.fn<void, []>();

jest.mock("../../modules/share-inbox", () => ({
  shareInbox: {
    waiting: () => mockBatch,
    read: (id: string, file: number, offset: number, length: number) =>
      mockRead(id, file, offset, length),
    remove: (id: string) => mockRemove(id),
    offerTalk: (tool: string, id: string) => mockOfferTalk(tool, id),
    forgetTalks: () => mockForgetTalks(),
  },
}));

const PIECE = 512 * 1024;

function batchOf(
  files: SharedBatch["files"],
  text = "",
  tool = "polen",
  talk = "",
): SharedBatch {
  return { id: "batch-1", tool, talk, text, files };
}

async function given(tool = "polen"): Promise<unknown[]> {
  const parts: unknown[] = [];
  await giveShared(tool, "toolsappshared", (script) => {
    const detail = /\{detail:(.*)\}\)\);true;$/.exec(script)?.[1] ?? "null";
    parts.push(JSON.parse(detail));
  });
  return parts;
}

beforeEach(() => {
  mockBatch = null;
  mockRead.mockReset().mockImplementation((_id, file, offset) => Promise.resolve(`${file}:${offset}`));
  mockRemove.mockReset();
  mockOfferTalk.mockReset();
  mockForgetTalks.mockReset();
});

describe("what a person shares into the app", () => {
  it("goes to the page in order and leaves the phone", async () => {
    mockBatch = batchOf(
      [
        { name: "plan.pdf", mime: "application/pdf", size: PIECE + 1 },
        { name: "board.png", mime: "image/png", size: 3 },
      ],
      "https://example.com",
    );
    expect(openedByShare()).toBe(true);
    expect(await given()).toEqual([
      { kind: "text", text: "https://example.com" },
      { kind: "file", name: "plan.pdf", mime: "application/pdf" },
      { kind: "chunk", base64: "0:0" },
      { kind: "chunk", base64: `0:${PIECE}` },
      { kind: "file", name: "board.png", mime: "image/png" },
      { kind: "chunk", base64: "1:0" },
      { kind: "end" },
    ]);
    expect(mockRemove).toHaveBeenCalledWith("batch-1");
  });

  it("says how many files wait, only for the tool they go to", () => {
    expect(filesWaiting("polen")).toBe(0);
    mockBatch = batchOf([{ name: "board.png", mime: "image/png", size: 3 }]);
    expect(filesWaiting("polen")).toBe(1);
    expect(filesWaiting("hive")).toBe(0);
  });

  it("tells the page when nothing waits, so it does not wait either", async () => {
    expect(openedByShare()).toBe(false);
    expect(await given()).toEqual([{ kind: "end" }]);
  });

  it("goes only to the tool the person chose", async () => {
    mockBatch = batchOf([{ name: "voice.m4a", mime: "audio/mp4", size: 3 }], "", "zumzum");
    expect(await given("hive")).toEqual([{ kind: "end" }]);
    expect(mockRemove).not.toHaveBeenCalled();
    expect(await given("zumzum")).toHaveLength(3);
    expect(mockRemove).toHaveBeenCalledWith("batch-1");
  });

  it("goes to the first tool when the phone does not say which one", async () => {
    mockBatch = batchOf([], "text", "");
    expect(await given("polen")).toEqual([{ kind: "text", text: "text" }, { kind: "end" }]);
  });

  it("goes once when the page asks twice in a row", async () => {
    mockBatch = batchOf([{ name: "plan.pdf", mime: "application/pdf", size: 3 }]);
    const [first, second] = await Promise.all([given(), given()]);
    expect(first).toEqual([]);
    expect(second.at(-1)).toEqual({ kind: "end" });
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });

  it("starts over when the page asks again in the middle", async () => {
    mockBatch = batchOf([{ name: "plan.pdf", mime: "application/pdf", size: 3 }]);
    const again: Promise<unknown[]>[] = [];
    mockRead.mockImplementationOnce(() => {
      again.push(given());
      return Promise.resolve("old");
    });
    expect(await given()).toEqual([{ kind: "file", name: "plan.pdf", mime: "application/pdf" }]);
    const [second = []] = await Promise.all(again);
    expect(second.at(-1)).toEqual({ kind: "end" });
    expect(mockRemove).toHaveBeenCalledTimes(1);
  });

  it("finishes even when a file cannot be read", async () => {
    mockBatch = batchOf([{ name: "plan.pdf", mime: "application/pdf", size: 3 }]);
    mockRead.mockRejectedValue(new Error("gone"));
    expect((await given()).at(-1)).toEqual({ kind: "end" });
  });

  it("is forgotten when the person signs out", () => {
    mockBatch = batchOf([], "text");
    forgetShared();
    expect(mockRemove).toHaveBeenCalledWith("batch-1");
    expect(mockForgetTalks).toHaveBeenCalled();
  });

  it("offers the conversation it went to the next time", async () => {
    mockBatch = batchOf([], "text", "hive", "stand-plan");
    await given("hive");
    expect(mockOfferTalk).toHaveBeenCalledWith("hive", "stand-plan");
  });

  it("offers nothing when it went to a new conversation", async () => {
    mockBatch = batchOf([], "text");
    await given();
    expect(mockOfferTalk).not.toHaveBeenCalled();
  });

  it("keeps quotes and line breaks inside the script", () => {
    const text = `"a"\n'b' </script>`;
    let received: unknown;
    const page = { dispatchEvent: (event: unknown) => (received = event) };
    class PageEvent {
      constructor(
        readonly name: string,
        readonly options: { detail: unknown },
      ) {}
    }
    const script = partScript("toolsappshared", { kind: "text", text });
    new Function("window", "CustomEvent", script)(page, PageEvent);
    expect(received).toEqual({ name: "toolsappshared", options: { detail: { kind: "text", text } } });
  });
});

describe("the page that is ready to receive", () => {
  it.each([
    ['{"type":"tools-app-share-ready"}', "toolsappshared"],
    ['{"type":"polen-share-ready"}', "polen-shared-content"],
    ['{"type":"page"}', null],
    ['{"type":"constructor"}', null],
    ["null", null],
    ["not json", null],
  ])("reads %s", (data, event) => {
    expect(shareEventOf(data)).toBe(event);
  });
});

describe("the page each tool opens with what was shared", () => {
  it.each([
    ["polen", "https://polen.northwind.example/?compose=share"],
    ["zumzum", "https://zumzum.northwind.example/share"],
    ["propolis", "https://propolis.northwind.example/new?share=1"],
    ["hive", "https://hive-ana.northwind.example/phone/?new=share&share=2"],
    ["revoada", "https://revoada.northwind.example/#share=batch-1"],
  ])("is known for %s", (tool, address) => {
    const hive = "https://hive-ana.northwind.example/phone/";
    expect(shareAddress({ id: "batch-1", tool, talk: null, files: 2 }, hive)).toBe(address);
  });

  it.each([
    ["polen", "https://polen.northwind.example/c/a%2Fb?compose=share"],
    ["propolis", "https://propolis.northwind.example/r/a%2Fb?share=1"],
    ["hive", "https://hive-ana.northwind.example/phone/?open=a%2Fb&share=2"],
    ["revoada", "https://revoada.northwind.example/#share=batch-1&to=a%2Fb"],
    ["zumzum", "https://zumzum.northwind.example/share"],
  ])("opens the conversation the person chose in %s", (tool, address) => {
    const hive = "https://hive-ana.northwind.example/phone/";
    expect(shareAddress({ id: "batch-1", tool, talk: "a/b", files: 2 }, hive)).toBe(address);
  });

  it.each([
    ["polen", "https://polen.northwind.example/c/a%2Fb"],
    ["propolis", "https://propolis.northwind.example/r/a%2Fb"],
    ["hive", "https://hive-ana.northwind.example/phone/?open=a%2Fb"],
    ["revoada", "https://revoada.northwind.example/#channel=a%2Fb"],
    ["zumzum", null],
  ])("knows the page of a conversation in %s with nothing to share", (tool, address) => {
    expect(talkAddress(tool, "a/b", "https://hive-ana.northwind.example/phone/")).toBe(address);
  });

  it("is missing when there is no Hive yet, or when the tool takes nothing", () => {
    expect(shareAddress({ id: "batch-1", tool: "hive", talk: null, files: 1 }, null)).toBeNull();
    expect(shareAddress({ id: "batch-1", tool: "wiki", talk: null, files: 1 }, null)).toBeNull();
  });
});
