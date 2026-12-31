import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AccountProvider } from "@/account/AccountProvider";
import { SAMPLE_ARRIVAL_MS, SAMPLE_DATA_ENABLED, sampleArrival } from "@/data/sample";
import { useStoredState } from "@/data/useStoredState";
import type { Notice } from "@/home/HomeScreen";
import { NoticesProvider } from "@/notices/NoticesProvider";
import { useInbox } from "@/notices/useInbox";
import { forgetShared } from "@/share/shared";
import type { ToolId } from "@/tools/tools";

import { homeWidgets } from "../../modules/home-widgets";
import { Shell } from "./Shell";

type InsideProps = { covered: boolean; locked: boolean; behind: boolean };

export function Inside({ covered, locked, behind }: InsideProps) {
  const stored = useStoredState();
  const inbox = useInbox();
  const [notice, setNotice] = useState<Notice | null>(null);

  const handleArrived = useCallback((tool: ToolId) => {
    setNotice((current) => ({ id: (current?.id ?? 0) + 1, tool }));
  }, []);

  useEffect(() => {
    if (!SAMPLE_DATA_ENABLED) {
      return;
    }
    const timer = setTimeout(() => {
      const arrival = sampleArrival(Date.now());
      homeWidgets?.keepNotice(arrival);
      handleArrived(arrival.tool);
    }, SAMPLE_ARRIVAL_MS);
    return () => clearTimeout(timer);
  }, [handleArrived]);

  if (!stored.loaded) {
    return null;
  }

  return (
    <View
      accessibilityElementsHidden={behind}
      importantForAccessibility={behind ? "no-hide-descendants" : "auto"}
      pointerEvents={behind ? "none" : "auto"}
      style={[styles.root, locked && styles.locked]}
    >
      <AccountProvider>
        <NoticesProvider
          preferences={stored.preferences}
          onPreferences={stored.changePreferences}
          onArrived={handleArrived}
        >
          <Shell
            covered={covered}
            locked={locked}
            waiting={inbox.waiting}
            notice={notice}
            recentPages={stored.recentPages}
            preferences={stored.preferences}
            hiveAddress={stored.hiveAddress}
            enteredTools={stored.enteredTools}
            pageColors={stored.pageColors}
            menuTaught={stored.menuTaught}
            demo={stored.demo}
            onDemo={(demo) => {
              stored.changeDemo(demo);
              if (demo) {
                inbox.showSamples();
              } else {
                inbox.dropSamples();
              }
            }}
            onMenuLearned={stored.learnMenu}
            onEntered={stored.rememberEntry}
            onNoticeLanded={inbox.refresh}
            onToolOpened={inbox.see}
            onPage={stored.rememberVisit}
            onPageColor={stored.rememberColor}
            onPreferences={stored.changePreferences}
            onForgetPages={stored.forgetPages}
            onHiveLink={stored.changeHiveLink}
            onSignOut={() => {
              inbox.empty();
              forgetShared();
              return stored.signOut();
            }}
          />
        </NoticesProvider>
      </AccountProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill },
  locked: { opacity: 0 },
});
