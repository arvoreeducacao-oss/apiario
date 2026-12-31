import {
  CELL,
  type CellSlot,
  type Point,
  SLOT_OFFSETS,
  type Size,
} from "@/honeycomb/geometry";
import { type HomePlaces, PLACE_SLOTS } from "@/home/places";
import type { ToolId } from "@/tools/tools";

export type MenuTarget = ToolId | "home";

export type MenuCell = { target: MenuTarget; offset: Point };

export type Edges = { top: number; bottom: number };

export const MENU_CELL_SCALE = 0.74;
export const MENU_HOVER_SCALE = 1.16;
const MENU_STEP_SCALE = 0.715;
const MENU_MARGIN = 12;

export const MENU_CELL = {
  width: CELL.width * MENU_CELL_SCALE,
  height: CELL.height * MENU_CELL_SCALE,
};

export const MENU_REACH: Point = {
  x: SLOT_OFFSETS.right.x * MENU_STEP_SCALE + (MENU_CELL.width * MENU_HOVER_SCALE) / 2,
  y: SLOT_OFFSETS.bottomRight.y * MENU_STEP_SCALE + (MENU_CELL.height * MENU_HOVER_SCALE) / 2,
};

export function menuCenterAt(finger: Point, screen: Size, edges: Edges): Point {
  "worklet";
  const left = MENU_REACH.x + MENU_MARGIN;
  const top = edges.top + MENU_REACH.y + MENU_MARGIN;
  const right = Math.max(screen.width - left, left);
  const bottom = Math.max(screen.height - edges.bottom - MENU_REACH.y - MENU_MARGIN, top);
  return {
    x: Math.min(Math.max(finger.x, left), right),
    y: Math.min(Math.max(finger.y, top), bottom),
  };
}

export function startsOnBar(finger: Point, screen: Size, barHeight: number): boolean {
  "worklet";
  return finger.y > screen.height - barHeight;
}

function menuOffset(slot: CellSlot): Point {
  const offset = SLOT_OFFSETS[slot];
  return { x: offset.x * MENU_STEP_SCALE, y: offset.y * MENU_STEP_SCALE };
}

export function menuCells(places: HomePlaces): MenuCell[] {
  const cells = PLACE_SLOTS.flatMap((slot, index): MenuCell[] => {
    const target = places[index];
    return target ? [{ target, offset: menuOffset(slot) }] : [];
  });
  return [{ target: "home", offset: menuOffset("center") }, ...cells];
}

export function cellAt(finger: Point, center: Point, offsets: readonly Point[]): number {
  "worklet";
  let nearest = -1;
  let shortest = MENU_CELL.height / 2;
  for (let index = 0; index < offsets.length; index += 1) {
    const offset = offsets[index];
    if (!offset) {
      continue;
    }
    const distance = Math.hypot(
      finger.x - center.x - offset.x,
      finger.y - center.y - offset.y,
    );
    if (distance < shortest) {
      shortest = distance;
      nearest = index;
    }
  }
  return nearest;
}

export function coverWidth(width: number, height: number): number {
  const coverHeight = height + (width * CELL.height) / (CELL.width * 2);
  return ((coverHeight * CELL.width) / CELL.height) * 1.08;
}
