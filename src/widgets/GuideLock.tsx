import { StyleSheet, Text, View } from "react-native";
import Animated, { interpolate, useAnimatedStyle } from "react-native-reanimated";

import { fonts } from "@/theme/theme";
import { ToolLogo } from "@/tools/ToolLogo";

import type { GuideWidget } from "./guide";
import { LockFace } from "./GuideFace";
import { GuideFinger, type Touch } from "./GuideFinger";
import { type Clock, Pill, Sheet } from "./GuidePieces";

const LANDS = 2.76;
const TOUCHES: readonly Touch[] = [
  { at: 0.3, x: 179, y: 262, holds: 0.4 },
  { at: 1.4, x: 238, y: 314 },
  { at: 2.14, x: 179, y: 181 },
  { at: 2.64, x: 262, y: 186 },
  { at: 3.62, x: 312, y: 306 },
];

type GuideLockProps = Clock & { widget: GuideWidget };

export function GuideLock({ at, widget }: GuideLockProps) {
  const scene = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [0, 0.06, 3.94, 4], [0, 1, 1, 0], "clamp"),
  }));
  const screen = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(at.get(), [0.7, 0.86, 1.44, 1.6], [1, 0.84, 0.84, 1], "clamp") },
    ],
  }));
  const frame = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [0.7, 0.86, 1.44, 1.6], [0, 1, 1, 0], "clamp"),
  }));
  const customize = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [0.82, 0.92, 1.44, 1.52], [0, 1, 1, 0], "clamp"),
  }));
  const places = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [1.6, 1.72, 2.94, 3], [0, 1, 1, 0], "clamp"),
  }));
  const landed = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [LANDS + 0.04, LANDS + 0.14], [0, 1], "clamp"),
    transform: [
      { scale: interpolate(at.get(), [LANDS + 0.04, LANDS + 0.18], [0.86, 1], "clamp") },
    ],
  }));
  const card = useAnimatedStyle(() => {
    const up = interpolate(at.get(), [3.1, 3.28], [0, 1], "clamp");
    return { opacity: up, transform: [{ translateY: (1 - up * up * (3 - 2 * up)) * 90 }] };
  });
  const allow = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [3.66, 3.74], [1, 0], "clamp"),
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, scene]}>
      <Animated.View style={[StyleSheet.absoluteFill, screen]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.frame, frame]} />
        <Text allowFontScaling={false} style={styles.date}>
          Quinta-feira, 14 de janeiro
        </Text>
        <Text allowFontScaling={false} style={styles.time}>
          10:18
        </Text>
        <View style={styles.row}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.places, places]} />
          <Animated.View style={landed}>
            <LockFace widget={widget} />
          </Animated.View>
        </View>
        <Animated.View style={[styles.card, card]}>
          <View style={styles.chat}>
            <View style={styles.logo}>
              <ToolLogo tool="hive" size={24} />
            </View>
            <View style={styles.words}>
              <Text allowFontScaling={false} numberOfLines={1} style={styles.title}>
                Roteiro da viagem
              </Text>
              <Text allowFontScaling={false} numberOfLines={1} style={styles.does}>
                Comparando os hotéis
              </Text>
            </View>
          </View>
          <Animated.View style={[styles.allow, allow]}>
            <Text allowFontScaling={false} style={styles.no}>
              Não Permitir
            </Text>
            <Text allowFontScaling={false} style={styles.yes}>
              Permitir
            </Text>
          </Animated.View>
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.customize, customize]}>
        <Pill solid text="Personalizar" />
      </Animated.View>
      <Sheet at={at} from={2.18} to={2.7}>
        <View style={styles.offered}>
          <LockFace widget={widget} />
        </View>
      </Sheet>
      <GuideFinger at={at} touches={TOUCHES} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 32, borderWidth: 2, borderColor: "rgba(255, 255, 255, 0.5)" },
  date: {
    marginTop: 26,
    textAlign: "center",
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    color: "rgba(255, 255, 255, 0.86)",
  },
  time: {
    textAlign: "center",
    fontFamily: fonts.extrabold,
    fontSize: 82,
    lineHeight: 92,
    letterSpacing: -2,
    fontVariant: ["tabular-nums"],
    color: "#FFFFFF",
  },
  row: {
    alignSelf: "center",
    width: 270,
    height: 76,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  places: {
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.5)",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  customize: { position: "absolute", left: 0, right: 0, bottom: 12, alignItems: "center" },
  offered: {
    width: 190,
    height: 92,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  card: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 12,
    overflow: "hidden",
    borderRadius: 24,
    backgroundColor: "rgba(20, 17, 15, 0.94)",
  },
  chat: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  logo: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  words: { flex: 1 },
  title: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: "#FFF9F4" },
  does: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 19,
    color: "rgba(255, 249, 244, 0.72)",
  },
  allow: {
    flexDirection: "row",
    alignItems: "center",
    height: 36,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.12)",
  },
  no: {
    flex: 1,
    textAlign: "center",
    fontFamily: fonts.medium,
    fontSize: 14,
    color: "rgba(255, 249, 244, 0.72)",
  },
  yes: { flex: 1, textAlign: "center", fontFamily: fonts.semibold, fontSize: 14, color: "#FFF9F4" },
});
