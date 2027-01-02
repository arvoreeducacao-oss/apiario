import type { DictationState } from "../../modules/dictation";

export type PageDictationView = Pick<DictationState, "microphone" | "keyboard" | "openAccess"> & {
  connected: boolean | null;
};

export type DictationRequest = { do: "open" | "close" | "settings" };

export type DictationPhone = "ios" | "android";

const ASKED = ["open", "close", "settings"] as const;

const VERSION: Record<DictationPhone, number> = { ios: 1, android: 2 };

export const pageDictationScript = (phone: DictationPhone): string => `
(function () {
  if (window.toolsAppDictation) { return true; }
  function ask(what) {
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: "dictation", do: what }));
  }
  function tell(name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }
  var dictation = {
    version: ${VERSION[phone]},
    phone: "${phone}",
    view: null,
    open: function () { ask("open"); },
    close: function () { ask("close"); },
    openSettings: function () { ask("settings"); }
  };
  window.toolsAppDictation = dictation;
  window.__toolsAppDictationApp = {
    show: function (view) {
      dictation.view = view;
      tell("toolsappdictation", view);
    }
  };
  tell("toolsappdictationready");
})();
true;
`;

export const showingDictation = (view: PageDictationView): string =>
  `window.__toolsAppDictationApp&&window.__toolsAppDictationApp.show(${JSON.stringify(view)});true;`;

export const dictationView = (
  { microphone, keyboard, openAccess }: DictationState,
  connected: boolean | null,
): PageDictationView => ({ microphone, keyboard, openAccess, connected });

export function readDictationRequest(data: string): DictationRequest | null {
  try {
    const message = JSON.parse(data) as Record<string, unknown> | null;
    const wanted = ASKED.find((name) => name === message?.do);
    return message?.type === "dictation" && wanted ? { do: wanted } : null;
  } catch {
    return null;
  }
}
