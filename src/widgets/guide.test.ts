import { GUIDE_PLACES, GUIDE_STEPS, guideWidgets, named, sayGuide, stepAt, STEPS, STILLS } from "./guide";

it("has one caption and one still picture for each step of each screen", () => {
  for (const { place } of GUIDE_PLACES) {
    expect(GUIDE_STEPS[place]).toHaveLength(STEPS);
    expect(STILLS[place].map(stepAt)).toEqual([0, 1, 2, 3]);
  }
});

it("offers on the lock screen only what fits there", () => {
  expect(guideWidgets("lock", () => true)).toEqual(["hive-now", "new-chat"]);
  expect(guideWidgets("home", () => true)).toEqual(expect.arrayContaining(["apps", "notices", "hive-now"]));
});

it("hides the widgets of the Hive from a company without it", () => {
  expect(guideWidgets("lock", () => false)).toEqual([]);
  expect(guideWidgets("home", () => false)).not.toContain("hive-now");
});

it("names every widget it offers", () => {
  for (const widget of guideWidgets("home", () => true)) {
    expect(named(widget).short).not.toBe("");
    expect(named(widget).about).toMatch(/\.$/);
  }
});

it("stays on the last step when the clock reaches the end", () => {
  expect([0, 0.99, 1, 3.99, 4].map(stepAt)).toEqual([0, 0, 1, 3, 3]);
});

it("says the steps in order", () => {
  expect(sayGuide("home")).toMatch(/^1\. Segure um espaço vazio\. 2\. /);
});
