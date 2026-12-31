import type { ToolId } from "@/tools/tools";

import {
  isBlockedByAccess,
  readPageReport,
  reportPageScript,
} from "./pageReporter";

const report = {
  type: "page",
  title: " Drive ",
  heading: " Pastas ",
  url: "https://polen.northwind.example/drive",
  background: "rgb(18, 18, 16)",
  painted: true,
};

describe("messages from the page", () => {
  it("reads a page report", () => {
    expect(readPageReport(JSON.stringify(report))).toEqual({
      title: "Drive",
      heading: "Pastas",
      url: "https://polen.northwind.example/drive",
      background: "rgb(18, 18, 16)",
      painted: true,
    });
  });

  it("spots the page Cloudflare shows when the VPN does not let the phone in", () => {
    expect(isBlockedByAccess({ ...report, title: "Error ・ Cloudflare Access" })).toBe(true);
    expect(isBlockedByAccess({ ...report, title: "Como ligar o Cloudflare Access" })).toBe(
      false,
    );
  });

  it("ignores any other message", () => {
    for (const message of [
      "",
      "null",
      "[]",
      "{}",
      JSON.stringify({ ...report, type: "other" }),
      JSON.stringify({ ...report, url: 3 }),
      JSON.stringify({ ...report, heading: undefined }),
    ]) {
      expect(readPageReport(message)).toBeNull();
    }
  });
});

describe("the name on the screen", () => {
  type Node = { textContent?: string; value?: string; hidden?: boolean; width?: number };

  const headingOf = (tool: ToolId, nodes: Record<string, Node[]>) => {
    const sent: string[] = [];
    const element = ({ width = 100, ...node }: Node) => ({
      ...node,
      getBoundingClientRect: () => ({ width }),
    });
    const run = new Function(
      "window",
      "document",
      "getComputedStyle",
      "location",
      "setInterval",
      "setTimeout",
      reportPageScript(tool),
    );
    run(
      {
        innerWidth: 400,
        addEventListener: jest.fn(),
        ReactNativeWebView: { postMessage: (data: string) => sent.push(data) },
      },
      {
        title: "",
        body: { innerText: "text" },
        documentElement: null,
        elementsFromPoint: () => [],
        querySelectorAll: (selector: string) => (nodes[selector] ?? []).map(element),
      },
      ({ hidden }: Node) => ({
        backgroundColor: "transparent",
        visibility: hidden ? "hidden" : "visible",
      }),
      { href: "https://example.com/" },
      jest.fn(),
      jest.fn(),
    );
    return readPageReport(sent[0] ?? "")?.heading;
  };

  it("is the title of the request in Própolis, and the board without one", () => {
    const board = { ".crumb b": [{ textContent: "Tech" }] };
    expect(headingOf("propolis", { ...board, ".title-input": [{ value: "Pedido" }] })).toBe(
      "Pedido",
    );
    expect(headingOf("propolis", board)).toBe("Tech");
  });

  it("is the open chat of the Hive, and the list when no chat is open", () => {
    const list = [{ textContent: "Chats" }];
    const chat = { textContent: "Chat novo" };
    expect(headingOf("hive", { "#seatTitle": [chat], h1: list })).toBe("Chat novo");
    expect(headingOf("hive", { "#seatTitle": [{ ...chat, hidden: true }], h1: list })).toBe(
      "Chats",
    );
  });

  it("is empty when nothing on the screen names the page", () => {
    expect(headingOf("polen", { ".mobile-title .mt": [{ textContent: " " }] })).toBe("");
    expect(headingOf("polen", { ".mobile-title .mt": [{ textContent: "a", width: 0 }] })).toBe(
      "",
    );
  });
});
