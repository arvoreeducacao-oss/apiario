import { AppState } from "react-native";

import { type ToolCall, toolCalls } from "../../modules/hive-replies/tool-calls";
import { currentToolCall, onAnsweredCall } from "./toolCalls";

jest.mock("react-native", () => ({
  AppState: { currentState: "active", addEventListener: jest.fn(() => ({ remove: jest.fn() })) },
}));

jest.mock("../../modules/hive-replies/tool-calls", () => ({
  toolCalls: { addListener: jest.fn(), current: jest.fn(async () => null) },
}));

const tell = jest.mocked(toolCalls)?.addListener.mock.calls[0]?.[1];
const phone = AppState as { currentState: string };

const url = "https://favo.northwind.example/conversations/1";

const say = (id: string, change: Partial<ToolCall> = {}) =>
  tell?.({
    call: {
      id,
      tool: "favo",
      title: "Nina Prado",
      subtitle: "",
      url,
      arrived: true,
      state: "answered",
      muted: false,
      speaker: false,
      weak: false,
      ...change,
    },
  });

const comeBack = () => {
  phone.currentState = "active";
  jest.mocked(AppState.addEventListener).mock.lastCall?.[1]("active");
};

let stop: (() => void) | undefined;

function openedPages() {
  const open = jest.fn();
  stop = onAnsweredCall(open);
  return open;
}

beforeEach(() => {
  phone.currentState = "active";
});

afterEach(() => stop?.());

it("opens the page of a call the person took, once", () => {
  const open = openedPages();
  say("one", { state: "arriving" });
  expect(open).not.toHaveBeenCalled();
  say("one", { state: "connecting" });
  say("one");
  expect(open).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledWith({ tool: "favo", url });
});

it("waits for the person to come to the app", () => {
  phone.currentState = "background";
  const open = openedPages();
  say("two");
  expect(open).not.toHaveBeenCalled();
  comeBack();
  expect(open).toHaveBeenCalledTimes(1);
});

it("does not open a page for a call the page placed, or that is over", () => {
  const open = openedPages();
  say("three", { arrived: false });
  say("four", { state: "ended", ended: "taken" });
  expect(open).not.toHaveBeenCalled();
});

it("does not open an address of another tool", () => {
  const open = openedPages();
  say("five", { url: "https://example.com/" });
  say("six", { url: "https://polen.northwind.example/" });
  expect(open).not.toHaveBeenCalled();
});

it("keeps the last call for the page", () => {
  say("seven", { state: "ended", ended: "hungUp" });
  expect(currentToolCall()).toMatchObject({ id: "seven", ended: "hungUp" });
});
