import { isTool, TOOL_ORDER, type ToolId } from "@/tools/tools";

export type WidgetKind = "polen" | "apps" | "ask" | "record" | "notices";
export type Backdrop = "aurora" | "dark" | "glass" | "tool" | "none";
export type CellStyle = "color" | "light" | "glass";

export type Look = {
  backdrop: Backdrop;
  tools: ToolId[] | null;
  cells: CellStyle;
  names: boolean;
  counts: boolean;
  widget: string | null;
  title: string | null;
};

export type WidgetSize = { width: number; height: number };

type Widget = {
  name: string;
  short: string;
  about: string;
  size: WidgetSize;
  backdrops: readonly [Backdrop, ...Backdrop[]];
};

const NEEDED_TOOL: Partial<Record<WidgetKind, ToolId>> = {
  polen: "polen",
  ask: "polen",
  record: "zumzum",
};

const KINDS: readonly WidgetKind[] = ["polen", "apps", "ask", "record", "notices"];

export const WIDGET_ORDER = KINDS.filter((kind) => {
  const tool = NEEDED_TOOL[kind];
  return !tool || isTool(tool);
});

export const WIDGETS: Record<WidgetKind, Widget> = {
  polen: {
    name: "Pólen",
    short: "Pólen",
    about: "Mostra um widget que você pediu ao Pólen, com os dados do dia.",
    size: { width: 350, height: 180 },
    backdrops: ["tool"],
  },
  apps: {
    name: "Colmeia de apps",
    short: "Colmeia",
    about: "Abre cada app e mostra quantos avisos esperam por você.",
    size: { width: 350, height: 180 },
    backdrops: ["aurora", "dark", "glass", "none"],
  },
  ask: {
    name: "Pergunte ao Pólen",
    short: "Perguntar",
    about: "Começa uma conversa com o Pólen, escrevendo ou ditando.",
    size: { width: 350, height: 72 },
    backdrops: ["tool", "aurora", "dark", "glass"],
  },
  record: {
    name: "Gravar reunião",
    short: "Gravar",
    about: "Começa a gravar a reunião no ZumZum com um toque.",
    size: { width: 170, height: 170 },
    backdrops: ["tool", "aurora", "dark", "glass"],
  },
  notices: {
    name: "Precisa de você",
    short: "Avisos",
    about: "Mostra os avisos mais novos, com um toque para abrir.",
    size: { width: 350, height: 212 },
    backdrops: ["aurora", "dark", "glass"],
  },
};

export function isWidgetKind(value: unknown): value is WidgetKind {
  return WIDGET_ORDER.some((kind) => kind === value);
}

export function defaultLook(kind: WidgetKind): Look {
  return {
    backdrop: WIDGETS[kind].backdrops[0],
    tools: null,
    cells: "color",
    names: true,
    counts: true,
    widget: null,
    title: null,
  };
}

export function readLook(kind: WidgetKind, stored: string): Look {
  const base = defaultLook(kind);
  let value: Partial<Record<keyof Look, unknown>>;
  try {
    value = JSON.parse(stored) as Partial<Record<keyof Look, unknown>>;
  } catch {
    return base;
  }
  const { backdrop, tools, cells, names, counts, widget, title } = value;
  return {
    backdrop: WIDGETS[kind].backdrops.find((known) => known === backdrop) ?? base.backdrop,
    tools: Array.isArray(tools) ? tools.filter(isTool) : null,
    cells: cells === "light" || cells === "glass" ? cells : base.cells,
    names: typeof names === "boolean" ? names : base.names,
    counts: typeof counts === "boolean" ? counts : base.counts,
    widget: typeof widget === "string" ? widget : base.widget,
    title: typeof title === "string" ? title : base.title,
  };
}

export function toggleTool(chosen: readonly ToolId[], tool: ToolId): ToolId[] {
  if (!chosen.includes(tool)) {
    return [...chosen, tool];
  }
  return chosen.length > 1 ? chosen.filter((other) => other !== tool) : [...chosen];
}

export function moveUp(chosen: readonly ToolId[], tool: ToolId): ToolId[] {
  const index = chosen.indexOf(tool);
  if (index <= 0) {
    return [...chosen];
  }
  const next = [...chosen];
  next.splice(index, 1);
  next.splice(index - 1, 0, tool);
  return next;
}

export function listTools(chosen: readonly ToolId[]): ToolId[] {
  return [...chosen, ...TOOL_ORDER.filter((tool) => !chosen.includes(tool))];
}
