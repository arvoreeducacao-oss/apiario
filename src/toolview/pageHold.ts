export const PAGE_HOLD_SCRIPT = `
(function () {
  if (window.__toolsAppHold) { return true; }
  window.__toolsAppHold = true;
  window.addEventListener("itemhold", function () {
    window.ReactNativeWebView.postMessage('{"type":"page-hold"}');
  });
})();
true;
`;

export function isPageHold(data: string): boolean {
  try {
    const message: unknown = JSON.parse(data);
    return (
      typeof message === "object" &&
      message !== null &&
      "type" in message &&
      message.type === "page-hold"
    );
  } catch {
    return false;
  }
}
