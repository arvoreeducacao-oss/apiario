import { useCallback, useEffect, useRef } from "react";
import { usePanGesture } from "react-native-gesture-handler";
import { type SharedValue, useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import type { Point, Size } from "@/honeycomb/geometry";

import { type Edges, cellAt, menuCenterAt, startsOnBar } from "./geometry";

export const HOLD_MS = 350;
const STALL_MS = 50;
const LATE_RELEASE_MS = 100;
const SLIDE_START = 14;

type HoldOptions = {
  enabled: boolean;
  screen: Size;
  edges: Edges;
  offsets: readonly Point[];
  barHeight: SharedValue<number>;
  hover: SharedValue<number>;
  onHold: (finger: Point) => void;
  onRelease: (index: number, slid: boolean) => void;
};

export function useHold({
  enabled,
  screen,
  edges,
  offsets,
  barHeight,
  hover,
  onHold,
  onRelease,
}: HoldOptions) {
  const start = useSharedValue<Point>({ x: 0, y: 0 });
  const center = useSharedValue<Point>({ x: 0, y: 0 });
  const slid = useSharedValue(false);
  const pageTookIt = useSharedValue(false);
  const lifted = useSharedValue(false);
  const opened = useSharedValue(false);
  const touchedAt = useSharedValue(0);
  const opening = useSharedValue<ReturnType<typeof setTimeout> | null>(null);
  const listening = useSharedValue(enabled);
  const listenAgain = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    listening.set(enabled);
    return () => clearTimeout(listenAgain.current);
  }, [enabled, listening]);

  const leaveToPage = useCallback(() => {
    clearTimeout(listenAgain.current);
    pageTookIt.set(true);
    listening.set(false);
    listenAgain.current = setTimeout(() => listening.set(enabled), HOLD_MS);
  }, [enabled, listening, pageTookIt]);

  const gesture = usePanGesture({
    enabled: listening,
    maxPointers: 1,
    activateAfterLongPress: HOLD_MS,
    onBegin: (event) => {
      "worklet";
      const finger = { x: event.absoluteX, y: event.absoluteY };
      pageTookIt.set(startsOnBar(finger, screen, barHeight.get()));
      lifted.set(false);
      touchedAt.set(performance.now());
    },
    onTouchesUp: () => {
      "worklet";
      lifted.set(true);
    },
    onActivate: (event) => {
      "worklet";
      opened.set(!pageTookIt.get() && !lifted.get());
      if (!opened.get()) {
        return;
      }
      const finger = { x: event.absoluteX, y: event.absoluteY };
      start.set(finger);
      center.set(menuCenterAt(finger, screen, edges));
      slid.set(false);
      hover.set(-1);
      if (performance.now() - touchedAt.get() < HOLD_MS + STALL_MS) {
        scheduleOnRN(onHold, finger);
        return;
      }
      opening.set(
        setTimeout(() => {
          opening.set(null);
          opened.set(!lifted.get());
          if (opened.get()) {
            scheduleOnRN(onHold, finger);
          }
        }, LATE_RELEASE_MS),
      );
    },
    onUpdate: (event) => {
      "worklet";
      if (!opened.get()) {
        return;
      }
      const finger = { x: event.absoluteX, y: event.absoluteY };
      const from = start.get();
      if (!slid.get() && Math.hypot(finger.x - from.x, finger.y - from.y) > SLIDE_START) {
        slid.set(true);
      }
      if (slid.get()) {
        hover.set(cellAt(finger, center.get(), offsets));
      }
    },
    onDeactivate: () => {
      "worklet";
      if (!opened.get()) {
        return;
      }
      const index = slid.get() ? hover.get() : -1;
      hover.set(-1);
      const pending = opening.get();
      if (pending !== null) {
        clearTimeout(pending);
        opening.set(null);
        return;
      }
      scheduleOnRN(onRelease, index, slid.get());
    },
  });

  return { gesture, leaveToPage };
}
