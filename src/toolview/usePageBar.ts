import { type RefObject, useEffect, useReducer, useState } from "react";

import { vibrateSelection, vibrateTap } from "@/feedback/haptics";

import type { BrowserHandle } from "./Browser";
import {
  barAfter,
  type BarRequest,
  choosingScript,
  coveredFoot,
  footScript,
  NO_BAR,
  type PageBar,
} from "./pageBar";
import { useKeyboardUp } from "./useKeyboardUp";

type UsedBar = {
  bar: PageBar | null;
  up: boolean;
  height: number;
  follow: (request: BarRequest) => void;
  choose: (id: string) => void;
  measure: (height: number) => void;
};

export function usePageBar(
  web: RefObject<BrowserHandle | null>,
  { open, foot }: { open: boolean; foot: number },
): UsedBar {
  const typing = useKeyboardUp();
  const [drawn, change] = useReducer(barAfter, NO_BAR);
  const [height, measure] = useState(0);
  const { page } = drawn;
  const bar = open ? drawn.bar : null;
  const up = bar !== null && drawn.up && !typing;
  const risen = up ? height : 0;
  const covered = typing ? 0 : coveredFoot(foot, risen);
  const taken = bar !== null;

  useEffect(() => {
    if (taken) {
      web.current?.injectJavaScript(footScript(covered));
    }
  }, [covered, page, taken, web]);

  const choose = (id: string) => {
    if (id === bar?.action?.id) {
      vibrateTap();
    } else {
      vibrateSelection();
    }
    change({ do: "choose", id });
    web.current?.injectJavaScript(choosingScript(id));
  };

  return { bar, up, height: risen, follow: change, choose, measure };
}
