import {
  CELL,
  CELL_CORNER,
  HONEYCOMB,
  SLOT_OFFSETS,
  hexagonPath,
  hexagonPerimeter,
  lensScale,
  rubberBand,
} from "./geometry";

describe("honeycomb geometry", () => {
  it("keeps every cell inside the honeycomb box", () => {
    for (const offset of Object.values(SLOT_OFFSETS)) {
      expect(Math.abs(offset.x) + CELL.width / 2).toBeLessThanOrEqual(HONEYCOMB.width / 2);
      expect(Math.abs(offset.y) + CELL.height / 2).toBeLessThanOrEqual(HONEYCOMB.height / 2);
    }
  });

  it("never overlaps two cells", () => {
    const slots = Object.values(SLOT_OFFSETS);
    for (const [index, a] of slots.entries()) {
      for (const b of slots.slice(index + 1)) {
        const sameRow = a.y === b.y;
        const gap = sameRow
          ? Math.abs(a.x - b.x) - CELL.width
          : Math.abs(a.y - b.y) - (CELL.height * 3) / 4;
        expect(gap).toBeGreaterThan(0);
      }
    }
  });

  it("draws a closed path with six rounded corners", () => {
    const path = hexagonPath(CELL, CELL_CORNER);
    expect(path.match(/Q/g)).toHaveLength(6);
    expect(path.startsWith("M")).toBe(true);
    expect(path.endsWith("Z")).toBe(true);
  });

  it("measures a rounded outline shorter than the sharp one", () => {
    expect(hexagonPerimeter(CELL, CELL_CORNER)).toBeLessThan(hexagonPerimeter(CELL, 0));
  });

  it("resists the drag and never passes the limit", () => {
    expect(rubberBand(0, 200)).toBe(0);
    expect(rubberBand(50, 200)).toBeLessThan(50);
    expect(rubberBand(-5000, 200)).toBeGreaterThan(-200);
  });

  it("shrinks only the cells that leave the resting area", () => {
    expect(lensScale(100, 120, 160)).toBe(1);
    expect(lensScale(200, 120, 160)).toBeLessThan(1);
    expect(lensScale(9999, 120, 160)).toBeCloseTo(0.48);
  });
});
