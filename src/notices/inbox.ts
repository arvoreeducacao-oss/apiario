import type { WaitingByTool } from "@/honeycomb/Honeycomb";
import { TOOL_ORDER, type ToolId } from "@/tools/tools";

import type { KeptNotice } from "../../modules/home-widgets";
import { readTarget } from "./notice";

export type WaitingNotice = KeptNotice & { tool: ToolId };

export function readWaiting(kept: readonly KeptNotice[]): WaitingNotice[] {
  return kept.flatMap((notice) => {
    const target = readTarget(notice);
    return target ? [{ ...notice, tool: target.tool }] : [];
  });
}

export function countWaiting(notices: readonly WaitingNotice[]): WaitingByTool | null {
  if (notices.length === 0) {
    return null;
  }
  const counts = Object.fromEntries(TOOL_ORDER.map((tool) => [tool, 0])) as WaitingByTool;
  for (const { tool } of notices) {
    counts[tool] += 1;
  }
  return counts;
}

export function seenBy(
  notices: readonly WaitingNotice[],
  tool: ToolId,
  url: string | null,
): WaitingNotice[] {
  return notices.filter((notice) => notice.tool === tool && (url === null || notice.url === url));
}
