import { parseCssColor } from "@/theme/luminance";
import { TOOL_ORDER, type ToolId } from "@/tools/tools";

export type PageColors = Partial<Record<ToolId, string>>;

export function readPageColors(saved: string | null): PageColors {
  try {
    const colors = JSON.parse(saved ?? "") as Record<string, unknown> | null;
    return Object.fromEntries(
      TOOL_ORDER.flatMap((tool) => {
        const color = colors?.[tool];
        return typeof color === "string" && parseCssColor(color) ? [[tool, color]] : [];
      }),
    );
  } catch {
    return {};
  }
}
