export const RECORD_BUTTON_SCRIPT = `
(function () {
  if (window.__toolsAppRecorder) { return true; }
  window.__toolsAppRecorder = true;
  var buttons = ["gravar", "nova-gravacao", "gravar-agora", "comecar-a-gravar"]
    .map(function (name) { return '[data-el="' + name + '"]'; })
    .join(", ");
  document.addEventListener("click", function (event) {
    if (window.toolsAppRecorder && window.toolsAppRecorder.taken) { return; }
    if (!(event.target instanceof Element) || !event.target.closest(buttons)) { return; }
    event.preventDefault();
    event.stopImmediatePropagation();
    window.ReactNativeWebView.postMessage('{"type":"record"}');
  }, true);
})();
true;
`;

export function isRecordRequest(data: string): boolean {
  try {
    const message: unknown = JSON.parse(data);
    return (
      typeof message === "object" &&
      message !== null &&
      "type" in message &&
      message.type === "record"
    );
  } catch {
    return false;
  }
}
