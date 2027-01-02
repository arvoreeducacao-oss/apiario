import { TOOL_ORDER } from "@/tools/tools";

import { DEMO, demoAddress, demoPath, demoRecentPages, type DemoBlock } from "./content";

function opened(block: DemoBlock): string[] {
  if (block.kind === "list") {
    return block.rows.flatMap(({ opens }) => (opens ? [opens] : []));
  }
  return block.kind === "recorder" ? [block.opens] : [];
}

describe.each(TOOL_ORDER)("the demo of %s", (tool) => {
  const { home, screens } = DEMO[tool];

  test("starts on a screen that exists", () => {
    expect(screens[home]).toBeDefined();
  });

  test("opens only screens that exist, and every screen can be reached", () => {
    const targets = Object.values(screens).flatMap(({ blocks }) => blocks.flatMap(opened));
    expect(targets.filter((target) => !screens[target])).toEqual([]);
    expect(new Set([home, ...targets])).toEqual(new Set(Object.keys(screens)));
  });

  test("asks one question at most on each screen", () => {
    for (const { blocks } of Object.values(screens)) {
      expect(blocks.filter(({ kind }) => kind === "question").length).toBeLessThanOrEqual(1);
    }
  });
});

test("a recent page of the demo opens its screen with the way back", () => {
  const pages = demoRecentPages(1_000_000_000);
  expect(pages).toHaveLength(6);
  for (const { tool, url } of pages) {
    expect(demoPath(tool, url)).toHaveLength(2);
  }
});

test("the dictation of the demo opens with the way back", () => {
  expect(demoPath("zumzum", demoAddress("zumzum", "dictation"))).toEqual(["meetings", "dictation"]);
});

test("any other address opens the first screen", () => {
  expect(demoPath("polen", null)).toEqual(["chats"]);
  expect(demoPath("polen", "https://polen.northwind.example/")).toEqual(["chats"]);
  expect(demoPath("polen", demoAddress("polen", "missing"))).toEqual(["chats"]);
});
