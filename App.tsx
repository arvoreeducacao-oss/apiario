import { useCallback, useState } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { CallScreen } from "@/calls/CallScreen";
import { ChangePin } from "@/lock/ChangePin";
import { LockScreen } from "@/lock/LockScreen";
import { useLock } from "@/lock/useLock";
import { openedByNotice } from "@/notices/taps";
import { Opening } from "@/opening/Opening";
import { openedByShare } from "@/share/shared";
import { Inside } from "@/shell/Inside";
import { colors } from "@/theme/theme";
import { openedByWidget } from "@/widgets/asked";

type Stage = "opening" | "revealing" | "open";

export default function App() {
  const lock = useLock();
  const [stage, setStage] = useState<Stage>(() =>
    openedByNotice() || openedByWidget() || openedByShare() ? "open" : "opening",
  );

  const reveal = useCallback(() => setStage("revealing"), []);
  const finishOpening = useCallback(() => setStage("open"), []);

  const covered = stage === "opening";
  const open = lock.status === "open";

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        {lock.entered ? <Inside covered={covered} locked={!open} behind={!open || lock.changing} /> : null}
        {lock.changing ? <ChangePin /> : null}
        {open || lock.status === "loading" ? null : <LockScreen lock={lock} covered={covered} />}
        {stage === "open" ? null : <Opening onReveal={reveal} onDone={finishOpening} />}
        <CallScreen />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});
