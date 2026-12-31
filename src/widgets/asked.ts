import { fromBase64Url, fromUtf8 } from "@/bytes/bytes";
import { isTool, type ToolId, TOOLS } from "@/tools/tools";

import { homeWidgets } from "../../modules/home-widgets";

export type HivePage = { open: string } | { new: "1" | "voice" } | null;

export type Asked =
  | { kind: "home" }
  | { kind: "tool"; tool: ToolId }
  | { kind: "notice"; id: string }
  | { kind: "ask"; dictate: boolean }
  | { kind: "record"; start: boolean }
  | { kind: "hive"; page: HivePage }
  | { kind: "notices" }
  | { kind: "page"; url: string }
  | { kind: "widgets" }
  | { kind: "configure"; id: number };

export function readAsked(text: string | null | undefined): Asked | null {
  if (!text) {
    return null;
  }
  const slash = text.indexOf("/");
  const name = slash < 0 ? text : text.slice(0, slash);
  const detail = slash < 0 ? "" : text.slice(slash + 1);
  switch (name) {
    case "home":
      return { kind: "home" };
    case "tool":
      return isTool(detail) ? { kind: "tool", tool: detail } : null;
    case "notice":
      return detail ? { kind: "notice", id: detail } : null;
    case "ask":
      return { kind: "ask", dictate: detail === "dictate" };
    case "record":
      return { kind: "record", start: detail === "start" };
    case "hive":
      return readHive(detail);
    case "notices":
      return { kind: "notices" };
    case "page":
      return readPage(detail);
    case "widgets":
      return { kind: "widgets" };
    case "configure":
      return /^\d+$/.test(detail) ? { kind: "configure", id: Number(detail) } : null;
    default:
      return null;
  }
}

function readHive(detail: string): Asked | null {
  switch (detail) {
    case "home":
      return { kind: "hive", page: null };
    case "new":
      return { kind: "hive", page: { new: "1" } };
    case "voice":
      return { kind: "hive", page: { new: "voice" } };
    default: {
      const chat = /^open\/([A-Za-z0-9._-]{1,120})$/.exec(detail)?.[1];
      return chat ? { kind: "hive", page: { open: chat } } : null;
    }
  }
}

function readPage(detail: string): Asked | null {
  const bytes = fromBase64Url(detail);
  if (!bytes) {
    return null;
  }
  try {
    const { protocol, username, password, href } = new URL(fromUtf8(bytes));
    return protocol === "https:" && !username && !password ? { kind: "page", url: href } : null;
  } catch {
    return null;
  }
}

export function askHive(page: HivePage, address: string | null): string | null {
  if (!page || !address) {
    return null;
  }
  const url = new URL("/phone/", address);
  for (const [name, value] of Object.entries(page)) {
    url.searchParams.set(name, value);
  }
  return url.toString();
}

export function askPolen(dictate: boolean): string {
  return `${TOOLS.polen.url}/?compose=${dictate ? "dictate" : "type"}`;
}

let early = readAsked(homeWidgets?.takeAsked());

export function openedByWidget(): boolean {
  return early !== null;
}

export function onAsked(follow: (asked: Asked) => void): () => void {
  const pass = (asked: Asked | null) => {
    if (asked) {
      follow(asked);
    }
  };
  const first = setTimeout(() => {
    pass(early ?? readAsked(homeWidgets?.takeAsked()));
    early = null;
  }, 0);
  const asks = homeWidgets?.addListener("onAsk", () => pass(readAsked(homeWidgets?.takeAsked())));
  return () => {
    clearTimeout(first);
    asks?.remove();
  };
}
