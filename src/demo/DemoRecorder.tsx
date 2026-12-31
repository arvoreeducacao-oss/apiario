import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { vibrateDone, vibrateHold } from "@/feedback/haptics";
import { RoundButton } from "@/panels/RoundButton";
import { PulsingCell } from "@/recorder/PulsingCell";
import { formatElapsed, sayElapsed } from "@/recorder/time";
import { useElapsed } from "@/recorder/useRecordings";
import { colors, fonts } from "@/theme/theme";

export function DemoRecorder({ onDone }: { onDone: () => void }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const time = useElapsed({ recordedMs: 0, runningSince: startedAt });
  const recording = startedAt !== null;

  return (
    <View style={styles.root}>
      <PulsingCell listening={recording} />
      {recording ? (
        <Text
          accessibilityLabel={`Gravando há ${sayElapsed(time)}`}
          maxFontSizeMultiplier={1.2}
          style={styles.time}
        >
          {formatElapsed(time)}
        </Text>
      ) : null}
      <Text maxFontSizeMultiplier={1.6} style={styles.text}>
        Na demonstração, o microfone fica desligado e nada é gravado.
      </Text>
      <View style={styles.actions}>
        <RoundButton
          label={recording ? "Parar" : "Gravar"}
          kind="main"
          onPress={() => {
            if (recording) {
              vibrateDone();
              onDone();
            } else {
              vibrateHold();
              setStartedAt(Date.now());
            }
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: "center", gap: 12, paddingTop: 24 },
  time: {
    fontFamily: fonts.extrabold,
    fontSize: 56,
    lineHeight: 68,
    fontVariant: ["tabular-nums"],
    color: colors.text,
  },
  text: {
    maxWidth: 320,
    textAlign: "center",
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 23,
    color: colors.textMuted,
  },
  actions: { flexDirection: "row", alignSelf: "stretch", marginTop: 12 },
});
