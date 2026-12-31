import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { hexagonPath } from "@/honeycomb/geometry";
import { colors } from "@/theme/theme";

import { PIN_LENGTH } from "./pin";

const DOT = { width: 24, height: 27 };
const OUTLINE = hexagonPath(DOT, 4, 1);

type PinDotsProps = { typed: number; wrong: number };

export function PinDots({ typed, wrong }: PinDotsProps) {
  const reducedMotion = useReducedMotion();
  const shift = useSharedValue(0);

  useEffect(() => {
    if (wrong > 0 && !reducedMotion) {
      shift.set(
        withSequence(
          withTiming(-9, { duration: 55 }),
          withTiming(9, { duration: 80 }),
          withTiming(-5, { duration: 70 }),
          withTiming(0, { duration: 70 }),
        ),
      );
    }
  }, [reducedMotion, shift, wrong]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: shift.get() }] }));

  return (
    <Animated.View
      accessible
      accessibilityLabel={`${typed} de ${PIN_LENGTH} números digitados`}
      accessibilityLiveRegion="polite"
      style={[styles.row, style]}
    >
      {Array.from({ length: PIN_LENGTH }, (_, index) => (
        <View key={index} style={DOT}>
          <Svg width={DOT.width} height={DOT.height}>
            <Path
              d={OUTLINE}
              fill={index < typed ? colors.accent : "transparent"}
              stroke={index < typed ? colors.accentTop : "rgba(255, 249, 244, 0.5)"}
              strokeWidth={1.5}
            />
          </Svg>
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12 },
});
