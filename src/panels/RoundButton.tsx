import { Pressable, StyleSheet, Text } from "react-native";

import { colors, fonts } from "@/theme/theme";

type RoundButtonProps = {
  label: string;
  kind: "main" | "quiet";
  busy?: boolean;
  onPress: () => void;
};

export function RoundButton({ label, kind, busy = false, onPress }: RoundButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[kind], (pressed || busy) && styles.faded]}
    >
      <Text
        maxFontSizeMultiplier={1.4}
        style={[styles.text, kind === "main" && styles.mainText]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    minHeight: 56,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 28,
  },
  main: { backgroundColor: colors.accent },
  quiet: { backgroundColor: "rgba(255, 255, 255, 0.12)" },
  faded: { opacity: 0.7 },
  text: { fontFamily: fonts.semibold, fontSize: 17, color: colors.text },
  mainText: { color: colors.onAccent },
});
