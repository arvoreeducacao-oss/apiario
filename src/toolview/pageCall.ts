import type { ToolId } from "@/tools/tools";

import type { ToolCall, ToolCallLine } from "../../modules/hive-replies/tool-calls";
import { isSameHost } from "./navigation";

export type PageCallView = Omit<ToolCall, "tool" | "url">;

export type PlacedCall = { id: string; title: string; subtitle: string; line: ToolCallLine };

export type CallRequest =
  | { do: "arrive" | "hangUp" | "settings" }
  | { do: "mute" | "speaker"; on: boolean }
  | { do: "press"; digits: string }
  | { do: "send"; message: Record<string, unknown> }
  | { do: "place"; ask: number; call: PlacedCall | null };

const PLAIN = ["arrive", "hangUp", "settings"] as const;
const WITH_ON = ["mute", "speaker"] as const;
const DIGITS = /^[0-9*#]{1,32}$/;
const LONGEST_ID = 200;
const LONGEST_TITLE = 80;
const LONGEST_SUBTITLE = 120;
const LONGEST_MESSAGE = 8000;

export const PAGE_CALL_SCRIPT = `
(function () {
  if (window.toolsAppCall) { return true; }
  var answers = {};
  var asked = 0;
  function ask(message) {
    message.type = "call";
    window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  function tell(name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }
  var line = {
    version: 1,
    view: null,
    place: function (call) {
      asked += 1;
      var mine = asked;
      return new Promise(function (resolve) {
        answers[mine] = resolve;
        ask({ do: "place", ask: mine, call: call });
      });
    },
    hangUp: function () { ask({ do: "hangUp" }); },
    mute: function (on) { ask({ do: "mute", on: Boolean(on) }); },
    speaker: function (on) { ask({ do: "speaker", on: Boolean(on) }); },
    press: function (digits) { ask({ do: "press", digits: String(digits) }); },
    send: function (message) { ask({ do: "send", message: message }); },
    openSettings: function () { ask({ do: "settings" }); }
  };
  window.toolsAppCall = line;
  window.__toolsAppCallApp = {
    show: function (view) {
      line.view = view;
      tell("toolsappcall", view);
    },
    answer: function (mine, outcome) {
      var resolve = answers[mine];
      delete answers[mine];
      if (resolve) { resolve(outcome); }
    }
  };
  ask({ do: "arrive" });
  tell("toolsappcallready");
})();
true;
`;

function calling(name: "show" | "answer", ...values: unknown[]): string {
  const given = values.map((value) => JSON.stringify(value)).join(",");
  return `window.__toolsAppCallApp&&window.__toolsAppCallApp.${name}(${given});true;`;
}

export const showingCall = (view: PageCallView | null): string => calling("show", view);

export const answeringPlace = (ask: number, outcome: string): string =>
  calling("answer", ask, outcome);

export function callForPage(call: ToolCall | null, tool: ToolId): PageCallView | null {
  if (call?.tool !== tool) {
    return null;
  }
  const { tool: _tool, url: _url, ...view } = call;
  return view;
}

function isOneOf<Name extends string>(names: readonly Name[], value: unknown): value is Name {
  return names.some((name) => name === value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown, longest: number): value is string {
  return typeof value === "string" && value.trim() !== "" && value.length <= longest;
}

function readLine(value: unknown, from: string): ToolCallLine | null {
  if (!isRecord(value) || typeof value.token !== "string") {
    return null;
  }
  if (value.kind === "socket") {
    const { url, token } = value;
    return typeof url === "string" && url.startsWith("wss://") && isSameHost(url, from)
      ? { kind: "socket", url, token }
      : null;
  }
  if (value.kind !== "twilio") {
    return null;
  }
  const params = isRecord(value.params) ? Object.entries(value.params) : [];
  return {
    kind: "twilio",
    token: value.token,
    params: Object.fromEntries(
      params.filter((param): param is [string, string] => typeof param[1] === "string"),
    ),
  };
}

function readCall(value: unknown, from: string): PlacedCall | null {
  if (!isRecord(value)) {
    return null;
  }
  const { id, title, subtitle } = value;
  const line = readLine(value.line, from);
  return line && isText(id, LONGEST_ID) && isText(title, LONGEST_TITLE)
    ? { id, title, subtitle: isText(subtitle, LONGEST_SUBTITLE) ? subtitle : "", line }
    : null;
}

export function readCallRequest(data: string, from: string): CallRequest | null {
  try {
    const message = JSON.parse(data) as Record<string, unknown> | null;
    if (message?.type !== "call") {
      return null;
    }
    const { do: wanted, ask, on, digits, message: given } = message;
    if (isOneOf(PLAIN, wanted)) {
      return { do: wanted };
    }
    if (isOneOf(WITH_ON, wanted) && typeof on === "boolean") {
      return { do: wanted, on };
    }
    if (wanted === "press" && typeof digits === "string" && DIGITS.test(digits)) {
      return { do: wanted, digits };
    }
    if (wanted === "send" && isRecord(given) && JSON.stringify(given).length <= LONGEST_MESSAGE) {
      return { do: wanted, message: given };
    }
    return wanted === "place" && typeof ask === "number"
      ? { do: wanted, ask, call: readCall(message.call, from) }
      : null;
  } catch {
    return null;
  }
}
