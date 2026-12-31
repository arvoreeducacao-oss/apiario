import { isPageHold, PAGE_HOLD_SCRIPT } from "./pageHold";

function openPage() {
  const heard: (() => void)[] = [];
  const sent: string[] = [];
  const page = {
    addEventListener: (name: string, listener: () => void) => {
      if (name === "itemhold") {
        heard.push(listener);
      }
    },
    ReactNativeWebView: { postMessage: (message: string) => sent.push(message) },
  };
  const run = () => new Function("window", PAGE_HOLD_SCRIPT)(page);
  return { hold: () => heard.forEach((listener) => listener()), run, sent };
}

it("tells the app that the finger is on an item with its own menu", () => {
  const { hold, run, sent } = openPage();
  run();
  expect(sent).toEqual([]);
  hold();
  expect(sent.map(isPageHold)).toEqual([true]);
});

it("tells it once when the script runs again on the same page", () => {
  const { hold, run, sent } = openPage();
  run();
  run();
  hold();
  expect(sent).toHaveLength(1);
});

it("hears only the hold of the page", () => {
  for (const message of ["", "null", "[]", "{}", '"page-hold"', '{"type":"page"}']) {
    expect(isPageHold(message)).toBe(false);
  }
});
