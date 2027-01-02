import { loadedAfter, openingScript, opensInPage, readPageNews } from "./pageOpen";

const ADDRESS = "https://hive.example.com/phone/?open=plan&share=1";

it("hears that the page opens its own addresses, and which one it opened", () => {
  expect(readPageNews(JSON.stringify({ type: "tools-app-opens" }))).toEqual({ kind: "opens" });
  expect(readPageNews(JSON.stringify({ type: "tools-app-opened", url: ADDRESS }))).toEqual({
    kind: "opened",
    url: ADDRESS,
  });
});

it("ignores what is not about opening", () => {
  expect(readPageNews("not json")).toBeNull();
  expect(readPageNews("null")).toBeNull();
  expect(readPageNews(JSON.stringify({ type: "tools-app-opened" }))).toBeNull();
  expect(readPageNews(JSON.stringify({ type: "page", url: ADDRESS }))).toBeNull();
});

it("hands the page the address as data, never as code", () => {
  const heard: unknown[] = [];
  class PageEvent {
    readonly detail: unknown;
    constructor(
      readonly type: string,
      { detail }: { detail: unknown },
    ) {
      this.detail = detail;
    }
  }
  const page = {
    dispatchEvent: ({ type, detail }: PageEvent) => heard.push([type, detail]),
  };
  const url = `${ADDRESS}&q="});alert(1);//`;
  new Function("window", "CustomEvent", openingScript(url, 2))(page, PageEvent);
  expect(heard).toEqual([["toolsappopen", { url, files: 2 }]]);
});

it("opens in the page only when it said it can, on its own host", () => {
  const loaded = { url: "https://hive.example.com/phone/", turn: 0 };
  expect(opensInPage(true, loaded, ADDRESS)).toBe(true);
  expect(opensInPage(false, loaded, ADDRESS)).toBe(false);
  expect(opensInPage(true, loaded, null)).toBe(false);
  expect(opensInPage(true, { url: null, turn: 0 }, ADDRESS)).toBe(false);
  expect(opensInPage(true, loaded, "https://other.example.com/phone/?open=plan")).toBe(false);
});

it("starts the page over when the address to load is the one it was born with", () => {
  const first = { url: ADDRESS, turn: 0 };
  expect(loadedAfter(first, "https://hive.example.com/phone/?open=trip")).toEqual({
    url: "https://hive.example.com/phone/?open=trip",
    turn: 0,
  });
  expect(loadedAfter(first, ADDRESS)).toEqual({ url: ADDRESS, turn: 1 });
});
