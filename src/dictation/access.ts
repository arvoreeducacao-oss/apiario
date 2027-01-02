import { isTool, TOOLS } from "@/tools/tools";

import { dictation as keyboard } from "../../modules/dictation";

export const dictation = isTool("zumzum") ? keyboard : null;

export const dictationPage = (): string => `${TOOLS.zumzum.url}/ditado`;

export function allowDictation(token: string): void {
  dictation?.save(TOOLS.zumzum.url ?? "", token);
}

export function renewDictation(token: string): void {
  if (dictation?.state().signedIn) {
    allowDictation(token);
  }
}
