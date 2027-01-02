import type { StoredRecording } from "@/recorder/recordings";

import {
  answeringStart,
  PAGE_RECORDER_SCRIPT,
  pageRecorderView,
  readRecorderRequest,
  recordingPage,
  showingView,
  tellingLevel,
  tellingProblem,
} from "./pageRecorder";

type Heard = { type: string; detail: unknown };

type PageRecorder = {
  taken: boolean;
  view: unknown;
  take: (draws?: { problems: boolean }) => void;
  start: (asks?: { again: boolean }) => Promise<string>;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  retry: (id: string) => void;
  discard: (id: string) => void;
  openSettings: () => void;
};

class PageEvent {
  readonly detail: unknown;

  constructor(
    readonly type: string,
    given: { detail: unknown },
  ) {
    this.detail = given.detail;
  }
}

function openPage() {
  const sent: string[] = [];
  const heard: Heard[] = [];
  const page: { toolsAppRecorder?: PageRecorder; [name: string]: unknown } = {
    ReactNativeWebView: { postMessage: (message: string) => sent.push(message) },
    dispatchEvent: ({ type, detail }: PageEvent) => heard.push({ type, detail }),
  };
  const run = (script: string) => new Function("window", "CustomEvent", script)(page, PageEvent);
  run(PAGE_RECORDER_SCRIPT);
  const recorder = page.toolsAppRecorder;
  if (!recorder) {
    throw new Error("the page has no recorder");
  }
  return { heard, page, recorder, run, sent };
}

const kept: StoredRecording = {
  id: "one",
  startedAt: 1000,
  mime: "audio/mp4",
  recordedMs: 500,
  closed: false,
  owner: { email: "nina@example.com" } as StoredRecording["owner"],
  meetingId: "meeting",
  sentBytes: 0,
  parts: 0,
  cutMs: 0,
  restarts: 0,
  ended: false,
  lines: 0,
  transcript: "waiting",
  transcriptTries: 0,
  refused: null,
};

const live = {
  id: "one",
  mime: "audio/mp4",
  startedAt: 1000,
  state: "recording" as const,
  recordedMs: 900,
  runningSince: 2000,
  muted: false,
  failure: null,
};

it("carries each thing the page asks", () => {
  const { recorder, sent } = openPage();
  recorder.take();
  void recorder.start();
  recorder.pause();
  recorder.resume();
  recorder.stop();
  recorder.retry("one");
  recorder.discard("one");
  recorder.openSettings();
  expect(recorder.taken).toBe(true);
  expect(sent.map(readRecorderRequest)).toEqual([
    { do: "arrive" },
    { do: "take", problems: false },
    { do: "start", ask: 1, again: false },
    { do: "pause" },
    { do: "resume" },
    { do: "stop" },
    { do: "retry", id: "one" },
    { do: "discard", id: "one" },
    { do: "settings" },
  ]);
});

it("answers the start that asked, once", async () => {
  const { recorder, run } = openPage();
  const first = recorder.start();
  const second = recorder.start();
  run(answeringStart(2, "offline"));
  run(answeringStart(1, "started"));
  run(answeringStart(1, "failed"));
  await expect(first).resolves.toBe("started");
  await expect(second).resolves.toBe("offline");
});

it("tells the page the recording and the level", () => {
  const { heard, recorder, run } = openPage();
  const view = pageRecorderView({ status: live, waiting: [kept], offline: false, delivered: null });
  run(showingView(view));
  run(tellingLevel(1.7));
  expect(recorder.view).toEqual(view);
  expect(heard).toEqual([
    { type: "toolsapprecorderready", detail: undefined },
    { type: "toolsapprecorder", detail: view },
    { type: "toolsapprecorderlevel", detail: 1 },
  ]);
});

it("does nothing on a page without the recorder", () => {
  const page = {};
  expect(() => new Function("window", tellingLevel(0.5))(page)).not.toThrow();
});

it("keeps the same recorder when the script runs again on the same page", () => {
  const { page, recorder, run, sent } = openPage();
  run(PAGE_RECORDER_SCRIPT);
  expect(page.toolsAppRecorder).toBe(recorder);
  expect(sent).toHaveLength(1);
});

it("ignores a message it does not know", () => {
  for (const message of [
    "",
    "null",
    "[]",
    '{"type":"record"}',
    '{"type":"recorder"}',
    '{"type":"recorder","do":"start"}',
    '{"type":"recorder","do":"discard"}',
    '{"type":"recorder","do":"discard","id":7}',
    '{"type":"recorder","do":"toString"}',
  ]) {
    expect(readRecorderRequest(message)).toBeNull();
  }
});

it("separates the recording that runs from the ones that wait", () => {
  const refused = { ...kept, id: "two", closed: true, refused: "status 413" };
  const view = pageRecorderView({
    status: { ...live, state: "paused", runningSince: null },
    waiting: [kept, refused],
    offline: true,
    delivered: null,
  });
  expect(view).toMatchObject({
    state: "paused",
    current: { id: "one", meetingId: "meeting", recordedMs: 900 },
    runningSince: null,
    offline: true,
    waiting: [{ id: "two", refused: "status 413" }],
  });
});

it("tells the page that draws it why the recording did not start, and takes the new try", () => {
  const { heard, recorder, run, sent } = openPage();
  recorder.take({ problems: true });
  run(tellingProblem("not-allowed"));
  void recorder.start({ again: true });
  expect(heard).toContainEqual({ type: "toolsapprecorderproblem", detail: "not-allowed" });
  expect(sent.map(readRecorderRequest).slice(-2)).toEqual([
    { do: "take", problems: true },
    { do: "start", ask: 1, again: true },
  ]);
});

it("tells the name of the meeting the recording started from", () => {
  const named = { ...kept, title: "Weekly planning" };
  const view = pageRecorderView({ status: live, waiting: [named], offline: false, delivered: null });
  expect(view.current).toMatchObject({ id: "one", title: "Weekly planning" });
  const unnamed = pageRecorderView({ status: live, waiting: [kept], offline: false, delivered: null });
  expect(unnamed.current).toMatchObject({ id: "one", title: null });
});

it("opens ZumZum on the recording", () => {
  expect(new URL(recordingPage()).searchParams.get("view")).toBe("recording");
});

it("rests after the recording stops, and never tells the key of the person", () => {
  const view = pageRecorderView({
    status: { ...live, state: "stopped", runningSince: null },
    waiting: [{ ...kept, closed: true }],
    offline: false,
    delivered: null,
  });
  expect(view).toMatchObject({ state: "idle", current: null, waiting: [{ id: "one", closed: true }] });
  expect(JSON.stringify(view)).not.toContain("owner");
});
