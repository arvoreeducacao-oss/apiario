import type { ToolId } from "@/tools/tools";

export type Session = { tool: ToolId; url: string | null; visit: number };

export function openSession(
  sessions: readonly Session[],
  tool: ToolId,
  asked: string | null,
  start: string | null = null,
): Session[] {
  const live = sessions.find((session) => session.tool === tool);
  const others = sessions.filter((session) => session.tool !== tool);
  const again = live !== undefined && asked !== null && asked === live.url;
  return [
    ...others,
    {
      tool,
      url: asked ?? live?.url ?? start,
      visit: (live?.visit ?? 0) + (again ? 1 : 0),
    },
  ];
}

export function closeSession(sessions: readonly Session[], tool: ToolId): Session[] {
  return sessions.filter((session) => session.tool !== tool);
}
