import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AppState, Linking } from "react-native";

import { useAccount } from "@/account/AccountProvider";
import { askDiscard, startAsPerson, type StartProblem } from "@/recorder/questions";
import {
  currentView,
  pauseRecording,
  type RecordedMeeting,
  recordingLevel,
  resumeRecording,
  retryRecording,
  stopRecording,
  subscribe,
} from "@/recorder/recordings";

import type { BrowserHandle } from "./Browser";
import {
  answeringStart,
  pageRecorderView,
  type RecorderRequest,
  showingView,
  tellingLevel,
  tellingProblem,
} from "./pageRecorder";

export type FailedStart = { problem: StartProblem; meeting?: RecordedMeeting | undefined };

const LEVEL_MS = 100;

const isListening = () => currentView().status?.state === "recording";

export function usePageRecorder(
  web: RefObject<BrowserHandle | null>,
  {
    open,
    shown,
    failed,
    onTold,
  }: { open: boolean; shown: boolean; failed: FailedStart | null; onTold: () => void },
  onTaken: ((taken: boolean) => void) | undefined,
): (request: RecorderRequest) => void {
  const { signIn } = useAccount();
  const takes = useRef(0);
  const [take, setTake] = useState(0);
  const [drawsProblems, setDrawsProblems] = useState(false);
  const meeting = useRef<RecordedMeeting>(undefined);
  const taken = open && take > 0;
  const listening = useSyncExternalStore(subscribe, isListening);

  useEffect(() => {
    if (!taken) {
      return;
    }
    let last = "";
    const show = () => {
      const script = showingView(pageRecorderView(currentView()));
      if (script !== last) {
        last = script;
        web.current?.injectJavaScript(script);
      }
    };
    show();
    onTaken?.(true);
    const unsubscribe = subscribe(show);
    return () => {
      unsubscribe();
      onTaken?.(false);
    };
  }, [onTaken, take, taken, web]);

  useEffect(() => {
    if (!taken || !drawsProblems || !failed) {
      return;
    }
    meeting.current = failed.meeting;
    web.current?.injectJavaScript(tellingProblem(failed.problem));
    onTold();
  }, [drawsProblems, failed, onTold, taken, web]);

  useEffect(() => {
    if (!taken || !shown || !listening) {
      return;
    }
    const timer = setInterval(() => {
      if (AppState.currentState === "active") {
        web.current?.injectJavaScript(tellingLevel(recordingLevel()));
      }
    }, LEVEL_MS);
    return () => clearInterval(timer);
  }, [listening, shown, taken, web]);

  const start = async (ask: number, again: boolean) => {
    const outcome = await startAsPerson(signIn, again ? meeting.current : undefined).catch(
      () => "failed",
    );
    web.current?.injectJavaScript(answeringStart(ask, outcome));
  };

  return (request: RecorderRequest) => {
    switch (request.do) {
      case "arrive":
        setTake(0);
        return;
      case "take":
        takes.current += 1;
        setTake(takes.current);
        setDrawsProblems(request.problems);
        return;
      case "start":
        void start(request.ask, request.again);
        return;
      case "pause":
        void pauseRecording().catch(() => undefined);
        return;
      case "resume":
        void resumeRecording().catch(() => undefined);
        return;
      case "stop":
        void stopRecording().catch(() => undefined);
        return;
      case "settings":
        void Linking.openSettings().catch(() => undefined);
        return;
      case "retry":
        void retryRecording(request.id).catch(() => undefined);
        return;
      case "discard":
        askDiscard(request.id);
    }
  };
}
