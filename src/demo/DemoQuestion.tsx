import { Pressable, StyleSheet, Text, View } from "react-native";

import { vibrateDone } from "@/feedback/haptics";
import { CheckIcon } from "@/panels/icons";
import { colors, fonts } from "@/theme/theme";

import type { DemoAnswer } from "./content";

type DemoQuestionProps = {
  text: string;
  answers: readonly DemoAnswer[];
  chosen: DemoAnswer | undefined;
  onAnswer: (answer: DemoAnswer) => void;
};

export function DemoQuestion({ text, answers, chosen, onAnswer }: DemoQuestionProps) {
  if (chosen) {
    return (
      <View accessible accessibilityLiveRegion="polite" style={[styles.card, styles.result]}>
        <CheckIcon size={20} color={colors.accentTop} />
        <Text maxFontSizeMultiplier={1.6} style={[styles.text, styles.resultText]}>
          {chosen.result}
        </Text>
      </View>
    );
  }
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.6} style={styles.text}>
        {text}
      </Text>
      {answers.map((answer, index) => (
        <Pressable
          key={answer.label}
          accessibilityRole="button"
          onPress={() => {
            vibrateDone();
            onAnswer(answer);
          }}
          style={({ pressed }) => [
            styles.answer,
            index === 0 ? styles.first : styles.other,
            pressed && styles.pressed,
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.5}
            style={[styles.answerText, index === 0 && styles.firstText]}
          >
            {answer.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  text: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 24, color: colors.text },
  answer: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
  first: { backgroundColor: colors.accent },
  other: { backgroundColor: "rgba(255, 255, 255, 0.12)" },
  pressed: { opacity: 0.8 },
  answerText: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    textAlign: "center",
    color: colors.text,
  },
  firstText: { color: colors.onAccent },
  result: { flexDirection: "row", alignItems: "center" },
  resultText: { flex: 1 },
});
