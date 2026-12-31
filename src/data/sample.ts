import { TOOLS, type ToolId } from "@/tools/tools";

import type { KeptNotice } from "../../modules/home-widgets";
import type { RecentPage } from "./types";

export const SAMPLE_DATA_ENABLED = process.env.EXPO_PUBLIC_SAMPLE_DATA === "1";

export const SAMPLE_ARRIVAL_MS = 3200;

export function sampleRecentPages(now: number): RecentPage[] {
  const minutes = 60_000;
  const page = (tool: ToolId, title: string, ago: number): RecentPage => ({
    tool,
    title,
    url: TOOLS[tool].url ?? "https://hive.example.com/phone/?open=sample",
    visitedAt: now - ago * minutes,
  });
  return [
    page("polen", "Resumo da semana", 25),
    page("hive", "Arrumar o texto do convite", 48),
    page("propolis", "Acesso ao Metabase", 75),
    page("zumzum", "Reunião de produto", 26 * 60),
    page("colmeia", "Férias do time", 27 * 60),
    page("favo", "Escola Aurora", 30 * 60),
    page("revoada", "Revoada", 52 * 60),
  ];
}

export function sampleNotices(now: number): KeptNotice[] {
  const minutes = 60_000;
  return [
    {
      id: "sample-1",
      tool: "favo",
      title: "Uma escola respondeu",
      body: "Escola Aurora mandou uma mensagem no WhatsApp.",
      url: `${TOOLS.favo.url}/?sample=1`,
      at: now - 12 * minutes,
    },
    {
      id: "sample-2",
      tool: "favo",
      title: "Novo e-mail de uma escola",
      body: "Escola Horizonte respondeu a proposta.",
      url: `${TOOLS.favo.url}/?sample=2`,
      at: now - 25 * minutes,
    },
    {
      id: "sample-3",
      tool: "polen",
      title: "O Pólen precisa do seu ok",
      body: "Ele quer salvar o resumo da semana no Drive.",
      url: `${TOOLS.polen.url}/?sample=3`,
      at: now - 3 * minutes,
    },
    {
      id: "sample-4",
      tool: "propolis",
      title: "Seu pedido mudou de etapa",
      body: "O acesso ao Metabase está pronto para você conferir.",
      url: `${TOOLS.propolis.url}/?sample=4`,
      at: now - 26 * 60 * minutes,
    },
  ];
}

export function isSampleNotice({ id }: Pick<KeptNotice, "id">): boolean {
  return id.startsWith("sample-");
}

export function sampleArrival(now: number): KeptNotice & { tool: ToolId } {
  return {
    id: "sample-arrival",
    tool: "zumzum",
    title: "O resumo da reunião está pronto",
    body: "Reunião de produto, 42 minutos.",
    url: `${TOOLS.zumzum.url}/?sample=5`,
    at: now,
  };
}
