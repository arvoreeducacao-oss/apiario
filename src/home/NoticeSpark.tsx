import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import type { Point } from "@/honeycomb/geometry";

const TRAIL = [0, 0.05, 0.1, 0.15, 0.2];
const FALL_MS = 760;

type DotProps = {
  progress: SharedValue<number>;
  lag: number;
  from: Point;
  to: Point;
  color: string;
};

function Dot({ progress, lag, from, to, color }: DotProps) {
  const size = 12 - lag * 40;
  const style = useAnimatedStyle(() => {
    const t = Math.max(progress.get() - lag, 0);
    const bend = { x: from.x, y: to.y - 40 };
    const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * bend.x + t ** 2 * to.x;
    const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * bend.y + t ** 2 * to.y;
    return {
      opacity: t === 0 ? 0 : 1 - lag * 4,
      transform: [{ translateX: x - size / 2 }, { translateY: y - size / 2 }],
    };
  });
  return (
    <Animated.View
      style={[
        styles.dot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          boxShadow: `0 0 ${size * 1.6}px ${size / 3}px ${color}`,
        },
        style,
      ]}
    />
  );
}

type NoticeSparkProps = {
  from: Point;
  to: Point;
  color: string;
  onLanded: () => void;
};

export function NoticeSpark({ from, to, color, onLanded }: NoticeSparkProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withTiming(
        1,
        { duration: FALL_MS, easing: Easing.in(Easing.quad) },
        (finished) => {
          if (finished) {
            scheduleOnRN(onLanded);
          }
        },
      ),
    );
  }, [onLanded, progress]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {TRAIL.map((lag) => (
        <Dot key={lag} progress={progress} lag={lag} from={from} to={to} color={color} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { position: "absolute", left: 0, top: 0 },
});
