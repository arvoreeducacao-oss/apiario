import type { StartProblem } from "@/recorder/questions";
import type { RecordingsView, StoredRecording } from "@/recorder/recordings";
import { TOOLS } from "@/tools/tools";

import type { RecorderStatus } from "../../modules/meeting-recorder";

type PageRecording = {
  id: string;
  meetingId: string | null;
  title: string | null;
  startedAt: number;
  recordedMs: number;
  closed: boolean;
  refused: string | null;
};

export type PageRecorderView = {
  state: "idle" | "recording" | "paused";
  current: PageRecording | null;
  runningSince: number | null;
  muted: boolean;
  offline: boolean;
  waiting: PageRecording[];
  delivered: { meetingId: string } | null;
};

export type RecorderRequest =
  | { do: "arrive" | "pause" | "resume" | "stop" | "settings" }
  | { do: "take"; problems: boolean }
  | { do: "start"; ask: number; again: boolean }
  | { do: "retry" | "discard"; id: string };

export const recordingPage = (): string => `${TOOLS.zumzum.url}/?view=recording`;

const PLAIN = ["arrive", "pause", "resume", "stop", "settings"] as const;
const WITH_ID = ["retry", "discard"] as const;

export const PAGE_RECORDER_SCRIPT = `
(function () {
  if (window.toolsAppRecorder) { return true; }
  var answers = {};
  var asked = 0;
  function ask(message) {
    message.type = "recorder";
    window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  function tell(name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }
  var recorder = {
    version: 1,
    taken: false,
    view: null,
    take: function (draws) {
      recorder.taken = true;
      ask({ do: "take", problems: Boolean(draws && draws.problems) });
    },
    start: function (asks) {
      asked += 1;
      var mine = asked;
      return new Promise(function (resolve) {
        answers[mine] = resolve;
        ask({ do: "start", ask: mine, again: Boolean(asks && asks.again) });
      });
    },
    pause: function () { ask({ do: "pause" }); },
    resume: function () { ask({ do: "resume" }); },
    stop: function () { ask({ do: "stop" }); },
    retry: function (id) { ask({ do: "retry", id: String(id) }); },
    discard: function (id) { ask({ do: "discard", id: String(id) }); },
    openSettings: function () { ask({ do: "settings" }); }
  };
  window.toolsAppRecorder = recorder;
  window.__toolsAppRecorderApp = {
    show: function (view) {
      recorder.view = view;
      tell("toolsapprecorder", view);
    },
    level: function (level) { tell("toolsapprecorderlevel", level); },
    problem: function (problem) { tell("toolsapprecorderproblem", problem); },
    answer: function (mine, outcome) {
      var resolve = answers[mine];
      delete answers[mine];
      if (resolve) { resolve(outcome); }
    }
  };
  ask({ do: "arrive" });
  tell("toolsapprecorderready");
})();
true;
`;

function calling(name: "show" | "level" | "problem" | "answer", ...values: unknown[]): string {
  const given = values.map((value) => JSON.stringify(value)).join(",");
  return `window.__toolsAppRecorderApp&&window.__toolsAppRecorderApp.${name}(${given});true;`;
}

export const showingView = (view: PageRecorderView): string => calling("show", view);

export const tellingLevel = (level: number): string =>
  calling("level", Number(Math.min(Math.max(level, 0), 1).toFixed(3)));

export const tellingProblem = (problem: StartProblem): string => calling("problem", problem);

export const answeringStart = (ask: number, outcome: string): string =>
  calling("answer", ask, outcome);

function isOneOf<Name extends string>(names: readonly Name[], value: unknown): value is Name {
  return names.some((name) => name === value);
}

export function readRecorderRequest(data: string): RecorderRequest | null {
  try {
    const message = JSON.parse(data) as Record<string, unknown> | null;
    if (message?.type !== "recorder") {
      return null;
    }
    const { do: wanted, ask, id, problems, again } = message;
    if (isOneOf(PLAIN, wanted)) {
      return { do: wanted };
    }
    if (wanted === "take") {
      return { do: wanted, problems: problems === true };
    }
    if (wanted === "start" && typeof ask === "number") {
      return { do: wanted, ask, again: again === true };
    }
    if (isOneOf(WITH_ID, wanted) && typeof id === "string") {
      return { do: wanted, id };
    }
    return null;
  } catch {
    return null;
  }
}

const forPage = ({
  id,
  meetingId,
  title,
  startedAt,
  recordedMs,
  closed,
  refused,
}: StoredRecording): PageRecording => ({
  id,
  meetingId,
  title: title ?? null,
  startedAt,
  recordedMs,
  closed,
  refused,
});

function currentRecording(
  { id, startedAt, recordedMs }: RecorderStatus,
  kept: StoredRecording | undefined,
): PageRecording {
  return {
    id,
    meetingId: kept?.meetingId ?? null,
    title: kept?.title ?? null,
    startedAt,
    recordedMs,
    closed: false,
    refused: kept?.refused ?? null,
  };
}

export function pageRecorderView({
  status,
  waiting,
  offline,
  delivered,
}: RecordingsView): PageRecorderView {
  const live = status !== null && status.state !== "stopped" ? status : null;
  return {
    state: live === null ? "idle" : live.state === "paused" ? "paused" : "recording",
    current: live && currentRecording(live, waiting.find(({ id }) => id === live.id)),
    runningSince: live?.runningSince ?? null,
    muted: live?.muted ?? false,
    offline,
    waiting: waiting.filter(({ id }) => id !== live?.id).map(forPage),
    delivered,
  };
}
