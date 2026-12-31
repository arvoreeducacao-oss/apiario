import { useEffect } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import Animated, {
  FadeOut,
  ZoomIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { EmptyShape } from "@/honeycomb/EmptyShape";
import { CELL, type Point } from "@/honeycomb/geometry";
import { HexagonShape } from "@/honeycomb/HexagonShape";
import { PlusIcon } from "@/honeycomb/PlusIcon";
import { colors, fonts } from "@/theme/theme";
import { ToolLogo } from "@/tools/ToolLogo";
import { TOOLS, type ToolId } from "@/tools/tools";

const MOVE_SPRING = { damping: 17, stiffness: 170, mass: 0.9 };
const LIFTED = 1.1;

type PlaceProps = {
  number: number;
  total: number;
  offset: Point;
  unit: number;
  picked: boolean;
  onPress: () => void;
};

function sizeOf(unit: number) {
  const width = CELL.width * unit;
  const height = CELL.height * unit;
  return { width, height, marginLeft: -width / 2, marginTop: -height / 2 };
}

export function EmptyPlace({
  number,
  total,
  offset,
  unit,
  picked,
  onPress,
}: PlaceProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Lugar ${number} de ${total}, vazio`}
      accessibilityState={{ selected: picked }}
      onPress={onPress}
      style={[
        styles.cell,
        styles.content,
        sizeOf(unit),
        { transform: [{ translateX: offset.x * unit }, { translateY: offset.y * unit }] },
      ]}
    >
      <EmptyShape marked={picked} />
      <PlusIcon size={24 * unit} color={picked ? colors.accent : colors.textMuted} />
    </Pressable>
  );
}

export function ToolPlace({
  tool,
  number,
  total,
  offset,
  unit,
  picked,
  onPress,
}: PlaceProps & { tool: ToolId }) {
  const reducedMotion = useReducedMotion();
  const { name, tone } = TOOLS[tool];
  const x = useSharedValue(offset.x * unit);
  const y = useSharedValue(offset.y * unit);
  const scale = useSharedValue(1);

  useEffect(() => {
    const goTo = (value: number) => (reducedMotion ? value : withSpring(value, MOVE_SPRING));
    x.set(goTo(offset.x * unit));
    y.set(goTo(offset.y * unit));
  }, [offset, reducedMotion, unit, x, y]);

  useEffect(() => {
    const size = picked ? LIFTED : 1;
    scale.set(reducedMotion ? size : withSpring(size, MOVE_SPRING));
  }, [picked, reducedMotion, scale]);

  const style = useAnimatedStyle(() => ({
    zIndex: scale.get() > 1.01 ? 2 : 1,
    transform: [
      { translateX: x.get() },
      { translateY: y.get() },
      { scale: scale.get() },
    ],
  }));

  return (
    <Animated.View style={[styles.cell, sizeOf(unit), style]}>
      <Animated.View
        entering={reducedMotion ? undefined : ZoomIn.springify().damping(15).stiffness(180)}
        exiting={reducedMotion ? undefined : FadeOut.duration(140)}
        style={styles.fill}
      >
        <HexagonShape
          id={`place-${tool}`}
          top={tone.top}
          bottom={tone.bottom}
          border={picked ? colors.accent : undefined}
          borderWidth={picked ? 3 : 1}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name}, lugar ${number} de ${total}`}
          accessibilityState={{ selected: picked }}
          onPress={onPress}
          style={[styles.fill, styles.content]}
        >
          <ToolLogo tool={tool} size={32 * unit} />
          <Text
            maxFontSizeMultiplier={1.15}
            numberOfLines={1}
            style={[styles.label, { color: tone.ink, fontSize: 14 * unit }]}
          >
            {name}
          </Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cell: { position: "absolute", left: "50%", top: "50%" },
  fill: { flex: 1 },
  content: { alignItems: "center", justifyContent: "center", gap: 3 },
  label: { fontFamily: fonts.semibold },
});
