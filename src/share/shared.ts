import { AppState } from "react-native";

import { isTool, type ToolId, TOOLS } from "@/tools/tools";

import { type SharedBatch, shareInbox } from "../../modules/share-inbox";

const FIRST_TOOL: ToolId = "polen";

const EVENT_OF_READY: Record<string, string> = {
  "tools-app-share-ready": "toolsappshared",
  "polen-share-ready": "polen-shared-content",
};

const PIECE_BYTES = 512 * 1024;
const SETTLE_MS = 150;

type Part =
  | { kind: "text"; text: string }
  | { kind: "file"; name: string; mime: string }
  | { kind: "chunk"; base64: string }
  | { kind: "end" };

export type Shared = { id: string; tool: ToolId; talk: string | null; files: number };

const toolOf = ({ tool }: SharedBatch): ToolId => (isTool(tool) ? tool : FIRST_TOOL);

export function shareAddress(
  { id, tool, talk, files }: Shared,
  hiveAddress: string | null,
): string | null {
  const { url, sharePage, talkPage } = TOOLS[tool];
  const home = tool === "hive" ? hiveAddress : url;
  const page = talk && talkPage ? talkPage : sharePage;
  if (!home || !page) {
    return null;
  }
  const path = page
    .replace("{share}", id)
    .replace("{files}", String(files))
    .replace("{talk}", encodeURIComponent(talk ?? ""));
  return `${new URL(home).origin}${path}`;
}

export function talkAddress(tool: ToolId, talk: string, hiveAddress: string | null): string | null {
  const { url, openTalkPage } = TOOLS[tool];
  const home = tool === "hive" ? hiveAddress : url;
  return home && openTalkPage
    ? `${new URL(home).origin}${openTalkPage.replace("{talk}", encodeURIComponent(talk))}`
    : null;
}

export function openedByShare(): boolean {
  return Boolean(shareInbox?.waiting());
}

let last: string | null = null;

export function onShared(open: (shared: Shared) => void): () => void {
  const look = () => {
    const batch = shareInbox?.waiting();
    if (batch && batch.id !== last) {
      last = batch.id;
      open({
        id: batch.id,
        tool: toolOf(batch),
        talk: batch.talk || null,
        files: batch.files.length,
      });
    }
  };

  const early = setTimeout(look, 0);
  const visits = AppState.addEventListener("change", (state) => {
    if (state === "active") {
      look();
    }
  });
  return () => {
    clearTimeout(early);
    visits.remove();
  };
}

export function forgetShared(): void {
  const batch = shareInbox?.waiting();
  if (batch) {
    shareInbox?.remove(batch.id);
  }
  shareInbox?.forgetTalks();
}

export function shareEventOf(data: string): string | null {
  try {
    const message: unknown = JSON.parse(data);
    const type =
      typeof message === "object" && message !== null && "type" in message ? message.type : null;
    return typeof type === "string" && Object.hasOwn(EVENT_OF_READY, type)
      ? EVENT_OF_READY[type]
      : null;
  } catch {
    return null;
  }
}

export function partScript(event: string, part: Part): string {
  return `window.dispatchEvent(new CustomEvent("${event}",{detail:${JSON.stringify(part)}}));true;`;
}

export function filesWaiting(tool: ToolId): number {
  const batch = shareInbox?.waiting();
  return batch && toolOf(batch) === tool ? batch.files.length : 0;
}

let turn = 0;

export async function giveShared(
  tool: ToolId,
  event: string,
  run: (script: string) => void,
): Promise<void> {
  const give = (part: Part) => run(partScript(event, part));
  const batch = shareInbox?.waiting();
  if (!shareInbox || !batch || toolOf(batch) !== tool) {
    give({ kind: "end" });
    return;
  }
  turn += 1;
  const mine = turn;
  await new Promise<void>((settled) => setTimeout(settled, SETTLE_MS));
  if (mine !== turn) {
    return;
  }
  if (batch.text) {
    give({ kind: "text", text: batch.text });
  }
  for (const [index, { name, mime, size }] of batch.files.entries()) {
    give({ kind: "file", name, mime });
    for (let offset = 0; offset < size; offset += PIECE_BYTES) {
      const base64 = await shareInbox.read(batch.id, index, offset, PIECE_BYTES).catch(() => null);
      if (mine !== turn) {
        return;
      }
      if (base64 === null) {
        break;
      }
      give({ kind: "chunk", base64 });
    }
  }
  give({ kind: "end" });
  if (batch.talk) {
    shareInbox.offerTalk(tool, batch.talk);
  }
  shareInbox.remove(batch.id);
}
