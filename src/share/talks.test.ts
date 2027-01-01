import type { Talk } from "../../modules/share-inbox";
import { keepTalks, readTalks } from "./talks";

const mockKeepTalks = jest.fn<void, [string, Talk[]]>();

jest.mock("../../modules/share-inbox", () => ({
  shareInbox: { keepTalks: (tool: string, talks: Talk[]) => mockKeepTalks(tool, talks) },
}));

const told = (items: unknown) => JSON.stringify({ type: "tools-app-recents", items });

describe("the conversations a page tells", () => {
  it("keep only what the phone shows", () => {
    expect(
      readTalks(
        told([
          { id: "stand", title: " Stand plan ", at: 1_700_000_000_000, state: "works", secret: 1 },
          { id: "REQ-4", title: "Broken sign", note: "REQ-4", state: "sleeps", at: "now" },
        ]),
      ),
    ).toEqual([
      { id: "stand", title: "Stand plan", at: 1_700_000_000_000, state: "works" },
      { id: "REQ-4", title: "Broken sign", note: "REQ-4" },
    ]);
  });

  it("leave out what has no name or no address", () => {
    expect(
      readTalks(told([null, "a", { id: "a" }, { title: "b" }, { id: "", title: "c" }, { id: "d", title: " " }])),
    ).toEqual([]);
  });

  it("are thirty at most", () => {
    const many = Array.from({ length: 40 }, (_, index) => ({ id: `${index}`, title: `${index}` }));
    expect(readTalks(told(many))).toHaveLength(30);
  });

  it("can be none, when the person left the tool", () => {
    expect(readTalks(told([]))).toEqual([]);
  });

  it.each(["not json tools-app-recents", '{"type":"page"}', '{"type":"tools-app-recents"}', "null"])(
    "are not in %s",
    (data) => {
      expect(readTalks(data)).toBeNull();
    },
  );

  it("go to the phone with the tool they are from", () => {
    keepTalks("hive", [{ id: "stand", title: "Stand plan" }]);
    expect(mockKeepTalks).toHaveBeenCalledWith("hive", [{ id: "stand", title: "Stand plan" }]);
  });
});
