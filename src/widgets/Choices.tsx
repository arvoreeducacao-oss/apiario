import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { vibrateSelection } from "@/feedback/haptics";
import { colors, fonts } from "@/theme/theme";

type ChoicesProps<Value extends string> = {
  label: string;
  options: readonly { value: Value; label: string; sample?: ReactNode }[];
  value: Value;
  onChange: (value: Value) => void;
};

export function Choices<Value extends string>({
  label,
  options,
  value,
  onChange,
}: ChoicesProps<Value>) {
  return (
    <ScrollView
      horizontal
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {options.map((option) => {
        const chosen = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: chosen }}
            onPress={() => {
              vibrateSelection();
              onChange(option.value);
            }}
            style={({ pressed }) => [
              styles.option,
              option.sample ? styles.tall : styles.short,
              chosen && styles.chosen,
              pressed && styles.pressed,
            ]}
          >
            {option.sample ? <View style={styles.sample}>{option.sample}</View> : null}
            <Text maxFontSizeMultiplier={1.3} style={[styles.text, chosen && styles.chosenText]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: 16 },
  option: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  short: { minHeight: 44, paddingHorizontal: 18, borderRadius: 24 },
  tall: { minWidth: 88, gap: 6, paddingTop: 8, paddingBottom: 10, paddingHorizontal: 8, borderRadius: 20 },
  chosen: { borderColor: colors.accent, backgroundColor: "rgba(240, 138, 67, 0.16)" },
  pressed: { opacity: 0.7 },
  sample: { width: 72, height: 48, overflow: "hidden", borderRadius: 13 },
  text: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textMuted },
  chosenText: { color: colors.text },
});
