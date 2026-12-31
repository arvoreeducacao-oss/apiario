import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { colors, fonts } from "@/theme/theme";

type DemoComposerProps = {
  busy: boolean;
  placeholder: string;
  onSend: (text: string) => void;
};

export function DemoComposer({ busy, placeholder, onSend }: DemoComposerProps) {
  const [text, setText] = useState("");
  const ready = text.trim().length > 0 && !busy;

  const send = () => {
    if (ready) {
      onSend(text.trim());
      setText("");
    }
  };

  return (
    <View style={styles.root}>
      <TextInput
        accessibilityLabel={placeholder}
        maxFontSizeMultiplier={1.5}
        multiline
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        value={text}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !ready }}
        disabled={!ready}
        onPress={send}
        style={({ pressed }) => [styles.send, (pressed || !ready) && styles.faded]}
      >
        <Text maxFontSizeMultiplier={1.4} style={styles.sendText}>
          Enviar
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 128,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.text,
  },
  send: {
    minHeight: 48,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: colors.accent,
  },
  faded: { opacity: 0.5 },
  sendText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.onAccent },
});
