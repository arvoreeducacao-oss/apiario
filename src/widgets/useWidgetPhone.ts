import { useEffect } from "react";
import { AppState } from "react-native";

import { demoWidgets } from "@/demo/widgets";

import { homeWidgets } from "../../modules/home-widgets";
import { readWidgets } from "./widgetPhone";

function onEachVisit(turn: () => void): () => void {
  turn();
  const visits = AppState.addEventListener("change", (state) => {
    if (state === "active") {
      turn();
    }
  });
  return () => visits.remove();
}

export function useWidgetPhone(signedIn: boolean, demo: boolean): void {
  useEffect(() => {
    if (!demo) {
      homeWidgets?.showSample(null);
      return;
    }
    return onEachVisit(() => homeWidgets?.showSample(JSON.stringify(demoWidgets(Date.now()))));
  }, [demo]);

  useEffect(() => {
    if (signedIn && !demo) {
      return onEachVisit(() => void readWidgets().catch(() => undefined));
    }
  }, [demo, signedIn]);
}
