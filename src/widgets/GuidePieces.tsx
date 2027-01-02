import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { interpolate, type SharedValue, useAnimatedStyle } from "react-native-reanimated";
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from "react-native-svg";

import { fonts } from "@/theme/theme";

export const STAGE = { width: 358, height: 334 };

export type Clock = { at: SharedValue<number> };

const SEARCHED = "Apiário";

export function Wallpaper() {
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id="guide-purple" cx="20%" cy="0%" rx="95%" ry="70%">
          <Stop offset="0" stopColor="#5B3A63" />
          <Stop offset="1" stopColor="#5B3A63" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="guide-orange" cx="90%" cy="100%" rx="95%" ry="75%">
          <Stop offset="0" stopColor="#B4552E" />
          <Stop offset="1" stopColor="#B4552E" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="#2A1B2E" />
      <Rect width="100%" height="100%" fill="url(#guide-purple)" />
      <Rect width="100%" height="100%" fill="url(#guide-orange)" />
    </Svg>
  );
}

type SheetProps = Clock & { from: number; to: number; children: ReactNode };

export function Sheet({ at, from, to, children }: SheetProps) {
  const sheet = useAnimatedStyle(() => {
    const now = at.get();
    const up = interpolate(now, [from, from + 0.18, to, to + 0.16], [0, 1, 1, 0], "clamp");
    const eased = up * up * (3 - 2 * up);
    return {
      opacity: up === 0 ? 0 : 1,
      transform: [{ translateY: (1 - eased) * STAGE.height }],
    };
  });
  const typed = useAnimatedStyle(() => ({
    width: interpolate(at.get(), [from + 0.16, from + 0.38], [0, 62], "clamp"),
  }));
  return (
    <Animated.View style={[styles.sheet, sheet]}>
      <View style={styles.search}>
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Circle cx={10.5} cy={10.5} r={6.5} stroke="#FFF9F4" strokeWidth={2.2} fill="none" />
          <Path d="M15.5 15.5 21 21" stroke="#FFF9F4" strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
        <Animated.View style={[styles.typed, typed]}>
          <Text allowFontScaling={false} numberOfLines={1} style={styles.searchText}>
            {SEARCHED}
          </Text>
        </Animated.View>
      </View>
      {children}
    </Animated.View>
  );
}

type BubbleProps = Clock & {
  from: number;
  to: number;
  x: number;
  y: number;
  width: number;
  rows: readonly string[];
};

export function Bubble({ at, from, to, x, y, width, rows }: BubbleProps) {
  const style = useAnimatedStyle(() => {
    const shown = interpolate(at.get(), [from, from + 0.08, to, to + 0.08], [0, 1, 1, 0], "clamp");
    return { opacity: shown, transform: [{ scale: 0.9 + shown * 0.1 }] };
  });
  return (
    <Animated.View style={[styles.bubble, { left: x, top: y, width }, style]}>
      {rows.map((row, index) => (
        <View key={row} style={[styles.bubbleRow, index > 0 && styles.divided]}>
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[styles.bubbleText, index > 0 && styles.faint]}
          >
            {row}
          </Text>
        </View>
      ))}
    </Animated.View>
  );
}

type PillProps = { text: string; solid?: boolean; strong?: boolean };

export function Pill({ text, solid = false, strong = false }: PillProps) {
  return (
    <View style={[styles.pill, solid && styles.pillSolid, strong && styles.pillStrong]}>
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[styles.pillText, strong && styles.pillTextStrong]}
      >
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 34,
    bottom: 0,
    alignItems: "center",
    gap: 16,
    paddingTop: 16,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: "#40322B",
  },
  search: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  typed: { overflow: "hidden" },
  searchText: {
    width: 80,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
    color: "#FFF9F4",
  },
  bubble: {
    position: "absolute",
    overflow: "hidden",
    borderRadius: 16,
    backgroundColor: "#4A4048",
  },
  bubbleRow: { height: 42, justifyContent: "center", paddingHorizontal: 16 },
  divided: { borderTopWidth: 1, borderTopColor: "rgba(255, 255, 255, 0.12)" },
  bubbleText: { fontFamily: fonts.semibold, fontSize: 15, color: "#FFF9F4" },
  faint: { fontFamily: fonts.medium, color: "rgba(255, 249, 244, 0.6)" },
  pill: {
    height: 30,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 15,
    backgroundColor: "rgba(255, 255, 255, 0.24)",
  },
  pillSolid: { backgroundColor: "#4A4048" },
  pillStrong: { height: 44, paddingHorizontal: 24, borderRadius: 22, backgroundColor: "#FFF9F4" },
  pillText: { fontFamily: fonts.semibold, fontSize: 14, color: "#FFF9F4" },
  pillTextStrong: { fontSize: 15, color: "#1B120C" },
});
