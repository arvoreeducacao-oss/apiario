import { StyleSheet } from "react-native";
import Animated, { interpolate, type SharedValue, useAnimatedStyle } from "react-native-reanimated";

import { colors } from "@/theme/theme";

const SIZE = 30;
const RING = 64;
const MOVE = 0.2;
const PRESS = 0.07;
const REST = 0.25;

export type Touch = { at: number; x: number; y: number; holds?: number };

type GuideFingerProps = { at: SharedValue<number>; touches: readonly Touch[] };

export function GuideFinger({ at, touches }: GuideFingerProps) {
  const finger = useAnimatedStyle(() => {
    const now = at.get();
    const next = touches.findIndex((touch) => now < touch.at + (touch.holds ?? 0) + PRESS);
    const target = touches[next === -1 ? touches.length - 1 : next];
    if (!target) {
      return { opacity: 0 };
    }
    const before = touches[next - 1];
    const from = before ?? target;
    const leaves = target.at - MOVE - PRESS;
    const way = interpolate(now, [leaves, target.at - PRESS], [0, 1], "clamp");
    const eased = way * way * (3 - 2 * way);
    const end = target.at + (target.holds ?? 0);
    const lifted = before ? before.at + (before.holds ?? 0) + PRESS : 0;
    const rests = next === 0 || leaves - lifted > REST;
    const arriving = rests ? interpolate(now, [leaves, leaves + PRESS], [0, 1], "clamp") : 1;
    const leaving =
      next === 0 ? 0 : interpolate(now, [lifted, lifted + PRESS], [1, 0], "clamp");
    const gone = interpolate(now, [end + PRESS, end + PRESS * 2], [1, 0], "clamp");
    return {
      opacity: next === -1 ? gone : Math.max(arriving, leaving),
      transform: [
        { translateX: from.x + (target.x - from.x) * eased - SIZE / 2 },
        { translateY: from.y + (target.y - from.y) * eased - SIZE / 2 },
        {
          scale: interpolate(
            now,
            [target.at - PRESS, target.at, end, end + PRESS],
            [1, 0.8, 0.8, 1],
            "clamp",
          ),
        },
      ],
    };
  });
  const ring = useAnimatedStyle(() => {
    const now = at.get();
    const held = touches.find(
      ({ at: start, holds }) => holds !== undefined && now >= start && now <= start + holds + PRESS,
    );
    if (!held?.holds) {
      return { opacity: 0 };
    }
    const end = held.at + held.holds;
    return {
      opacity: interpolate(now, [held.at, held.at + PRESS, end, end + PRESS], [0, 1, 1, 0], "clamp"),
      transform: [
        { translateX: held.x - RING / 2 },
        { translateY: held.y - RING / 2 },
        { scale: interpolate(now, [held.at, end, end + PRESS], [0.5, 1, 1.25], "clamp") },
      ],
    };
  });
  return (
    <>
      <Animated.View style={[styles.ring, ring]} />
      <Animated.View style={[styles.finger, finger]} />
    </>
  );
}

const styles = StyleSheet.create({
  finger: {
    position: "absolute",
    left: 0,
    top: 0,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 2,
    borderColor: "#FFD9BC",
    backgroundColor: "rgba(240, 138, 67, 0.85)",
  },
  ring: {
    position: "absolute",
    left: 0,
    top: 0,
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: 2,
    borderColor: colors.accentTop,
  },
});
