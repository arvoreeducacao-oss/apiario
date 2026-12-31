import { CELL, type Point, SLOT_OFFSETS } from "@/honeycomb/geometry";

const ACROSS = SLOT_OFFSETS.right;
const DOWN = SLOT_OFFSETS.bottomRight;

export function ringOf(distance: number): Point[] {
  const cells: Point[] = [];
  for (let q = -distance; q <= distance; q += 1) {
    for (let r = -distance; r <= distance; r += 1) {
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) === distance) {
        cells.push({ x: q * ACROSS.x + r * DOWN.x, y: r * DOWN.y });
      }
    }
  }
  return cells;
}

export function sizeOf(distance: number): { width: number; height: number } {
  return {
    width: 2 * distance * ACROSS.x + CELL.width,
    height: 2 * distance * DOWN.y + CELL.height,
  };
}
