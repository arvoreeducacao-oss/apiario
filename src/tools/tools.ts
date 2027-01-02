import { company, type CompanyTool, type SignInDoor } from "@/company/company";

export type ToolId = string;

export type CellTone = {
  top: string;
  bottom: string;
  ink: string;
  glow: string;
  trace: string;
};

export type Tool = {
  id: ToolId;
  name: string;
  url: string | null;
  otherHosts: readonly string[];
  door: SignInDoor | null;
  sharePage: string | null;
  talkPage: string | null;
  openTalkPage: string | null;
  tone: CellTone;
  tile: string;
  page: string;
};

type Look = {
  name: string;
  glow: string;
  trace?: string;
  page: string;
  door?: SignInDoor;
  sharePage?: string;
  talkPage?: string;
  openTalkPage?: string;
};

const BUILT_IN: Record<string, Look> = {
  hive: {
    name: "Hive",
    glow: "#F05A35",
    page: "#0C0C0C",
    sharePage: "/phone/?new=share&share={files}",
    talkPage: "/phone/?open={talk}&share={files}",
    openTalkPage: "/phone/?open={talk}",
  },
  polen: {
    name: "Pólen",
    glow: "#F2B533",
    page: "#121210",
    door: { path: "/gateway/app-sign-in", returnField: "next" },
    sharePage: "/?compose=share",
    talkPage: "/c/{talk}?compose=share",
    openTalkPage: "/c/{talk}",
  },
  zumzum: { name: "ZumZum", glow: "#FFC21A", page: "#121210", sharePage: "/share" },
  favo: {
    name: "Favo",
    glow: "#3FC3CF",
    page: "#121410",
    door: { path: "/api/auth/app", returnField: "return_to", loginPage: "/login" },
  },
  colmeia: {
    name: "Colmeia",
    glow: "#4A5CC0",
    trace: "#AFC1FE",
    page: "#1A1B1E",
    door: { path: "/auth/app", returnField: "return_to", loginPage: "/sign-in" },
  },
  propolis: {
    name: "Própolis",
    glow: "#A0643F",
    trace: "#FFD3B0",
    page: "#1E1A18",
    door: { path: "/auth/app", returnField: "return_to" },
    sharePage: "/new?share=1",
    talkPage: "/r/{talk}?share=1",
    openTalkPage: "/r/{talk}",
  },
  revoada: {
    name: "Revoada",
    glow: "#F2B533",
    page: "#2C2D32",
    door: { path: "/auth/app", returnField: "return_to" },
    sharePage: "/#share={share}",
    talkPage: "/#share={share}&to={talk}",
    openTalkPage: "/#channel={talk}",
  },
};

const DARK = "#1F1D18";
const OWN_LOOK = { glow: "#F08A43", page: "#121210" };

function toolOf(id: ToolId, own: Partial<CompanyTool>): Tool {
  const { name, glow, trace, page, door, sharePage, talkPage, openTalkPage }: Look = BUILT_IN[id] ?? {
    name: own.name ?? id,
    glow: own.color ?? OWN_LOOK.glow,
    page: own.background ?? OWN_LOOK.page,
  };
  return {
    id,
    name,
    url: own.url ?? null,
    otherHosts: own.otherHosts ?? [],
    door: own.signIn ?? door ?? null,
    sharePage: sharePage ?? null,
    talkPage: talkPage ?? null,
    openTalkPage: openTalkPage ?? null,
    tone: { top: "#33302A", bottom: DARK, ink: "#FFFFFF", glow, trace: trace ?? glow },
    tile: DARK,
    page,
  };
}

export const TOOL_ORDER: readonly ToolId[] = company.tools.map(({ id }) => id);

export const TOOLS: Record<ToolId, Tool> = {
  ...Object.fromEntries(Object.keys(BUILT_IN).map((id) => [id, toolOf(id, {})])),
  ...Object.fromEntries(company.tools.map((own) => [own.id, toolOf(own.id, own)])),
};

export function isTool(value: unknown): value is ToolId {
  return TOOL_ORDER.some((tool) => tool === value);
}
