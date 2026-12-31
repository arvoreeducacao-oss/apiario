import { isLight, parseCssColor } from "@/theme/luminance";

import { TOOL_ORDER, TOOLS } from "./tools";

it.each(TOOL_ORDER)("%s waits on a dark screen", (tool) => {
  const { page } = TOOLS[tool];
  expect(parseCssColor(page)).not.toBeNull();
  expect(isLight(page)).toBe(false);
});

it("shows a tool of the company with the name, the address and the color it gave", () => {
  expect(TOOL_ORDER).toContain("wiki");
  expect(TOOLS.wiki).toMatchObject({
    name: "Wiki",
    url: "https://wiki.northwind.example",
    door: null,
    tone: { glow: "#7BC47F", trace: "#7BC47F" },
  });
});
