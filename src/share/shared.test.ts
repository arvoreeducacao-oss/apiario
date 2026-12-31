import type { SharedBatch } from "../../modules/share-inbox";
import { forgetShared, giveShared, isShareReady, openedByShare, partScript } from "./shared";

let mockBatch: SharedBatch | null = null;
const mockRead = jest.fn<Promise<string>, [string, number, number, number]>();
const mockRemove = jest.fn<void, [string]>();

jest.mock("../../modules/share-inbox", () => ({
  shareInbox: {
    waiting: () => mockBatch,
    read: (id: string, file: number, offset: number, length: number) =>
      mockRead(id, file, offset, length),
    remove: (id: string) => mockRemove(id),
  },
}));

const PIECE = 512 * 1024;

function batchOf(files: SharedBatch["files"], text = ""): SharedBatch {
  return { id: "batch-1", text, files };
}

async function given(): Promise<unknown[]> {
  const parts: unknown[] = [];
  await giveShared((script) => {
    const detail = /\{detail:(.*)\}\)\);true;$/.exec(script)?.[1] ?? "null";
    parts.push(JSON.parse(detail));
  });
  return parts;
}

beforeEach(() => {
  mockBatch = null;
  mockRead.mockReset().mockImplementation((_id, file, offset) => Promise.resolve(`${file}:${offset}`));
  mockRemove.mockReset();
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

  it("says nothing when nothing waits", async () => {
    expect(openedByShare()).toBe(false);
    expect(await given()).toEqual([]);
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
  });

  it("keeps quotes and line breaks inside the script", () => {
    const text = `"a"\n'b' </script>`;
    let received: unknown;
    const page = { dispatchEvent: (event: { detail: unknown }) => (received = event.detail) };
    class PageEvent {
      detail: unknown;
      constructor(_name: string, options: { detail: unknown }) {
        this.detail = options.detail;
      }
    }
    new Function("window", "CustomEvent", partScript({ kind: "text", text }))(page, PageEvent);
    expect(received).toEqual({ kind: "text", text });
  });
});

describe("the page that is ready to receive", () => {
  it.each([
    ['{"type":"polen-share-ready"}', true],
    ['{"type":"page"}', false],
    ["null", false],
    ["not json", false],
  ])("reads %s", (data, ready) => {
    expect(isShareReady(data)).toBe(ready);
  });
});
