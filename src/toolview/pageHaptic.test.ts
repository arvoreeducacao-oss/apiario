import { PAGE_HAPTIC_SCRIPT, readPageTouch } from "./pageHaptic";

type Page = {
  toolsAppHaptic?: (touch: string) => void;
  ReactNativeWebView: { postMessage: (message: string) => void };
};

function openPage() {
  const sent: string[] = [];
  const page: Page = {
    ReactNativeWebView: { postMessage: (message) => sent.push(message) },
  };
  const run = () => new Function("window", PAGE_HAPTIC_SCRIPT)(page);
  return { page, run, sent };
}

it("gives the page a way to ask for each touch", () => {
  const { page, run, sent } = openPage();
  run();
  for (const touch of ["tap", "hold", "pick", "done", "wrong"]) {
    page.toolsAppHaptic?.(touch);
  }
  expect(sent.map(readPageTouch)).toEqual(["tap", "hold", "pick", "done", "wrong"]);
});

it("keeps the same way when the script runs again on the same page", () => {
  const { page, run } = openPage();
  run();
  const first = page.toolsAppHaptic;
  run();
  expect(page.toolsAppHaptic).toBe(first);
});

it("feels nothing for a message it does not know", () => {
  for (const message of [
    "",
    "null",
    "[]",
    '{"type":"page-hold"}',
    '{"type":"haptic"}',
    '{"type":"haptic","touch":7}',
    '{"type":"haptic","touch":"earthquake"}',
    '{"type":"haptic","touch":"toString"}',
  ]) {
    expect(readPageTouch(message)).toBeNull();
  }
});
