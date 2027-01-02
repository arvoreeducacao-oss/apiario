import { isTool, type ToolId } from "@/tools/tools";

import { WIDGET_ORDER, WIDGETS, type WidgetKind } from "./look";

export type GuidePlace = "home" | "lock";

export type GuideWidget = WidgetKind | "hive-now" | "new-chat";

type Named = { short: string; about: string };

const OF_THE_HIVE: Record<"hive-now" | "new-chat", Named> = {
  "hive-now": {
    short: "Hive agora",
    about: "Mostra os chats abertos no seu computador, e primeiro quem espera você.",
  },
  "new-chat": {
    short: "Novo chat",
    about: "Abre um chat novo no Hive, falando ou escrevendo.",
  },
};

export const GUIDE_PLACES: readonly { place: GuidePlace; label: string }[] = [
  { place: "home", label: "Tela de início" },
  { place: "lock", label: "Tela bloqueada" },
];

export const GUIDE_STEPS = {
  home: [
    "Segure um espaço vazio",
    "Toque em Editar e em Adicionar Widget",
    "Procure Apiário e escolha o widget",
    "Para mudar as cores, segure o widget",
  ],
  lock: [
    "Segure a tela bloqueada",
    "Toque em Personalizar",
    "Toque abaixo da hora e procure Apiário",
    "Os chats do Hive aparecem sozinhos",
  ],
} as const satisfies Record<GuidePlace, readonly string[]>;

export const STEPS = 4;
export const STEP_MS = 2800;
export const CHOOSING = 2;
export const STILLS: Record<GuidePlace, readonly number[]> = {
  home: [0.6, 1.68, 2.56, 3.72],
  lock: [0.6, 1.36, 2.56, 3.5],
};

const SHOWN: Record<GuidePlace, readonly GuideWidget[]> = {
  home: ["apps", "record", "hive-now", "polen", "ask", "notices", "new-chat"],
  lock: ["hive-now", "new-chat"],
};

const isOfTheHive = (widget: GuideWidget): widget is keyof typeof OF_THE_HIVE =>
  widget in OF_THE_HIVE;

export const named = (widget: GuideWidget): Named =>
  isOfTheHive(widget) ? OF_THE_HIVE[widget] : WIDGETS[widget];

export function guideWidgets(place: GuidePlace, known: (id: ToolId) => boolean = isTool) {
  return SHOWN[place].filter((widget) =>
    isOfTheHive(widget) ? known("hive") : WIDGET_ORDER.includes(widget),
  );
}

export const stepAt = (at: number): number => {
  "worklet";
  return Math.min(Math.max(Math.floor(at), 0), STEPS - 1);
};

export const sayGuide = (place: GuidePlace): string =>
  GUIDE_STEPS[place].map((step, index) => `${index + 1}. ${step}.`).join(" ");
