import { TOOLS, TOOL_ORDER, type ToolId } from "@/tools/tools";

import type { RecentPage } from "./types";

const MAX_PAGES = 60;
const SEARCH_ROWS = 12;

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function cleanTitle(title: string, tool: ToolId): string {
  const { name } = TOOLS[tool];
  const trimmed = title
    .replace(/^\(\d+\)\s*/, "")
    .split(/\s+[·|–—-]\s+/)
    .filter((part) => part.trim() && normalize(part) !== normalize(name))
    .join(" · ")
    .trim();
  return trimmed || name;
}

export function hasOwnName({ tool, title }: Pick<RecentPage, "tool" | "title">): boolean {
  return title !== TOOLS[tool].name;
}

const LOGIN_PATH = /\/(login|log-in|signin|sign-in|auth|oauth|entrar)(\/|$)/i;

function isSharePage(tool: ToolId, { pathname, search, searchParams, hash }: URL): boolean {
  const page = TOOLS[tool].sharePage
    ?.replace("={share}", "")
    .replace("{files}", searchParams.get("share") ?? "");
  return `${pathname}${search}${hash.split("=")[0]}` === page;
}

function withoutShare(tool: ToolId, address: URL): string {
  const asked = new URL(TOOLS[tool].talkPage ?? "/", address).searchParams;
  for (const [name, value] of asked) {
    if (address.searchParams.get(name) === value) {
      address.searchParams.delete(name);
    }
  }
  return address.href;
}

function hivePage({ origin, pathname, searchParams }: URL): string {
  const chat = searchParams.get("open");
  return `${origin}${pathname}${chat ? `?open=${encodeURIComponent(chat)}` : ""}`;
}

export function pageToRemember(
  tool: ToolId,
  { title, heading, url }: { title: string; heading: string; url: string },
  visitedAt: number,
): RecentPage | null {
  let address: URL;
  try {
    address = new URL(url);
  } catch {
    return null;
  }
  if (
    address.protocol !== "https:" ||
    LOGIN_PATH.test(address.pathname) ||
    isSharePage(tool, address)
  ) {
    return null;
  }
  const named = cleanTitle(title, tool);
  return {
    tool,
    title: hasOwnName({ tool, title: named }) ? named : cleanTitle(heading, tool),
    url: tool === "hive" ? hivePage(address) : withoutShare(tool, address),
    visitedAt,
  };
}

export function rememberPage(
  pages: readonly RecentPage[],
  visited: RecentPage,
): RecentPage[] {
  const others = pages.filter(
    (page) =>
      page.tool !== visited.tool || (page.url !== visited.url && hasOwnName(page)),
  );
  return [visited, ...others].slice(0, MAX_PAGES);
}

export function continuePages(pages: readonly RecentPage[]): RecentPage[] {
  const last = new Map<ToolId, RecentPage>();
  for (const page of pages) {
    const known = last.get(page.tool);
    if (!known || (!hasOwnName(known) && hasOwnName(page))) {
      last.set(page.tool, page);
    }
  }
  return pages.filter((page) => last.get(page.tool) === page);
}

export type SearchResults = { tools: ToolId[]; pages: RecentPage[] };

export function searchEverything(
  query: string,
  pages: readonly RecentPage[],
): SearchResults {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const matches = (text: string) => {
    const haystack = normalize(text);
    return words.every((word) => haystack.includes(word));
  };
  return {
    tools: TOOL_ORDER.filter((id) => matches(TOOLS[id].name)),
    pages: pages
      .filter((page) => hasOwnName(page) && matches(`${page.title} ${TOOLS[page.tool].name}`))
      .slice(0, SEARCH_ROWS),
  };
}

export function readStoredPages(stored: string | null): RecentPage[] {
  if (!stored) {
    return [];
  }
  try {
    const value: unknown = JSON.parse(stored);
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter(
      (page): page is RecentPage =>
        typeof page === "object" &&
        page !== null &&
        TOOL_ORDER.includes(page.tool) &&
        typeof page.title === "string" &&
        typeof page.url === "string" &&
        typeof page.visitedAt === "number",
    );
  } catch {
    return [];
  }
}
