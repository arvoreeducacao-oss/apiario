import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { G, Path } from "react-native-svg";

import { CELL, CELL_CORNER, hexagonPath } from "@/honeycomb/geometry";
import { ToolLogo } from "@/tools/ToolLogo";

import { hiveCalls } from "../../modules/hive-replies/calls";
import { ringOf, sizeOf } from "./cells";

const LISTEN_MS = 90;
const FOLLOW = { duration: 140 };
const CELL_PATH = hexagonPath(CELL, CELL_CORNER, 1);
const RINGS = [
  { distance: 1, rest: 0.34, reach: 0.66 },
  { distance: 2, rest: 0.16, reach: 0.44 },
  { distance: 3, rest: 0.07, reach: 0.18 },
] as const;
const FIELD = sizeOf(3);

type RingProps = (typeof RINGS)[number] & { color: string; level: SharedValue<number> };

function Ring({ distance, rest, reach, color, level }: RingProps) {
  const style = useAnimatedStyle(() => ({ opacity: rest + reach * level.get() }));
  return (
    <Animated.View style={[styles.ring, style]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}>
        {ringOf(distance).map(({ x, y }) => (
          <G
            key={`${x}:${y}`}
            x={FIELD.width / 2 + x - CELL.width / 2}
            y={FIELD.height / 2 + y - CELL.height / 2}
          >
            <Path d={CELL_PATH} fill={color} />
          </G>
        ))}
      </Svg>
    </Animated.View>
  );
}

export function CallCells({ color, width }: { color: string; width: number }) {
  const reducedMotion = useReducedMotion();
  const near = useSharedValue(0);
  const middle = useSharedValue(0);
  const far = useSharedValue(0);
  const levels = [near, middle, far] as const;

  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    let heard = [0, 0, 0];
    const timer = setInterval(() => {
      heard = [hiveCalls?.level() ?? 0, ...heard.slice(0, 2)];
      [near, middle, far].forEach((level, ring) => level.set(withTiming(heard[ring] ?? 0, FOLLOW)));
    }, LISTEN_MS);
    return () => clearInterval(timer);
  }, [far, middle, near, reducedMotion]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.field, { width, height: (width * FIELD.height) / FIELD.width }]}
    >
      {RINGS.map((ring, index) => (
        <Ring key={ring.distance} {...ring} color={color} level={levels[index] ?? near} />
      ))}
      <ToolLogo tool="hive" size={(width * CELL.width * 1.2) / FIELD.width} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    alignItems: "center",
    justifyContent: "center",
  },
  ring: { ...StyleSheet.absoluteFill },
});
