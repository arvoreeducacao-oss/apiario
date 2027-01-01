import { toBase64Url, utf8 } from "@/bytes/bytes";

import { askHive, readAsked } from "./asked";

const page = (url: string) => `page/${toBase64Url(utf8(url))}`;
const talk = (tool: string, id: string) => `talk/${tool}/${toBase64Url(utf8(id))}`;
const meeting = (title: string, url: string) => `record/start/${toBase64Url(utf8(JSON.stringify({ title, url })))}`;

describe("what a widget asks the app to open", () => {
  it.each([
    ["home", { kind: "home" }],
    ["tool/favo", { kind: "tool", tool: "favo" }],
    [talk("polen", "a/b"), { kind: "talk", tool: "polen", talk: "a/b" }],
    ["notice/abc-1", { kind: "notice", id: "abc-1" }],
    ["notice/polen/task/9", { kind: "notice", id: "polen/task/9" }],
    ["ask/type", { kind: "ask", dictate: false }],
    ["ask/dictate", { kind: "ask", dictate: true }],
    ["record/start", { kind: "record", start: true }],
    ["record/open", { kind: "record", start: false }],
    [
      meeting("Planejamento", "https://zumzum.northwind.example/agenda/abc_20270104T120000Z"),
      { kind: "record", start: true, meeting: { title: "Planejamento", eventId: "abc_20270104T120000Z" } },
    ],
    [meeting("Planejamento", "https://example.com/agenda/abc"), { kind: "record", start: true, meeting: { title: "Planejamento" } }],
    ["record/start/broken", { kind: "record", start: true }],
    ["hive/home", { kind: "hive", page: null }],
    ["hive/new", { kind: "hive", page: { new: "1" } }],
    ["hive/voice", { kind: "hive", page: { new: "voice" } }],
    ["hive/open/favo-2", { kind: "hive", page: { open: "favo-2" } }],
    ["notices/on", { kind: "notices" }],
    ["widgets/change", { kind: "widgets" }],
    [page("https://meet.google.com/abc?hs=1"), { kind: "page", url: "https://meet.google.com/abc?hs=1" }],
    ["configure/12", { kind: "configure", id: 12 }],
  ])("reads %s", (text, asked) => {
    expect(readAsked(text)).toEqual(asked);
  });

  it.each([null, "", "tool/other", "talk/polen", "talk/polen/", "talk/other/YQ", "notice/", "configure/x", "hive/open/a b", "hive/", "anything", "page/", "page/a b", page("http://meet.google.com"), page("javascript:alert(1)"), page("https://a:b@meet.google.com")])("ignores %s", (text) => {
    expect(readAsked(text)).toBeNull();
  });

  it("opens the Hive page on the chat, or on a new one", () => {
    const home = "https://hive-ana.northwind.example/phone/";
    expect(askHive({ open: "favo-2" }, home)).toBe(`${home}?open=favo-2`);
    expect(askHive({ new: "voice" }, home)).toBe(`${home}?new=voice`);
    expect(askHive(null, home)).toBeNull();
    expect(askHive({ new: "voice" }, null)).toBeNull();
  });
});
