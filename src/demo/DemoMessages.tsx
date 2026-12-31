import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/theme";

import type { DemoMessage } from "./content";

export function DemoMessages({ messages }: { messages: readonly DemoMessage[] }) {
  return (
    <View style={styles.list}>
      {messages.map(({ from, text, mine }, index) => (
        <View key={`${from}-${index}`} accessible style={mine ? styles.mine : styles.theirs}>
          <Text maxFontSizeMultiplier={1.6} style={styles.from}>
            {from}
          </Text>
          <Text maxFontSizeMultiplier={1.6} style={styles.text}>
            {text}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 16 },
  theirs: { gap: 4, paddingRight: 24 },
  mine: {
    alignSelf: "flex-end",
    maxWidth: "86%",
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  from: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
  text: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.text },
});
