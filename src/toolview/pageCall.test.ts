import type { ToolCall } from "../../modules/hive-replies/tool-calls";

import {
  answeringPlace,
  callForPage,
  PAGE_CALL_SCRIPT,
  readCallRequest,
  showingCall,
} from "./pageCall";

type Heard = { type: string; detail: unknown };

type PageCall = {
  view: unknown;
  place: (call: unknown) => Promise<string>;
  hangUp: () => void;
  mute: (on: boolean) => void;
  speaker: (on: boolean) => void;
  press: (digits: string | number) => void;
  send: (message: unknown) => void;
  openSettings: () => void;
};

class PageEvent {
  readonly detail: unknown;

  constructor(
    readonly type: string,
    given: { detail: unknown },
  ) {
    this.detail = given.detail;
  }
}

function openPage() {
  const sent: string[] = [];
  const heard: Heard[] = [];
  const page: { toolsAppCall?: PageCall; [name: string]: unknown } = {
    ReactNativeWebView: { postMessage: (message: string) => sent.push(message) },
    dispatchEvent: ({ type, detail }: PageEvent) => heard.push({ type, detail }),
  };
  const run = (script: string) => new Function("window", "CustomEvent", script)(page, PageEvent);
  run(PAGE_CALL_SCRIPT);
  const line = page.toolsAppCall;
  if (!line) {
    throw new Error("the page has no line");
  }
  return { heard, line, page, run, sent };
}

const line = { kind: "twilio", token: "short-lived", params: { To: "+5511999990000" } };
const placed = { id: "deal-1", title: "Nina Prado", subtitle: "Colégio Horizonte", line };

const live: ToolCall = {
  id: "deal-1",
  tool: "favo",
  title: "Nina Prado",
  subtitle: "Colégio Horizonte",
  url: "https://favo.northwind.example/conversations/1",
  arrived: true,
  state: "answered",
  callSid: "CA1",
  startedAt: 1000,
  muted: false,
  speaker: false,
  weak: false,
};

const from = "https://favo.northwind.example/conversations/1";

const reading = (data: string) => readCallRequest(data, from);

const asking = (message: object) => reading(JSON.stringify({ type: "call", ...message }));

it("carries each thing the page asks", () => {
  const { line: call, sent } = openPage();
  void call.place(placed);
  call.mute(true);
  call.speaker(false);
  call.press(5);
  call.send({ answer: "Pode mandar" });
  call.hangUp();
  call.openSettings();
  expect(sent.map(reading)).toEqual([
    { do: "arrive" },
    { do: "place", ask: 1, call: placed },
    { do: "mute", on: true },
    { do: "speaker", on: false },
    { do: "press", digits: "5" },
    { do: "send", message: { answer: "Pode mandar" } },
    { do: "hangUp" },
    { do: "settings" },
  ]);
});

it("answers the call that was placed, once", async () => {
  const { line: call, run } = openPage();
  const first = call.place(placed);
  const second = call.place(placed);
  run(answeringPlace(2, "busy"));
  run(answeringPlace(1, "placed"));
  run(answeringPlace(1, "busy"));
  await expect(first).resolves.toBe("placed");
  await expect(second).resolves.toBe("busy");
});

it("shows the call to the page and keeps it for who arrives late", () => {
  const { heard, line: call, run } = openPage();
  const view = callForPage(live, "favo");
  run(showingCall(view));
  expect(call.view).toEqual(view);
  expect(heard).toEqual([
    { type: "toolsappcallready", detail: undefined },
    { type: "toolsappcall", detail: view },
  ]);
  run(showingCall(null));
  expect(call.view).toBeNull();
});

it("shows a call only to the page of its tool", () => {
  expect(callForPage(live, "polen")).toBeNull();
  expect(callForPage(null, "favo")).toBeNull();
  expect(callForPage(live, "favo")).not.toHaveProperty("url");
});

it("does not place a call it cannot read", () => {
  const place = (call: unknown) => asking({ do: "place", ask: 1, call });
  const refused = { do: "place", ask: 1, call: null };
  expect(place(null)).toEqual(refused);
  expect(place({ ...placed, title: " " })).toEqual(refused);
  expect(place({ ...placed, line: { kind: "other", token: "a" } })).toEqual(refused);
  expect(place({ ...placed, line: { kind: "twilio" } })).toEqual(refused);
  expect(place({ ...placed, subtitle: 4, line: { ...line, params: { To: "1", at: 2 } } })).toEqual({
    do: "place",
    ask: 1,
    call: { ...placed, subtitle: "", line: { ...line, params: { To: "1" } } },
  });
});

it("places a call whose sound goes through the server of the page, and only that one", () => {
  const through = (url: unknown) =>
    asking({ do: "place", ask: 1, call: { ...placed, line: { kind: "socket", url, token: "a" } } });
  const own = "wss://favo.northwind.example/voice/1";
  expect(through(own)).toEqual({
    do: "place",
    ask: 1,
    call: { ...placed, line: { kind: "socket", url: own, token: "a" } },
  });
  for (const other of [
    "wss://example.com/voice/1",
    "wss://favo.northwind.example.example.com/voice/1",
    "https://favo.northwind.example/voice/1",
    undefined,
  ]) {
    expect(through(other)).toEqual({ do: "place", ask: 1, call: null });
  }
});

it("ignores what is not about a call", () => {
  expect(reading("not json")).toBeNull();
  expect(reading(JSON.stringify({ type: "recorder", do: "arrive" }))).toBeNull();
  expect(asking({ do: "send", message: "words" })).toBeNull();
  expect(asking({ do: "send", message: { words: "a".repeat(9000) } })).toBeNull();
  expect(asking({ do: "press", digits: "call me" })).toBeNull();
  expect(asking({ do: "mute" })).toBeNull();
  expect(asking({ do: "place", call: placed })).toBeNull();
});

it("arrives once in the same page", () => {
  const { run, sent } = openPage();
  run(PAGE_CALL_SCRIPT);
  expect(sent).toHaveLength(1);
});
