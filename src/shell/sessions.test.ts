import { TOOL_ORDER } from "@/tools/tools";

import { type Session, closeSession, openSession } from "./sessions";

const HOME = "https://polen";

describe("live tools", () => {
  it("keeps every tool the person opened", () => {
    const sessions = TOOL_ORDER.reduce<Session[]>(
      (current, tool) => openSession(current, tool, null, `https://${tool}`),
      [],
    );
    expect(sessions.map(({ tool }) => tool)).toEqual(TOOL_ORDER);
  });

  it("starts a tool at its first page", () => {
    expect(openSession([], "polen", null, HOME)).toEqual([
      { tool: "polen", url: HOME, visit: 0 },
    ]);
  });

  it("comes back to an open tool without loading it again", () => {
    const first = openSession([], "polen", null, HOME);
    const away = openSession(first, "colmeia", null, "https://colmeia");
    expect(openSession(away, "polen", null, HOME).at(-1)).toEqual(first[0]);
  });

  it("comes back to the page that was asked before, not to the first page", () => {
    const page = openSession([], "polen", "https://polen/a", HOME);
    expect(openSession(page, "polen", null, HOME)).toEqual(page);
  });

  it("moves an open tool to the page that was asked", () => {
    const first = openSession([], "polen", "https://polen/a");
    expect(openSession(first, "polen", "https://polen/b")).toEqual([
      { tool: "polen", url: "https://polen/b", visit: 0 },
    ]);
  });

  it("loads the same page again when it is asked again", () => {
    const first = openSession([], "polen", "https://polen/a");
    expect(openSession(first, "polen", "https://polen/a")).toEqual([
      { tool: "polen", url: "https://polen/a", visit: 1 },
    ]);
  });

  it("gives Hive its address when it had none", () => {
    const waiting = openSession([], "hive", null, null);
    expect(openSession(waiting, "hive", null, "https://hive/phone/")[0]?.url).toBe(
      "https://hive/phone/",
    );
  });

  it("closes one tool and keeps the others", () => {
    const both = openSession(openSession([], "polen", HOME), "favo", "https://favo");
    expect(closeSession(both, "polen").map(({ tool }) => tool)).toEqual(["favo"]);
  });
});
