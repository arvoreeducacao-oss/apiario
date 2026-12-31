import { DEFAULT_PLACES, takeOut } from "@/home/places";
import { CELL } from "@/honeycomb/geometry";

import {
  MENU_CELL,
  MENU_HOVER_SCALE,
  cellAt,
  coverWidth,
  menuCells,
  menuCenterAt,
  startsOnBar,
} from "./geometry";

const CELLS = menuCells(DEFAULT_PLACES);
const OFFSETS = CELLS.map(({ offset }) => offset);

const PHONES = [
  { width: 360, height: 640, top: 24, bottom: 0 },
  { width: 375, height: 812, top: 47, bottom: 34 },
  { width: 412, height: 915, top: 40, bottom: 48 },
];

const HALF_WIDTH = (MENU_CELL.width * MENU_HOVER_SCALE) / 2;
const HALF_HEIGHT = (MENU_CELL.height * MENU_HOVER_SCALE) / 2;

describe("menu geometry", () => {
  it.each(PHONES)(
    "keeps every cell on screen wherever the finger holds",
    ({ width, height, top, bottom }) => {
      const fingers = [
        { x: 0, y: 0 },
        { x: width, y: 0 },
        { x: 0, y: height },
        { x: width, y: height },
        { x: width / 2, y: height / 2 },
      ];
      for (const finger of fingers) {
        const center = menuCenterAt(finger, { width, height }, { top, bottom });
        for (const offset of OFFSETS) {
          expect(center.x + offset.x - HALF_WIDTH).toBeGreaterThan(0);
          expect(center.x + offset.x + HALF_WIDTH).toBeLessThan(width);
          expect(center.y + offset.y - HALF_HEIGHT).toBeGreaterThan(top);
          expect(center.y + offset.y + HALF_HEIGHT).toBeLessThan(height - bottom);
        }
      }
    },
  );

  it("opens the menu right under the finger when there is room", () => {
    const finger = { x: 200, y: 420 };
    expect(menuCenterAt(finger, { width: 412, height: 915 }, { top: 40, bottom: 48 })).toEqual(
      finger,
    );
  });

  it("finds the cell under the finger", () => {
    const center = { x: 200, y: 600 };
    OFFSETS.forEach((offset, index) => {
      const finger = { x: center.x + offset.x + 6, y: center.y + offset.y - 6 };
      expect(cellAt(finger, center, OFFSETS)).toBe(index);
    });
    expect(cellAt({ x: 10, y: 10 }, center, OFFSETS)).toBe(-1);
    expect(CELLS[cellAt(center, center, OFFSETS)]?.target).toBe("home");
  });

  it("offers the apps of the home in the same places, and skips an empty one", () => {
    const targets = menuCells(takeOut(DEFAULT_PLACES, 1)).map(({ target }) => target);
    expect(targets).toEqual(["home", "hive", "zumzum", "favo", "colmeia", "propolis"]);
    const [, , zumzum] = menuCells(takeOut(DEFAULT_PLACES, 1));
    expect(zumzum?.offset).toEqual(CELLS.find(({ target }) => target === "zumzum")?.offset);
  });

  it.each(PHONES)("covers the four corners of the screen", ({ width, height }) => {
    const cellWidth = coverWidth(width, height);
    const cellHeight = (cellWidth * CELL.height) / CELL.width;
    const edge = cellHeight / 2 - (cellHeight / 4) * (width / 2 / (cellWidth / 2));
    expect(cellWidth).toBeGreaterThan(width);
    expect(edge).toBeGreaterThan(height / 2);
  });
});

describe("a touch on the bar of a page", () => {
  const screen = { width: 402, height: 874 };

  it("stays with the bar, and any other touch may open the menu", () => {
    expect(startsOnBar({ x: 200, y: 820 }, screen, 83)).toBe(true);
    expect(startsOnBar({ x: 200, y: 780 }, screen, 83)).toBe(false);
  });

  it("may open the menu at the foot of the screen while there is no bar", () => {
    expect(startsOnBar({ x: 200, y: 870 }, screen, 0)).toBe(false);
  });
});
