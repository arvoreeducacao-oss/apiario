import { useEffect, useState, useSyncExternalStore } from "react";

import { currentView, prepareRecordings, type RecordingsView, subscribe } from "./recordings";
import { type Clock, elapsed } from "./time";

export function useRecordings(): RecordingsView {
  useEffect(() => {
    void prepareRecordings();
  }, []);
  return useSyncExternalStore(subscribe, currentView);
}

export function isRecording({ status }: RecordingsView): boolean {
  return status !== null && status.state !== "stopped";
}

export function useElapsed(clock: Clock): number {
  const [now, setNow] = useState(() => Date.now());
  const running = clock.runningSince !== null;
  useEffect(() => {
    if (!running) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [running]);
  return elapsed(clock, now);
}
