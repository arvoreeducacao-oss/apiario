import type { ToolId } from "@/tools/tools";

export type RecentPage = {
  tool: ToolId;
  title: string;
  url: string;
  visitedAt: number;
};
