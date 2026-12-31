import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import type { Point } from "@/honeycomb/geometry";

const RADIUS = 190;

type RippleProps = { center: Point; color: string; delay?: number };

export function Ripple({ center, color, delay = 0 }: RippleProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(
        delay,
        withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }),
      ),
    );
  }, [delay, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.get() === 0 ? 0 : 0.55 * (1 - progress.get()),
    transform: [{ scale: 0.15 + progress.get() * 1.05 }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        { left: center.x - RADIUS, top: center.y - RADIUS, borderColor: color },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  ring: {
    position: "absolute",
    width: RADIUS * 2,
    height: RADIUS * 2,
    borderRadius: RADIUS,
    borderWidth: 2,
  },
});
