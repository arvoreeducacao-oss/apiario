export const PAGE_KEYBOARD_SCRIPT = `
(function () {
  if (window.toolsAppKeyboard) { return true; }
  window.toolsAppKeyboard = {
    version: 1,
    plain: function (on) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: "keyboard", plain: Boolean(on) }));
    }
  };
  window.dispatchEvent(new CustomEvent("toolsappkeyboardready"));
})();
true;
`;

export const KEYBOARD_AWAY_SCRIPT = `
(function () {
  if (window.__toolsAppKeyboardAway) { return true; }
  window.__toolsAppKeyboardAway = true;
  var DRAG = 40;
  var STILL = 10;
  var CONTROLS = "button, a, label, summary, input, textarea, select, [contenteditable]" +
    ["button", "link", "option", "menuitem", "tab", "switch", "checkbox", "radio"].map(function (role) {
      return ", [role=" + role + "]";
    }).join("");
  var touch = null;
  function field() {
    var at = document.activeElement;
    while (at && at.shadowRoot && at.shadowRoot.activeElement) { at = at.shadowRoot.activeElement; }
    return at && (at.isContentEditable || at.tagName === "INPUT" || at.tagName === "TEXTAREA") ? at : null;
  }
  function listen(name, answer) {
    window.addEventListener(name, answer, { capture: true, passive: true });
  }
  listen("touchstart", function (event) {
    var writing = field();
    var path = event.composedPath();
    var finger = event.touches[0];
    touch = writing && event.touches.length === 1 && path.indexOf(writing) < 0
      ? {
          field: writing,
          x: finger.clientX,
          y: finger.clientY,
          far: false,
          control: path.some(function (node) { return Boolean(node.matches) && node.matches(CONTROLS); })
        }
      : null;
  });
  listen("touchmove", function (event) {
    if (!touch) { return; }
    var down = event.touches[0].clientY - touch.y;
    var aside = Math.abs(event.touches[0].clientX - touch.x);
    touch.far = touch.far || Math.max(Math.abs(down), aside) > STILL;
    if (down > DRAG && down > aside * 2) {
      touch.field.blur();
      touch = null;
    }
  });
  listen("touchend", function () {
    var tap = touch;
    touch = null;
    if (tap && !tap.far && !tap.control) {
      setTimeout(function () {
        if (field() === tap.field) { tap.field.blur(); }
      }, 120);
    }
  });
  listen("touchcancel", function () { touch = null; });
})();
true;
`;

export function readKeyboardRequest(data: string): { plain: boolean } | null {
  try {
    const message = JSON.parse(data) as Record<string, unknown> | null;
    return message?.type === "keyboard" && typeof message.plain === "boolean"
      ? { plain: message.plain }
      : null;
  } catch {
    return null;
  }
}
