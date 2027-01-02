import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking } from "react-native";

import { zumzumToken } from "@/account/zumzum";
import { allowDictation, dictation } from "@/dictation/access";

import type { BrowserHandle } from "./Browser";
import { type DictationRequest, dictationView, showingDictation } from "./pageDictation";

const LOOK_EVERY = 1000;

async function bringKey(): Promise<boolean> {
  try {
    allowDictation(await zumzumToken());
    return true;
  } catch {
    return false;
  }
}

export function usePageDictation(
  web: RefObject<BrowserHandle | null>,
  { open, shown }: { open: boolean; shown: boolean },
): (request: DictationRequest) => void {
  const [asked, setAsked] = useState(false);
  const connected = useRef<boolean | null>(null);
  const last = useRef("");
  const watching = asked && open && shown;

  const show = useCallback(() => {
    if (!dictation) {
      return;
    }
    const script = showingDictation(dictationView(dictation.state(), connected.current));
    if (script !== last.current) {
      last.current = script;
      web.current?.injectJavaScript(script);
    }
  }, [web]);

  useEffect(() => {
    if (!watching) {
      return;
    }
    const timer = setInterval(() => {
      if (AppState.currentState === "active") {
        show();
      }
    }, LOOK_EVERY);
    return () => clearInterval(timer);
  }, [show, watching]);

  const begin = () => {
    last.current = "";
    connected.current = null;
    setAsked(true);
    show();
    void bringKey().then((brought) => {
      connected.current = brought;
      show();
    });
    void dictation
      ?.allowMicrophone()
      .then(show)
      .catch(() => undefined);
  };

  return ({ do: wanted }: DictationRequest) => {
    switch (wanted) {
      case "open":
        begin();
        return;
      case "close":
        setAsked(false);
        return;
      case "settings":
        void Linking.openSettings().catch(() => undefined);
    }
  };
}
