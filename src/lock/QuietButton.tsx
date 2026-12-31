import { Pressable, StyleSheet, Text } from "react-native";

import { colors, fonts } from "@/theme/theme";

export function QuietButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text maxFontSizeMultiplier={1.3} style={styles.text}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.1)" },
  text: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
});
