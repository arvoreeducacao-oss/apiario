import { answeringTrial, PAGE_TRIAL_SCRIPT, readTrialRequest } from "./pageTrial";

type TrialCall = { version: number; ring: () => Promise<string> };

class PageEvent {
  constructor(readonly type: string) {}
}

function openPage() {
  const sent: string[] = [];
  const heard: string[] = [];
  const page: { toolsAppTrialCall?: TrialCall; [name: string]: unknown } = {
    ReactNativeWebView: { postMessage: (message: string) => sent.push(message) },
    dispatchEvent: ({ type }: PageEvent) => heard.push(type),
  };
  const run = (script: string) => new Function("window", "CustomEvent", script)(page, PageEvent);
  run(PAGE_TRIAL_SCRIPT);
  const call = page.toolsAppTrialCall;
  if (!call) {
    throw new Error("the page cannot ask for a call");
  }
  return { call, heard, run, sent };
}

it("answers the call the page asked for, and only that one", async () => {
  const { call, heard, run, sent } = openPage();
  const first = call.ring();
  const second = call.ring();
  expect(heard).toEqual(["toolsapptrialcallready"]);
  expect(sent.map(readTrialRequest)).toEqual([1, 2]);
  run(answeringTrial(2, "deaf"));
  run(answeringTrial(1, "rings"));
  await expect(first).resolves.toBe("rings");
  await expect(second).resolves.toBe("deaf");
});

it.each(["", "null", "{}", '{"type":"trial-call"}', '{"type":"trial-call","ask":"1"}', '{"type":"call","ask":1}'])(
  "ignores %s",
  (data) => {
    expect(readTrialRequest(data)).toBeNull();
  },
);
