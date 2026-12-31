import type { CellSlot } from "@/honeycomb/geometry";
import { isTool, TOOLS, TOOL_ORDER, type ToolId } from "@/tools/tools";

export type HomePlaces = readonly (ToolId | null)[];

export type Choice = { place: number } | { tool: ToolId };

export const PLACE_SLOTS: readonly CellSlot[] = [
  "topLeft",
  "topRight",
  "left",
  "right",
  "bottomLeft",
  "bottomRight",
];

export const DEFAULT_PLACES: HomePlaces = PLACE_SLOTS.map((_, index) => TOOL_ORDER[index] ?? null);

export function readPlaces(stored: unknown): HomePlaces {
  if (!Array.isArray(stored)) {
    return DEFAULT_PLACES;
  }
  return PLACE_SLOTS.map((_, index) => {
    const tool: unknown = stored[index];
    return isTool(tool) && stored.indexOf(tool) === index ? tool : null;
  });
}

export function slotOf(places: HomePlaces, tool: ToolId): CellSlot | null {
  return PLACE_SLOTS[places.indexOf(tool)] ?? null;
}

export function toolsInside(places: HomePlaces): ToolId[] {
  return places.flatMap((tool) => (tool ? [tool] : []));
}

export function toolsOutside(places: HomePlaces): ToolId[] {
  return TOOL_ORDER.filter((tool) => !places.includes(tool));
}

export function toolAt(places: HomePlaces, pick: Choice): ToolId | null {
  return "tool" in pick ? pick.tool : (places[pick.place] ?? null);
}

export function isSamePick(a: Choice | null, b: Choice): boolean {
  if (!a) {
    return false;
  }
  return "tool" in a
    ? "tool" in b && a.tool === b.tool
    : "place" in b && a.place === b.place;
}

export function trade(places: HomePlaces, a: Choice, b: Choice): HomePlaces {
  const next = [...places];
  if ("place" in a) {
    next[a.place] = toolAt(places, b);
  }
  if ("place" in b) {
    next[b.place] = toolAt(places, a);
  }
  return next;
}

export function takeOut(places: HomePlaces, place: number): HomePlaces {
  return places.map((tool, index) => (index === place ? null : tool));
}

export function isDefault(places: HomePlaces): boolean {
  return places.every((tool, index) => tool === DEFAULT_PLACES[index]);
}

export function describePlaces(places: HomePlaces): string {
  const names = toolsInside(places).map((tool) => TOOLS[tool].name);
  if (names.length === 0) {
    return "Nenhum app";
  }
  const last = names.pop();
  return names.length > 0 ? `${names.join(", ")} e ${last}` : `${last}`;
}
