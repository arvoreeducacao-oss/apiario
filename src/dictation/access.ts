import { Linking } from "react-native";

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

function openAppSettings(): void {
  void Linking.openSettings().catch(() => undefined);
}

export function openKeyboardSettings(): void {
  if (dictation?.openKeyboards) {
    dictation.openKeyboards();
  } else {
    openAppSettings();
  }
}

export function openDictationSettings(): void {
  const state = dictation?.state();
  if (state?.microphone === "granted" && !state.keyboard) {
    openKeyboardSettings();
  } else {
    openAppSettings();
  }
}
