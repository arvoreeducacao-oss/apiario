import { KEYBOARD_AWAY_SCRIPT, PAGE_KEYBOARD_SCRIPT, readKeyboardRequest } from "./pageKeyboard";

type PageKeyboard = { plain: (on: unknown) => void };

function openPage() {
  const sent: string[] = [];
  const heard: string[] = [];
  const page: { toolsAppKeyboard?: PageKeyboard; [name: string]: unknown } = {
    ReactNativeWebView: { postMessage: (message: string) => sent.push(message) },
    dispatchEvent: (event: { type: string }) => heard.push(event.type),
  };
  class PageEvent {
    constructor(readonly type: string) {}
  }
  const run = () => new Function("window", "CustomEvent", PAGE_KEYBOARD_SCRIPT)(page, PageEvent);
  run();
  return { heard, page, run, sent };
}

it("asks for a keyboard without the bar on top, and for it back", () => {
  const { heard, page, sent } = openPage();
  page.toolsAppKeyboard?.plain(true);
  page.toolsAppKeyboard?.plain(false);
  expect(heard).toEqual(["toolsappkeyboardready"]);
  expect(sent.map(readKeyboardRequest)).toEqual([{ plain: true }, { plain: false }]);
});

it("arrives once in the same page", () => {
  const { heard, run } = openPage();
  run();
  expect(heard).toHaveLength(1);
});

it("ignores what is not about the keyboard", () => {
  expect(readKeyboardRequest("not json")).toBeNull();
  expect(readKeyboardRequest(JSON.stringify({ type: "call", plain: true }))).toBeNull();
  expect(readKeyboardRequest(JSON.stringify({ type: "keyboard", plain: "yes" }))).toBeNull();
});

describe("closing the keyboard without its bar", () => {
  type Node = { tagName: string; matches: () => boolean };
  type Finger = { clientX: number; clientY: number };
  type Touch = { touches: Finger[]; composedPath: () => unknown[] };

  const words: Node = { tagName: "P", matches: () => false };
  const send: Node = { tagName: "BUTTON", matches: () => true };

  function writeIn(inside = false) {
    const listeners: Record<string, (event: Touch) => void> = {};
    const blur = jest.fn();
    const field = { tagName: "INPUT", matches: () => true, blur };
    const host = { tagName: "X-FIELD", shadowRoot: { activeElement: field } };
    new Function("window", "document", "setTimeout", KEYBOARD_AWAY_SCRIPT)(
      {
        addEventListener: (name: string, answer: (event: Touch) => void) => {
          listeners[name] = answer;
        },
      },
      { activeElement: inside ? host : field },
      (run: () => void) => run(),
    );
    const move = (node: unknown, ...fingers: [number, number][]) => {
      const at = ([clientX, clientY]: [number, number]): Touch => ({
        touches: [{ clientX, clientY }],
        composedPath: () => [node],
      });
      const [first = [0, 0], ...rest] = fingers;
      listeners.touchstart?.(at(first));
      rest.forEach((finger) => listeners.touchmove?.(at(finger)));
      listeners.touchend?.({ touches: [], composedPath: () => [node] });
    };
    return { blur, field, move };
  }

  it("closes when the finger drags the page down", () => {
    const { blur, move } = writeIn();
    move(send, [100, 300], [102, 330], [104, 350]);
    expect(blur).toHaveBeenCalledTimes(1);
  });

  it("closes when the person touches the page outside the field", () => {
    const { blur, move } = writeIn(true);
    move(words, [100, 300]);
    expect(blur).toHaveBeenCalledTimes(1);
  });

  it("stays while the person reads on, drags aside, uses a control or the field", () => {
    const { blur, field, move } = writeIn();
    move(words, [100, 300], [100, 200]);
    move(words, [100, 300], [180, 345]);
    move(send, [100, 300]);
    move(field, [100, 300], [100, 400]);
    expect(blur).not.toHaveBeenCalled();
  });
});
