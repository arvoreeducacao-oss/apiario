import { type ReactNode, useRef } from "react";
import { Pressable, StyleSheet, Text, View, type ViewInstance } from "react-native";
import Animated from "react-native-reanimated";

import { vibrateHold, vibrateTap } from "@/feedback/haptics";
import type { CellTone } from "@/tools/tools";
import { fonts } from "@/theme/theme";

import { CellGlow } from "./CellGlow";
import { CELL } from "./geometry";
import { HexagonShape } from "./HexagonShape";
import { LightTrace } from "./LightTrace";
import { type CellPlace, useCellMotion } from "./useCellMotion";

export type CellFrame = { x: number; y: number; width: number; height: number };

type HoneycombCellProps = CellPlace & {
  id: string;
  label: string;
  accessibilityLabel: string;
  icon: ReactNode;
  tone: CellTone;
  waiting: number;
  pulse: number;
  onPress: (frame: CellFrame) => void;
  onLongPress?: () => void;
};

export function HoneycombCell({
  id,
  label,
  accessibilityLabel,
  icon,
  tone,
  waiting,
  pulse,
  onPress,
  onLongPress,
  ...place
}: HoneycombCellProps) {
  const { order, unit } = place;
  const frame = useRef<ViewInstance>(null);
  const { style, pressIn, pressOut } = useCellMotion(place, pulse);

  const handlePress = () => {
    vibrateTap();
    frame.current?.measureInWindow((x, y, width, height) => {
      onPress({ x, y, width, height });
    });
  };

  const handleLongPress = () => {
    vibrateHold();
    onLongPress?.();
  };

  const width = CELL.width * unit;
  const height = CELL.height * unit;

  return (
    <Animated.View
      style={[
        styles.cell,
        { width, height, marginLeft: -width / 2, marginTop: -height / 2 },
        style,
      ]}
    >
      {waiting > 0 ? <CellGlow id={id} color={tone.glow} /> : null}
      <HexagonShape id={id} top={tone.top} bottom={tone.bottom} />
      {waiting > 0 ? <LightTrace color={tone.trace} phase={order * 0.21} /> : null}
      <Pressable
        ref={frame}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPressIn={pressIn}
        onPressOut={pressOut}
        onPress={handlePress}
        onLongPress={onLongPress ? handleLongPress : undefined}
        style={styles.content}
      >
        <View style={{ height: 34 * unit, justifyContent: "center" }}>{icon}</View>
        <Text
          maxFontSizeMultiplier={1.15}
          numberOfLines={1}
          style={[styles.label, { color: tone.ink, fontSize: 14 * unit }]}
        >
          {label}
        </Text>
        {waiting > 0 ? (
          <Text
            maxFontSizeMultiplier={1.15}
            numberOfLines={1}
            style={[styles.waiting, { color: tone.ink, fontSize: 12 * unit }]}
          >
            {`${waiting} esperando`}
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cell: { position: "absolute", left: "50%", top: "50%" },
  content: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3 },
  label: { fontFamily: fonts.semibold },
  waiting: { fontFamily: fonts.medium, opacity: 0.78 },
});
