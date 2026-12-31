import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from "react-native";

import { MicIcon } from "@/panels/icons";
import { colors, fonts } from "@/theme/theme";

import type { RecordingsView } from "./recordings";
import { formatElapsed, sayElapsed } from "./time";
import { isRecording, useElapsed } from "./useRecordings";

const RESTING = { recordedMs: 0, runningSince: null };

type RecordChipProps = {
  recordings: RecordingsView;
  floating?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
};

export function RecordChip({ recordings, floating = false, style, onPress }: RecordChipProps) {
  const { status } = recordings;
  const active = isRecording(recordings);
  const time = useElapsed(active && status ? status : RESTING);
  const paused = status?.state === "paused";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        active
          ? `${paused ? "Gravação pausada" : "Gravando"} há ${sayElapsed(time)}`
          : "Gravar reunião"
      }
      onPress={onPress}
      style={({ pressed }) => [styles.touch, style, pressed && styles.pressed]}
    >
      {active ? (
        <View style={[styles.pill, floating && styles.floating]}>
          <View style={[styles.dot, paused && styles.resting]} />
          <Text allowFontScaling={false} style={styles.time}>
            {formatElapsed(time)}
          </Text>
        </View>
      ) : (
        <MicIcon size={24} color={colors.text} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  touch: {
    minWidth: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
  pressed: { opacity: 0.7 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  floating: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 249, 244, 0.24)",
    backgroundColor: colors.background,
  },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: "#FF5A47" },
  resting: { backgroundColor: colors.textFaint },
  time: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    color: colors.text,
  },
});
