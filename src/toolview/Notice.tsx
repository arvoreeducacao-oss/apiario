import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/theme";

type NoticeProps = {
  icon: ReactNode;
  title: string;
  body: string;
  action: string;
  busy?: boolean;
  onAction: () => void;
  other?: { label: string; onPress: () => void };
  children?: ReactNode;
};

export function Notice({
  icon,
  title,
  body,
  action,
  busy = false,
  onAction,
  other,
  children,
}: NoticeProps) {
  return (
    <View style={styles.root}>
      {icon}
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} style={styles.title}>
        {title}
      </Text>
      <Text maxFontSizeMultiplier={1.5} style={styles.body}>
        {body}
      </Text>
      {children}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ busy }}
        disabled={busy}
        onPress={onAction}
        style={({ pressed }) => [styles.button, (pressed || busy) && styles.pressed]}
      >
        <Text maxFontSizeMultiplier={1.5} style={styles.action}>
          {action}
        </Text>
      </Pressable>
      {other ? (
        <Pressable
          accessibilityRole="button"
          onPress={other.onPress}
          style={({ pressed }) => [styles.other, pressed && styles.pressed]}
        >
          <Text maxFontSizeMultiplier={1.5} style={styles.otherText}>
            {other.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 12,
    backgroundColor: colors.bar,
  },
  title: {
    marginTop: 8,
    fontFamily: fonts.extrabold,
    fontSize: 22,
    textAlign: "center",
    color: colors.text,
  },
  body: {
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
    color: colors.textMuted,
  },
  button: {
    minHeight: 48,
    marginTop: 12,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: colors.accent,
  },
  other: {
    minHeight: 48,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  otherText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  pressed: { opacity: 0.8 },
  action: { fontFamily: fonts.semibold, fontSize: 16, color: colors.onAccent },
});
