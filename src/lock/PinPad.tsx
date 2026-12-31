import { type ReactNode, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { vibrateTap } from "@/feedback/haptics";
import { CELL, CELL_CORNER, hexagonPath } from "@/honeycomb/geometry";
import { DeleteIcon } from "@/panels/icons";
import { colors, fonts } from "@/theme/theme";

const ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
] as const;
const KEY = { width: 80, height: (80 * CELL.height) / CELL.width };
const OUTLINE = hexagonPath(CELL, CELL_CORNER, 0.75);

type KeyProps = {
  label: string;
  unit: number;
  plain?: boolean;
  disabled: boolean;
  onPress: () => void;
  children: ReactNode;
};

function Key({ label, unit, plain = false, disabled, onPress, children }: KeyProps) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={() => {
        setPressed(true);
        vibrateTap();
      }}
      onPressOut={() => setPressed(false)}
      onPress={onPress}
      style={[
        styles.key,
        { width: KEY.width * unit, height: KEY.height * unit },
        disabled && styles.disabled,
      ]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${CELL.width} ${CELL.height}`}
        style={StyleSheet.absoluteFill}
      >
        <Path
          d={OUTLINE}
          fill={pressed ? "rgba(240, 138, 67, 0.42)" : plain ? "transparent" : colors.surface}
          stroke={pressed ? colors.accentTop : plain ? "transparent" : colors.hairline}
          strokeWidth={1.5}
        />
      </Svg>
      {children}
    </Pressable>
  );
}

type PinPadProps = {
  unit: number;
  disabled: boolean;
  canDelete: boolean;
  onDigit: (digit: string) => void;
  onDelete: () => void;
};

export function PinPad({ unit, disabled, canDelete, onDigit, onDelete }: PinPadProps) {
  const digit = (value: string) => (
    <Key
      key={value}
      label={value}
      unit={unit}
      disabled={disabled}
      onPress={() => onDigit(value)}
    >
      <Text allowFontScaling={false} style={[styles.digit, { fontSize: 30 * unit }]}>
        {value}
      </Text>
    </Key>
  );
  const gap = 10 * unit;
  return (
    <View style={{ gap: gap / 2 }}>
      {ROWS.map((row) => (
        <View key={row[0]} style={[styles.row, { gap: gap * 1.6 }]}>
          {row.map(digit)}
        </View>
      ))}
      <View style={[styles.row, { gap: gap * 1.6 }]}>
        <View style={{ width: KEY.width * unit }} />
        {digit("0")}
        {canDelete ? (
          <Key label="Apagar o último número" plain unit={unit} disabled={disabled} onPress={onDelete}>
            <DeleteIcon size={30 * unit} color={colors.text} />
          </Key>
        ) : (
          <View style={{ width: KEY.width * unit }} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "center" },
  key: { alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.4 },
  digit: { fontFamily: fonts.semibold, color: colors.text },
});
