import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppMark } from "@/shell/AppMark";
import { colors, fonts } from "@/theme/theme";

type StepProps = {
  title: string;
  body: string;
  problem?: string | null;
  children?: ReactNode;
};

export function Step({ title, body, problem, children }: StepProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.text}>
        <AppMark size={64} color={colors.accent} />
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} style={styles.title}>
          {title}
        </Text>
        <Text maxFontSizeMultiplier={1.5} style={styles.body}>
          {body}
        </Text>
        {problem ? (
          <Text accessibilityLiveRegion="assertive" maxFontSizeMultiplier={1.5} style={styles.problem}>
            {problem}
          </Text>
        ) : null}
      </View>
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, paddingHorizontal: 24 },
  text: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  title: {
    marginTop: 8,
    fontFamily: fonts.extrabold,
    fontSize: 26,
    textAlign: "center",
    color: colors.text,
  },
  body: {
    maxWidth: 340,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
    color: colors.textMuted,
  },
  problem: {
    maxWidth: 340,
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
    color: colors.danger,
  },
  actions: { flexDirection: "row", gap: 10 },
});
