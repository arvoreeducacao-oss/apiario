import {
  vibrateDone,
  vibrateHold,
  vibrateSelection,
  vibrateTap,
  vibrateWrong,
} from "@/feedback/haptics";

const TOUCHES = {
  tap: vibrateTap,
  hold: vibrateHold,
  pick: vibrateSelection,
  done: vibrateDone,
  wrong: vibrateWrong,
} as const;

export type PageTouch = keyof typeof TOUCHES;

export const PAGE_HAPTIC_SCRIPT = `
(function () {
  if (window.toolsAppHaptic) { return true; }
  window.toolsAppHaptic = function (touch) {
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: "haptic", touch: String(touch) }));
  };
})();
true;
`;

export function readPageTouch(data: string): PageTouch | null {
  try {
    const message: unknown = JSON.parse(data);
    if (
      typeof message !== "object" ||
      message === null ||
      !("type" in message) ||
      message.type !== "haptic" ||
      !("touch" in message) ||
      typeof message.touch !== "string" ||
      !Object.hasOwn(TOUCHES, message.touch)
    ) {
      return null;
    }
    return message.touch as PageTouch;
  } catch {
    return null;
  }
}

export function feel(touch: PageTouch): void {
  TOUCHES[touch]();
}
