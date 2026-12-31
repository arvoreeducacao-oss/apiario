import { PAGE_EDGES_SCRIPT, readEdgesRequest } from "./pageEdges";

function openPage(content?: string) {
  const sent: string[] = [];
  let changed: () => void = () => undefined;
  let loaded: () => void = () => undefined;
  let watching = true;
  let meta: string | undefined;
  class Watch {
    constructor(change: () => void) {
      changed = () => watching && change();
    }
    observe() {}
    disconnect() {
      watching = false;
    }
  }
  new Function("window", "document", "MutationObserver", PAGE_EDGES_SCRIPT)(
    { ReactNativeWebView: { postMessage: (message: string) => sent.push(message) } },
    {
      querySelector: () => (meta === undefined ? null : { getAttribute: () => meta }),
      addEventListener: (_: string, listen: () => void) => {
        loaded = listen;
      },
    },
    Watch,
  );
  return {
    parse: () => {
      changed();
      meta = content;
      changed();
      changed();
    },
    load: () => loaded(),
    said: () => sent.map(readEdgesRequest),
  };
}

it("says a page goes to the edges as soon as its head asks", () => {
  const page = openPage("edge-to-edge");
  page.parse();
  expect(page.said()).toEqual([{ whole: true }]);
  page.load();
  expect(page.said()).toEqual([{ whole: true }, { whole: true }]);
});

it("says a page that asks for nothing stays between the edges", () => {
  for (const content of [undefined, "", "not-edge-to-edge"]) {
    const page = openPage(content);
    page.parse();
    expect(page.said()).toEqual([]);
    page.load();
    expect(page.said()).toEqual([{ whole: false }]);
  }
});

it("ignores what is not about the edges", () => {
  expect(readEdgesRequest("not json")).toBeNull();
  expect(readEdgesRequest(JSON.stringify({ type: "bar", whole: true }))).toBeNull();
  expect(readEdgesRequest(JSON.stringify({ type: "edges", whole: "yes" }))).toBeNull();
});
