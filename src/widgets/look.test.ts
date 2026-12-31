import { defaultLook, listTools, moveUp, readLook, toggleTool } from "./look";

describe("the look of a widget", () => {
  it("falls back to the default when nothing useful is stored", () => {
    expect(readLook("apps", "not json")).toEqual(defaultLook("apps"));
    expect(readLook("record", '{"backdrop":"none","cells":"other"}')).toEqual(defaultLook("record"));
  });

  it("keeps the choices of the person and drops unknown apps", () => {
    const stored = JSON.stringify({
      backdrop: "none",
      tools: ["favo", "other", "hive"],
      cells: "light",
      names: false,
      counts: true,
    });
    expect(readLook("apps", stored)).toEqual({
      backdrop: "none",
      tools: ["favo", "hive"],
      cells: "light",
      names: false,
      counts: true,
      widget: null,
      title: null,
    });
  });

  it("keeps which widget of the person it shows", () => {
    const stored = JSON.stringify({ widget: "w_1", title: "Reuniões de hoje" });
    expect(readLook("polen", stored)).toEqual({
      ...defaultLook("polen"),
      widget: "w_1",
      title: "Reuniões de hoje",
    });
    expect(readLook("polen", '{"widget":3}').widget).toBeNull();
  });

  it("adds and takes out apps, and always keeps one", () => {
    expect(toggleTool(["favo"], "hive")).toEqual(["favo", "hive"]);
    expect(toggleTool(["favo", "hive"], "favo")).toEqual(["hive"]);
    expect(toggleTool(["favo"], "favo")).toEqual(["favo"]);
  });

  it("moves an app one place up", () => {
    expect(moveUp(["favo", "hive", "polen"], "polen")).toEqual(["favo", "polen", "hive"]);
    expect(moveUp(["favo", "hive"], "favo")).toEqual(["favo", "hive"]);
  });

  it("lists the chosen apps first, in their order", () => {
    expect(listTools(["revoada", "favo"]).slice(0, 3)).toEqual(["revoada", "favo", "hive"]);
  });
});
