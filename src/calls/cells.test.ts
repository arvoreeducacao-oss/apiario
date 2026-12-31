import { CELL, SLOT_OFFSETS } from "@/honeycomb/geometry";

import { ringOf, sizeOf } from "./cells";

describe("the cells around a call", () => {
  it("draws the first ring where the honeycomb of the home puts its cells", () => {
    const { center, ...around } = SLOT_OFFSETS;
    const spots = ringOf(1).map(({ x, y }) => `${x},${y}`).sort();
    expect(center).toEqual({ x: 0, y: 0 });
    expect(spots).toEqual(Object.values(around).map(({ x, y }) => `${x},${y}`).sort());
  });

  it("grows by six cells a ring, and every cell fits the drawing", () => {
    expect([1, 2, 3].map((distance) => ringOf(distance).length)).toEqual([6, 12, 18]);
    const { width, height } = sizeOf(3);
    for (const { x, y } of ringOf(3)) {
      expect(Math.abs(x) * 2 + CELL.width).toBeLessThanOrEqual(width);
      expect(Math.abs(y) * 2 + CELL.height).toBeLessThanOrEqual(height);
    }
  });
});
