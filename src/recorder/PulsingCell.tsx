import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { CELL } from "@/honeycomb/geometry";
import { HexagonShape } from "@/honeycomb/HexagonShape";
import { MicIcon } from "@/panels/icons";
import { TOOLS } from "@/tools/tools";

import { recordingLevel } from "./recordings";

const WIDTH = 168;
const HEIGHT = (WIDTH * CELL.height) / CELL.width;
const LISTEN_MS = 90;
const FOLLOW = { damping: 14, stiffness: 160, mass: 1 };
const RINGS = [
  { reach: 0.62, opacity: 0.12 },
  { reach: 0.32, opacity: 0.24 },
];

type RingProps = { reach: number; opacity: number; level: { get: () => number } };

function Ring({ reach, opacity, level }: RingProps) {
  const { tone } = TOOLS.zumzum;
  const style = useAnimatedStyle(() => ({
    opacity,
    transform: [{ scale: 1 + level.get() * reach }],
  }));
  return (
    <Animated.View style={[styles.cell, style]}>
      <HexagonShape id={`ring-${reach}`} top={tone.top} bottom={tone.bottom} borderWidth={0} />
    </Animated.View>
  );
}

export function PulsingCell({ listening }: { listening: boolean }) {
  const reducedMotion = useReducedMotion();
  const level = useSharedValue(0);
  const { tone } = TOOLS.zumzum;

  useEffect(() => {
    if (!listening || reducedMotion) {
      level.set(withTiming(0, { duration: 240 }));
      return;
    }
    const timer = setInterval(() => {
      level.set(withSpring(Math.min(Math.sqrt(recordingLevel()) * 1.3, 1), FOLLOW));
    }, LISTEN_MS);
    return () => clearInterval(timer);
  }, [level, listening, reducedMotion]);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.stage}
    >
      {RINGS.map((ring) => (
        <Ring key={ring.reach} {...ring} level={level} />
      ))}
      <View style={styles.cell}>
        <HexagonShape id="recorder" top={tone.top} bottom={tone.bottom} />
        <MicIcon size={64} color={tone.ink} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: WIDTH * 1.7,
    height: HEIGHT * 1.62,
    alignItems: "center",
    justifyContent: "center",
  },
  cell: {
    position: "absolute",
    width: WIDTH,
    height: HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
});
