export type TrialHeard = "rings" | "deaf" | "failed";

export const PAGE_TRIAL_SCRIPT = `
(function () {
  if (window.toolsAppTrialCall) { return true; }
  var answers = {};
  var asked = 0;
  window.toolsAppTrialCall = {
    version: 1,
    ring: function () {
      asked += 1;
      var mine = asked;
      return new Promise(function (resolve) {
        answers[mine] = resolve;
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: "trial-call", ask: mine }));
      });
    }
  };
  window.__toolsAppTrialCallApp = {
    answer: function (mine, heard) {
      var resolve = answers[mine];
      delete answers[mine];
      if (resolve) { resolve(heard); }
    }
  };
  window.dispatchEvent(new CustomEvent("toolsapptrialcallready"));
})();
true;
`;

export const answeringTrial = (ask: number, heard: TrialHeard): string =>
  `window.__toolsAppTrialCallApp&&window.__toolsAppTrialCallApp.answer(${ask},${JSON.stringify(heard)});true;`;

export function readTrialRequest(data: string): number | null {
  try {
    const message = JSON.parse(data) as Record<string, unknown> | null;
    const ask = message?.type === "trial-call" ? message.ask : null;
    return typeof ask === "number" && Number.isSafeInteger(ask) ? ask : null;
  } catch {
    return null;
  }
}
