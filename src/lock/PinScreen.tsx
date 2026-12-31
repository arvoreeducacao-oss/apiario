import { type ReactNode, useRef, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { vibrateWrong } from "@/feedback/haptics";
import { AppMark } from "@/shell/AppMark";
import { colors, fonts } from "@/theme/theme";

import { PIN_LENGTH } from "./pin";
import { PinDots } from "./PinDots";
import { PinPad } from "./PinPad";

const DESIGN_WIDTH = 340;
const DESIGN_HEIGHT = 760;

type PinScreenProps = {
  title: string;
  body?: string | undefined;
  problem?: string | null | undefined;
  disabled?: boolean;
  onPin: (pin: string) => Promise<boolean> | boolean;
  children?: ReactNode;
};

export function PinScreen({ title, body, problem, disabled = false, onPin, children }: PinScreenProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const typed = useRef("");
  const [count, setCount] = useState(0);
  const [checking, setChecking] = useState(false);
  const [wrong, setWrong] = useState(0);

  const unit = Math.min(
    width / DESIGN_WIDTH,
    (height - insets.top - insets.bottom) / DESIGN_HEIGHT,
    1.05,
  );

  const write = (pin: string) => {
    typed.current = pin;
    setCount(pin.length);
  };

  const finish = async (pin: string) => {
    setChecking(true);
    const accepted = await Promise.resolve(onPin(pin)).catch(() => false);
    setChecking(false);
    write("");
    if (!accepted) {
      vibrateWrong();
      setWrong((times) => times + 1);
    }
  };

  const type = (digit: string) => {
    if (typed.current.length >= PIN_LENGTH) {
      return;
    }
    write(`${typed.current}${digit}`);
    if (typed.current.length === PIN_LENGTH) {
      void finish(typed.current);
    }
  };

  const erase = () => {
    if (typed.current.length < PIN_LENGTH) {
      write(typed.current.slice(0, -1));
    }
  };

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top + 24 * unit, paddingBottom: insets.bottom + 12 * unit },
      ]}
    >
      <View style={[styles.top, { gap: 10 * unit }]}>
        <AppMark size={52 * unit} color={colors.accent} />
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={[styles.title, { fontSize: 28 * unit }]}
        >
          {title}
        </Text>
        {body ? (
          <Text maxFontSizeMultiplier={1.3} style={[styles.body, { fontSize: 16 * unit }]}>
            {body}
          </Text>
        ) : null}
      </View>
      <View style={[styles.middle, { gap: 14 * unit }]}>
        <PinDots typed={count} wrong={wrong} />
        <Text
          accessibilityLiveRegion="assertive"
          maxFontSizeMultiplier={1.3}
          style={[styles.problem, { minHeight: 42 * unit, fontSize: 15 * unit }]}
        >
          {checking ? "" : (problem ?? "")}
        </Text>
      </View>
      <PinPad
        unit={unit}
        disabled={disabled}
        canDelete={count > 0 && !checking}
        onDigit={type}
        onDelete={erase}
      />
      <View style={styles.bottom}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, alignItems: "center", paddingHorizontal: 24 },
  top: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: fonts.extrabold, textAlign: "center", color: colors.text },
  body: {
    maxWidth: 320,
    minHeight: 46,
    fontFamily: fonts.medium,
    lineHeight: 23,
    textAlign: "center",
    color: colors.textMuted,
  },
  middle: { alignItems: "center", paddingTop: 8 },
  problem: {
    maxWidth: 320,
    fontFamily: fonts.semibold,
    textAlign: "center",
    color: colors.danger,
  },
  bottom: { minHeight: 56, marginTop: 8, justifyContent: "center" },
});
