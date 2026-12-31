import { type RefObject, useEffect, useState } from "react";
import { AppState, Linking } from "react-native";

import { currentToolCall, subscribeToToolCall } from "@/calls/toolCalls";
import type { ToolId } from "@/tools/tools";

import { askForMicrophone, toolCalls } from "../../modules/hive-replies/tool-calls";
import type { BrowserHandle } from "./Browser";
import {
  answeringPlace,
  type CallRequest,
  callForPage,
  type PlacedCall,
  showingCall,
} from "./pageCall";

export function usePageCall(
  web: RefObject<BrowserHandle | null>,
  tool: ToolId,
  open: boolean,
): (request: CallRequest) => void {
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (!open || page === 0) {
      return;
    }
    let last = showingCall(null);
    const show = () => {
      const script = showingCall(callForPage(currentToolCall(), tool));
      if (script !== last) {
        last = script;
        web.current?.injectJavaScript(script);
      }
    };
    show();
    const unsubscribe = subscribeToToolCall(show);
    const state = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        web.current?.injectJavaScript(showingCall(callForPage(currentToolCall(), tool)));
      }
    });
    return () => {
      unsubscribe();
      state.remove();
    };
  }, [open, page, tool, web]);

  const place = async (ask: number, call: PlacedCall | null) => {
    const outcome = call
      ? await askForMicrophone()
          .then(() => toolCalls?.place(tool, call.id, call.title, call.subtitle, call.line))
          .catch(() => "failed")
      : "failed";
    web.current?.injectJavaScript(answeringPlace(ask, outcome ?? "failed"));
  };

  return (request: CallRequest) => {
    switch (request.do) {
      case "arrive":
        setPage((before) => before + 1);
        return;
      case "place":
        void place(request.ask, request.call);
        return;
      case "hangUp":
        void toolCalls?.hangUp().catch(() => undefined);
        return;
      case "mute":
        void toolCalls?.mute(request.on).catch(() => undefined);
        return;
      case "speaker":
        void toolCalls?.speaker(request.on).catch(() => undefined);
        return;
      case "press":
        void toolCalls?.press(request.digits).catch(() => undefined);
        return;
      case "send":
        void toolCalls?.send(request.message).catch(() => undefined);
        return;
      case "settings":
        void Linking.openSettings().catch(() => undefined);
    }
  };
}
