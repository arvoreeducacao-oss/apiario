import { DEFAULT_PLACES, type HomePlaces, readPlaces } from "@/home/places";
import { TOOL_ORDER, type ToolId } from "@/tools/tools";

export type Preferences = {
  notices: boolean;
  noticesByTool: Record<ToolId, boolean>;
  vibration: boolean;
  home: HomePlaces;
};

export type ChangePreferences = (change: (current: Preferences) => Preferences) => void;

const WRITES_ON_SLACK = "propolis";

export const DEFAULT_PREFERENCES: Preferences = {
  notices: false,
  noticesByTool: Object.fromEntries(TOOL_ORDER.map((tool) => [tool, tool !== WRITES_ON_SLACK])),
  vibration: true,
  home: DEFAULT_PLACES,
};

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function readPreferences(stored: string | null): Preferences {
  if (!stored) {
    return DEFAULT_PREFERENCES;
  }
  try {
    const value = asRecord(JSON.parse(stored));
    const byTool = asRecord(value.noticesByTool);
    const noticesByTool = { ...DEFAULT_PREFERENCES.noticesByTool };
    for (const tool of TOOL_ORDER) {
      noticesByTool[tool] = asBoolean(byTool[tool], noticesByTool[tool]);
    }
    return {
      notices: asBoolean(value.notices, DEFAULT_PREFERENCES.notices),
      noticesByTool,
      vibration: asBoolean(value.vibration, DEFAULT_PREFERENCES.vibration),
      home: readPlaces(value.home),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}
