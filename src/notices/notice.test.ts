import { pageOfNotice, readChoices, readTarget } from "./notice";

describe("the page of a notice", () => {
  it("opens in the tool that sent it", () => {
    const url = "https://polen.northwind.example/approvals/1";
    expect(readTarget({ id: "a", tool: "polen", url })).toEqual({ tool: "polen", url });
  });

  it("knows the other address of a tool", () => {
    const url = "https://meetings.northwind.example/meetings/1";
    expect(readTarget({ tool: "zumzum", url })).toEqual({ tool: "zumzum", url });
  });

  it("knows the Hive of each person", () => {
    const url = "https://hive-ana.northwind.example/phone/?open=seat";
    expect(readTarget({ tool: "hive", url })).toEqual({ tool: "hive", url });
  });

  it.each([
    ["a Hive outside the company", { tool: "hive", url: "https://hive-ana.example.com/" }],
    ["a page that says it is the Hive", { tool: "polen", url: "https://hive-ana.northwind.example/" }],
    ["a page of another tool", { tool: "polen", url: "https://propolis.northwind.example/1" }],
    ["a page outside the tools", { tool: "polen", url: "https://example.com" }],
    ["a page without https", { tool: "polen", url: "http://polen.northwind.example" }],
    ["a script", { tool: "polen", url: "javascript:alert(1)" }],
    ["a notice without a page", { tool: "polen" }],
    ["nothing", null],
  ])("ignores %s", (_, data) => {
    expect(readTarget(data)).toBeNull();
  });
});

describe("the page a notice opens", () => {
  const chat = "https://hive-ana.northwind.example/phone/?open=seat";

  it("is the page of the notice", () => {
    const url = "https://polen.northwind.example/approvals/1";
    expect(pageOfNotice({ tool: "polen", url }, null)).toBe(url);
  });

  it("is the chat when the phone is connected to that Hive", () => {
    const target = { tool: "hive", url: chat } as const;
    expect(pageOfNotice(target, "https://hive-ana.northwind.example/phone/")).toBe(chat);
    expect(pageOfNotice(target, "https://hive-bia.northwind.example/phone/")).toBeNull();
    expect(pageOfNotice(target, null)).toBeNull();
  });
});

describe("the choices of the person", () => {
  it("reads the tools the app knows", () => {
    expect(readChoices({ tools: { polen: false, favo: true, other: true } })).toEqual({
      polen: false,
      favo: true,
    });
  });

  it("ignores an answer it cannot read", () => {
    expect(readChoices(null)).toEqual({});
    expect(readChoices({ tools: { polen: "yes" } })).toEqual({});
  });
});
