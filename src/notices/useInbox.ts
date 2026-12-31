import { useCallback, useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";

import { isSampleNotice, SAMPLE_DATA_ENABLED, sampleNotices } from "@/data/sample";
import type { WaitingByTool } from "@/honeycomb/Honeycomb";
import type { ToolId } from "@/tools/tools";

import { hiveReplies } from "../../modules/hive-replies";
import { homeWidgets } from "../../modules/home-widgets";
import { countWaiting, readWaiting, seenBy, type WaitingNotice } from "./inbox";
import { dismissShown } from "./shown";

function keepSamples(): void {
  sampleNotices(Date.now()).forEach((notice) => homeWidgets?.keepNotice(notice));
}

if (SAMPLE_DATA_ENABLED) {
  keepSamples();
}

function readInbox(): WaitingNotice[] {
  return readWaiting(homeWidgets?.notices() ?? []);
}

function drop(notices: readonly { id: string }[]): void {
  const ids = notices.map(({ id }) => id);
  homeWidgets?.removeNotices(ids);
  hiveReplies?.dismiss?.(ids);
}

export function emptyInbox(): void {
  drop(homeWidgets?.notices() ?? []);
  dismissShown(() => true);
}

type Inbox = {
  waiting: WaitingByTool | null;
  refresh: () => void;
  see: (tool: ToolId, url: string | null) => void;
  empty: () => void;
  showSamples: () => void;
  dropSamples: () => void;
};

export function useInbox(): Inbox {
  const [notices, setNotices] = useState(readInbox);

  const refresh = useCallback(() => setNotices(readInbox()), []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refresh();
      }
    });
    return () => subscription.remove();
  }, [refresh]);

  const see = useCallback(
    (tool: ToolId, url: string | null) => {
      drop(seenBy(readInbox(), tool, url));
      dismissShown((target) => target.tool === tool && (url === null || target.url === url));
      refresh();
    },
    [refresh],
  );

  const empty = useCallback(() => {
    emptyInbox();
    refresh();
  }, [refresh]);

  const showSamples = useCallback(() => {
    keepSamples();
    refresh();
  }, [refresh]);

  const dropSamples = useCallback(() => {
    drop(readInbox().filter(isSampleNotice));
    refresh();
  }, [refresh]);

  const waiting = useMemo(() => countWaiting(notices), [notices]);

  return useMemo(
    () => ({ waiting, refresh, see, empty, showSamples, dropSamples }),
    [dropSamples, empty, refresh, see, showSamples, waiting],
  );
}
