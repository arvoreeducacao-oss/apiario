import { useEffect } from "react";

import { type HomePlaces, toolsInside } from "@/home/places";
import { useNotices } from "@/notices/NoticesProvider";
import type { RecordingsView } from "@/recorder/recordings";
import { isRecording } from "@/recorder/useRecordings";

import { homeWidgets } from "../../modules/home-widgets";

export function useWidgetState(places: HomePlaces, recordings: RecordingsView): void {
  const { on } = useNotices();
  const status = isRecording(recordings) ? recordings.status : null;
  const recordedMs = status?.recordedMs ?? 0;
  const runningSince = status?.runningSince ?? null;
  const active = status !== null;

  useEffect(() => {
    homeWidgets?.showApp({ home: toolsInside(places), noticesOn: on });
  }, [on, places]);

  useEffect(() => {
    homeWidgets?.showRecording(active ? { recordedMs, runningSince } : null);
  }, [active, recordedMs, runningSince]);
}
