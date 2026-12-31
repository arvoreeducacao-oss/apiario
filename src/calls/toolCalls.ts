import { AppState } from "react-native";

import { type NoticeTarget, readTarget } from "@/notices/notice";

import { type ToolCall, toolCalls } from "../../modules/hive-replies/tool-calls";

const OPENS_IN: readonly ToolCall["state"][] = ["connecting", "answered", "returning"];

let call: ToolCall | null = null;
let opened: string | null = null;
const listeners = new Set<() => void>();

function take(next: ToolCall | null): void {
  call = next;
  listeners.forEach((listener) => listener());
}

toolCalls?.addListener("onToolCall", (told) => take(told.call ?? null));
toolCalls?.current().then(
  (now) => (now && !call ? take(now) : undefined),
  () => undefined,
);

export const currentToolCall = (): ToolCall | null => call;

export function subscribeToToolCall(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function onAnsweredCall(open: (target: NoticeTarget) => void): () => void {
  const follow = () => {
    if (
      !call?.arrived ||
      !call.url ||
      call.id === opened ||
      !OPENS_IN.includes(call.state) ||
      AppState.currentState !== "active"
    ) {
      return;
    }
    opened = call.id;
    const target = readTarget(call);
    if (target) {
      open(target);
    }
  };

  follow();
  const unsubscribe = subscribeToToolCall(follow);
  const state = AppState.addEventListener("change", follow);
  return () => {
    unsubscribe();
    state.remove();
  };
}
