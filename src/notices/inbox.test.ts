import { countWaiting, readWaiting, seenBy } from "./inbox";

const kept = (id: string, tool: string, url: string) => ({
  id,
  tool,
  title: "Título",
  body: "Texto",
  url,
  at: 1,
});

const FAVO = "https://crm.northwind.example/inbox/1";
const POLEN = "https://polen.northwind.example/chat/1";

const notices = readWaiting([
  kept("1", "favo", FAVO),
  kept("2", "favo", "https://crm.northwind.example/inbox/2"),
  kept("3", "polen", POLEN),
]);

describe("the notices kept on the phone", () => {
  it("ignores a notice that points outside its own tool", () => {
    expect(readWaiting([kept("1", "favo", POLEN), kept("2", "other", FAVO)])).toEqual([]);
  });

  it("counts what waits in each tool", () => {
    expect(countWaiting(notices)).toMatchObject({ favo: 2, polen: 1, hive: 0 });
  });

  it("has no counts when nothing waits", () => {
    expect(countWaiting([])).toBeNull();
  });

  it("sees every notice of a tool that opens on its home", () => {
    expect(seenBy(notices, "favo", null).map(({ id }) => id)).toEqual(["1", "2"]);
  });

  it("sees only the notice of the page that opens", () => {
    expect(seenBy(notices, "favo", FAVO).map(({ id }) => id)).toEqual(["1"]);
  });
});
