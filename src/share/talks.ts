import type { ToolId } from "@/tools/tools";

import { shareInbox, type Talk } from "../../modules/share-inbox";

const MOST_TALKS = 30;
const LONGEST_ID = 200;
const LONGEST_TITLE = 200;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function textOf(value: unknown, longest: number): string {
  return typeof value === "string" ? value.trim().slice(0, longest) : "";
}

function talkOf(item: unknown): Talk[] {
  if (!isObject(item) || typeof item.id !== "string" || item.id.length > LONGEST_ID) {
    return [];
  }
  const title = textOf(item.title, LONGEST_TITLE);
  const note = textOf(item.note, LONGEST_TITLE);
  const { at, state } = item;
  if (!item.id || !title) {
    return [];
  }
  return [
    {
      id: item.id,
      title,
      ...(note ? { note } : {}),
      ...(typeof at === "number" && Number.isFinite(at) ? { at } : {}),
      ...(state === "works" || state === "waits" ? { state } : {}),
    },
  ];
}

export function readTalks(data: string): Talk[] | null {
  if (!data.includes("tools-app-recents")) {
    return null;
  }
  try {
    const message: unknown = JSON.parse(data);
    return isObject(message) && message.type === "tools-app-recents" && Array.isArray(message.items)
      ? message.items.flatMap(talkOf).slice(0, MOST_TALKS)
      : null;
  } catch {
    return null;
  }
}

export function keepTalks(tool: ToolId, talks: Talk[]): void {
  shareInbox?.keepTalks(tool, talks);
}
