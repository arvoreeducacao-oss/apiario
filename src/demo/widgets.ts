import { TOOLS } from "@/tools/tools";

type Button = { label: string; link: string };

type Slice = { label: string; value: string; share: number };

type Row = { lead: string | null; title: string; detail: string | null; link: string | null };

export type DemoWidgetPiece =
  | { type: "text"; text: string; tone: "strong" | "plain" | "muted" }
  | { type: "number"; value: string; label: string | null }
  | { type: "progress"; share: number }
  | { type: "ring"; share: number; center: string; label: string | null }
  | { type: "split"; slices: Slice[] }
  | { type: "bars"; bars: { label: string; value: string; share: number; marked: boolean }[] }
  | {
      type: "next";
      lead: string | null;
      title: string;
      detail: string | null;
      button: Button | null;
    }
  | { type: "list"; rows: Row[] };

type Faces = Record<"small" | "medium" | "large", DemoWidgetPiece[]>;

export type DemoWidget = {
  schemaVersion: 1;
  id: string;
  title: string;
  state: "active";
  problem: null;
  view: {
    schemaVersion: 1;
    title: string;
    note: string | null;
    link: string | null;
    readAt: string;
    faces: Faces;
  };
};

const ZUMZUM = TOOLS.zumzum.url;
const FAVO = TOOLS.favo.url;
const PROPOLIS = TOOLS.propolis.url;

function rows(link: string | null, lines: [lead: string | null, title: string, detail: string][]) {
  return lines.map(([lead, title, detail]) => ({ lead, title, detail, link }));
}

function requests(): Faces {
  const all = rows(PROPOLIS, [
    [null, "Acesso ao painel de vendas", "Espera você"],
    [null, "Filtro por data na lista", "Em construção"],
    [null, "Cor do botão no modo escuro", "No ar"],
  ]);
  return {
    small: [
      { type: "number", value: "3", label: "pedidos abertos" },
      { type: "text", text: "1 espera você", tone: "muted" },
    ],
    medium: [{ type: "list", rows: all }],
    large: [
      { type: "number", value: "3", label: "pedidos abertos" },
      { type: "list", rows: all },
    ],
  };
}

function split(counts: [label: string, count: number][]): DemoWidgetPiece {
  const whole = counts.reduce((total, [, count]) => total + count, 0);
  return {
    type: "split",
    slices: counts.map(([label, count]) => ({ label, value: `${count}`, share: count / whole })),
  };
}

function stages(): Faces {
  const four = split([
    ["Proposta", 42],
    ["Visita", 27],
    ["Contato", 18],
    ["Outras", 15],
  ]);
  const five = split([
    ["Proposta", 42],
    ["Visita", 27],
    ["Contato", 18],
    ["Contrato", 9],
    ["Outras", 6],
  ]);
  return {
    small: [four],
    medium: [{ type: "number", value: "102", label: null }, four],
    large: [{ type: "number", value: "102", label: "negócios abertos" }, five],
  };
}

function proposals(): Faces {
  const ring: DemoWidgetPiece = {
    type: "ring",
    share: 0.75,
    center: "6/8",
    label: "propostas ganhas",
  };
  return {
    small: [ring],
    medium: [ring],
    large: [
      ring,
      { type: "text", text: "Faltam 2 até o dia 31", tone: "muted" },
      {
        type: "bars",
        bars: [
          { label: "Marina", value: "3", share: 1, marked: true },
          { label: "Caio", value: "2", share: 2 / 3, marked: false },
          { label: "Lívia", value: "1", share: 1 / 3, marked: false },
        ],
      },
    ],
  };
}

function meetings(): Faces {
  const next: DemoWidgetPiece = {
    type: "next",
    lead: "14:00",
    title: "Reunião de produto",
    detail: "Marina, Caio e mais 2",
    button: ZUMZUM ? { label: "Abrir", link: ZUMZUM } : null,
  };
  const later = rows(ZUMZUM, [
    ["15:30", "Planejamento de janeiro", "Lívia e Caio"],
    ["17:00", "Conversa com a Lívia", "Só vocês"],
    ["17:45", "Fechamento da semana", "Time inteiro"],
    ["18:30", "Ensaio da apresentação", "Marina"],
  ]);
  return {
    small: [next],
    medium: [
      next,
      { type: "list", rows: later.slice(0, 2).map((row) => ({ ...row, detail: null })) },
    ],
    large: [next, { type: "list", rows: later }],
  };
}

export function demoWidgets(now: number): DemoWidget[] {
  const readAt = new Date(now).toISOString();
  const widget = (
    id: string,
    title: string,
    link: string | null,
    note: string | null,
    faces: Faces,
  ): DemoWidget => ({
    schemaVersion: 1,
    id: `demo-${id}`,
    title,
    state: "active",
    problem: null,
    view: { schemaVersion: 1, title, note, link, readAt, faces },
  });
  return [
    widget("requests", "Meus pedidos", PROPOLIS, null, requests()),
    widget("proposals", "Propostas do mês", FAVO, "faltam 2", proposals()),
    widget("stages", "Negócios por etapa", FAVO, null, stages()),
    widget("meetings", "Reuniões de hoje", ZUMZUM, "faltam 5", meetings()),
  ];
}
