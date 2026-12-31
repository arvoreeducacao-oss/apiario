import { AppState } from "react-native";

import { TOOLS } from "@/tools/tools";

import { shareInbox } from "../../modules/share-inbox";

export const SHARE_ADDRESS = `${TOOLS.polen.url}/?compose=share`;

const PIECE_BYTES = 512 * 1024;
const SETTLE_MS = 150;

type Part =
  | { kind: "text"; text: string }
  | { kind: "file"; name: string; mime: string }
  | { kind: "chunk"; base64: string }
  | { kind: "end" };

export function openedByShare(): boolean {
  return Boolean(shareInbox?.waiting());
}

let last: string | null = null;

export function onShared(open: () => void): () => void {
  const look = () => {
    const batch = shareInbox?.waiting();
    if (batch && batch.id !== last) {
      last = batch.id;
      open();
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
}

export function isShareReady(data: string): boolean {
  try {
    const message: unknown = JSON.parse(data);
    return (
      typeof message === "object" &&
      message !== null &&
      "type" in message &&
      message.type === "polen-share-ready"
    );
  } catch {
    return false;
  }
}

export function partScript(part: Part): string {
  return `window.dispatchEvent(new CustomEvent("polen-shared-content",{detail:${JSON.stringify(part)}}));true;`;
}

let turn = 0;

export async function giveShared(run: (script: string) => void): Promise<void> {
  const batch = shareInbox?.waiting();
  if (!shareInbox || !batch) {
    return;
  }
  turn += 1;
  const mine = turn;
  await new Promise<void>((settled) => setTimeout(settled, SETTLE_MS));
  if (mine !== turn) {
    return;
  }
  const give = (part: Part) => run(partScript(part));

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
  shareInbox.remove(batch.id);
}
