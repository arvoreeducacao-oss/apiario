export const PAGE_EDGES_SCRIPT = `
(function () {
  if (window.__toolsAppEdges) { return true; }
  window.__toolsAppEdges = true;
  function asked() {
    var meta = document.querySelector('meta[name="tools-app"]');
    return meta !== null && /(^|[\\s,])edge-to-edge($|[\\s,])/.test(meta.getAttribute("content") || "");
  }
  function tell(whole) {
    watch.disconnect();
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: "edges", whole: whole }));
  }
  var watch = new MutationObserver(function () {
    if (asked()) { tell(true); }
  });
  watch.observe(document, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", function () { tell(asked()); }, { once: true });
})();
true;
`;

export function readEdgesRequest(data: string): { whole: boolean } | null {
  try {
    const message = JSON.parse(data) as Record<string, unknown> | null;
    return message?.type === "edges" && typeof message.whole === "boolean"
      ? { whole: message.whole }
      : null;
  } catch {
    return null;
  }
}
