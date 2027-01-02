import { isSameHost } from "./navigation";

const EVENT = "toolsappopen";

type PageNews = { kind: "opens" } | { kind: "opened"; url: string };

export type Loaded = { url: string | null; turn: number };

export const opensInPage = (opens: boolean, loaded: Loaded, url: string | null): boolean =>
  opens && url !== null && loaded.url !== null && isSameHost(url, loaded.url);

export const loadedAfter = (loaded: Loaded, url: string | null): Loaded => ({
  url,
  turn: loaded.url === url ? loaded.turn + 1 : loaded.turn,
});

export function readPageNews(data: string): PageNews | null {
  try {
    const message = JSON.parse(data) as Record<string, unknown> | null;
    if (message?.type === "tools-app-opens") {
      return { kind: "opens" };
    }
    return message?.type === "tools-app-opened" && typeof message.url === "string"
      ? { kind: "opened", url: message.url }
      : null;
  } catch {
    return null;
  }
}

export const openingScript = (url: string, files: number): string =>
  `window.dispatchEvent(new CustomEvent("${EVENT}",{detail:${JSON.stringify({ url, files })}}));true;`;
