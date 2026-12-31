import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/theme";

export type SignOutStep = "idle" | "asking" | "leaving" | "done";

type SignOutProps = {
  step: SignOutStep;
  onStep: (step: SignOutStep) => void;
  onLeave: () => void;
};

export function SignOut({ step, onStep, onLeave }: SignOutProps) {
  if (step === "done") {
    return (
      <Text accessibilityLiveRegion="polite" style={styles.done}>
        Você saiu de todas as ferramentas
      </Text>
    );
  }
  if (step === "idle") {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => onStep("asking")}
        style={({ pressed }) => [styles.button, styles.open, pressed && styles.pressed]}
      >
        <Text maxFontSizeMultiplier={1.6} style={styles.openText}>
          Sair de todas as ferramentas
        </Text>
      </Pressable>
    );
  }
  const leaving = step === "leaving";
  return (
    <View accessibilityLiveRegion="polite" style={styles.card}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.6} style={styles.title}>
        Sair neste celular?
      </Text>
      <Text maxFontSizeMultiplier={1.6} style={styles.body}>
        Você vai precisar entrar de novo em cada ferramenta.
      </Text>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          disabled={leaving}
          onPress={() => onStep("idle")}
          style={({ pressed }) => [
            styles.button,
            styles.action,
            styles.cancel,
            pressed && styles.faded,
          ]}
        >
          <Text maxFontSizeMultiplier={1.6} style={styles.cancelText}>
            Cancelar
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: leaving }}
          disabled={leaving}
          onPress={onLeave}
          style={({ pressed }) => [
            styles.button,
            styles.action,
            styles.leave,
            (pressed || leaving) && styles.faded,
          ]}
        >
          <Text maxFontSizeMultiplier={1.6} style={styles.leaveText}>
            Sair
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 26,
  },
  open: {
    marginTop: 28,
    marginHorizontal: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 156, 138, 0.5)",
  },
  openText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.danger },
  pressed: { backgroundColor: "rgba(255, 156, 138, 0.14)" },
  faded: { opacity: 0.7 },
  card: {
    marginTop: 28,
    marginHorizontal: 12,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255, 156, 138, 0.5)",
    backgroundColor: colors.surface,
  },
  title: { fontFamily: fonts.semibold, fontSize: 17, color: colors.text },
  body: {
    marginTop: 4,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textMuted,
  },
  actions: { flexDirection: "row", gap: 10, marginTop: 16 },
  action: { flex: 1 },
  cancel: { backgroundColor: "rgba(255, 255, 255, 0.12)" },
  cancelText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  leave: { backgroundColor: colors.danger },
  leaveText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.onAccent },
  done: {
    marginTop: 28,
    minHeight: 52,
    textAlign: "center",
    textAlignVertical: "center",
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.text,
  },
});
