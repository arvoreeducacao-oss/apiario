import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

import { colors, fonts } from "@/theme/theme";

const WIDTH = 300;
const HEIGHT = 180;
const LOOP_MS = 7200;
const CHOOSING = 0.44;
const TOUCH = 28;
const GLOBE = { x: 24, y: 162 };
const CHOICE = { x: 138, y: 123 };
const MARK = { x: 277, y: 16 };
const KEYBOARDS = ["Português", "Emoji", "ZumZum"];
const ROWS = [
  { keys: 10, left: 6, top: 32 },
  { keys: 9, left: 20, top: 62 },
  { keys: 7, left: 49, top: 92 },
];
const BARS = [14, 30, 46, 26, 52, 34, 20, 40, 24, 12];
const MARK_BARS = [
  { x: 5, top: 37, bottom: 51 },
  { x: 22.5, top: 22, bottom: 66 },
  { x: 40, top: 7, bottom: 81 },
  { x: 57.5, top: 26, bottom: 62 },
];
const STEPS = [
  { text: "Segure o globo", from: 0, to: 0.32 },
  { text: "Escolha ZumZum", from: 0.32, to: 0.56 },
  { text: "Toque no símbolo e fale", from: 0.56, to: 1 },
];
const SPOKEN =
  "Como ditar: segure o globo do teclado, escolha ZumZum, toque no símbolo no canto direito de cima e fale.";
const KEY = "rgba(255, 255, 255, 0.15)";

type Clock = { at: SharedValue<number> };

function Keys() {
  return (
    <Svg width={WIDTH} height={HEIGHT}>
      {ROWS.flatMap(({ keys, left, top }) =>
        Array.from({ length: keys }, (_, place) => (
          <Rect
            key={`${top}-${place}`}
            x={left + place * 29}
            y={top}
            width={25}
            height={25}
            rx={5}
            fill={KEY}
          />
        )),
      )}
      <Rect x={6} y={92} width={35} height={25} rx={5} fill={KEY} />
      <Rect x={259} y={92} width={35} height={25} rx={5} fill={KEY} />
      <Rect x={6} y={122} width={33} height={25} rx={5} fill={KEY} />
      <Rect x={43} y={122} width={33} height={25} rx={5} fill={KEY} />
      <Rect x={80} y={122} width={142} height={25} rx={5} fill={KEY} />
      <Rect x={226} y={122} width={68} height={25} rx={5} fill={KEY} />
    </Svg>
  );
}

function Globe() {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20" style={styles.globe}>
      <Circle cx={10} cy={10} r={8} stroke={colors.text} strokeWidth={1.5} fill="none" />
      <Path
        d="M2 10h16M10 2c5 4.6 5 11.4 0 16M10 2c-5 4.6-5 11.4 0 16"
        stroke={colors.text}
        strokeWidth={1.3}
        fill="none"
      />
    </Svg>
  );
}

function Mark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 88 88">
      {MARK_BARS.map(({ x, top, bottom }) => (
        <Line
          key={x}
          x1={x}
          x2={x}
          y1={top}
          y2={bottom}
          stroke={colors.text}
          strokeWidth={9}
          strokeLinecap="round"
        />
      ))}
      <Circle cx={77} cy={44} r={10} fill={colors.text} />
    </Svg>
  );
}

function Choices({ at }: Clock) {
  const menu = useAnimatedStyle(() => {
    const shown = interpolate(at.get(), [0.18, 0.23, 0.5, 0.54], [0, 1, 1, 0], "clamp");
    return { opacity: shown, transform: [{ translateY: (1 - shown) * 8 }] };
  });
  const chosen = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [0.36, 0.41], [0, 1], "clamp"),
  }));
  return (
    <Animated.View style={[styles.menu, menu]}>
      {KEYBOARDS.map((name) => (
        <View key={name} style={styles.choice}>
          {name === "ZumZum" ? <Animated.View style={[styles.chosen, chosen]} /> : null}
          <Text allowFontScaling={false} style={styles.choiceText}>
            {name}
          </Text>
        </View>
      ))}
    </Animated.View>
  );
}

function Bar({ at, height, place }: Clock & { height: number; place: number }) {
  const style = useAnimatedStyle(() => {
    const swing = Math.sin(at.get() * 90 + place * 1.7) * 0.5 + 0.5;
    return { height: 8 + height * swing };
  });
  return <Animated.View style={[styles.bar, style]} />;
}

function Touch({ at }: Clock) {
  const style = useAnimatedStyle(() => {
    const now = at.get();
    const moves = [0.3, 0.4, 0.58, 0.68];
    return {
      opacity: interpolate(now, [0.02, 0.06, 0.76, 0.8], [0, 1, 1, 0], "clamp"),
      transform: [
        {
          translateX:
            interpolate(now, moves, [GLOBE.x, CHOICE.x, CHOICE.x, MARK.x], "clamp") - TOUCH / 2,
        },
        {
          translateY:
            interpolate(now, moves, [GLOBE.y, CHOICE.y, CHOICE.y, MARK.y], "clamp") - TOUCH / 2,
        },
        {
          scale: interpolate(
            now,
            [0.08, 0.12, 0.48, 0.52, 0.7, 0.73, 0.76],
            [1.25, 0.85, 0.85, 1.25, 1.25, 0.85, 1.25],
            "clamp",
          ),
        },
      ],
    };
  });
  return <Animated.View style={[styles.touch, style]} />;
}

function Caption({ at, text, from, to }: Clock & { text: string; from: number; to: number }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [from, from + 0.03, to - 0.03, to], [0, 1, 1, 0], "clamp"),
  }));
  return (
    <Animated.Text maxFontSizeMultiplier={1.3} style={[styles.caption, styles.turn, style]}>
      {text}
    </Animated.Text>
  );
}

export function KeyboardGuide() {
  const reducedMotion = useReducedMotion();
  const at = useSharedValue(reducedMotion ? CHOOSING : 0);

  useEffect(() => {
    if (reducedMotion) {
      at.set(CHOOSING);
      return;
    }
    at.set(0);
    at.set(withRepeat(withTiming(1, { duration: LOOP_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(at);
  }, [at, reducedMotion]);

  const keys = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [0.76, 0.79, 0.97, 1], [1, 0, 0, 1], "clamp"),
  }));
  const mark = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [0.52, 0.56, 0.76, 0.79], [0, 1, 1, 0], "clamp"),
  }));
  const wave = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [0.78, 0.81, 0.96, 0.99], [0, 1, 1, 0], "clamp"),
  }));

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={SPOKEN} style={styles.guide}>
      <View style={styles.stage}>
        <Animated.View style={[StyleSheet.absoluteFill, keys]}>
          <Keys />
        </Animated.View>
        <Globe />
        <Animated.View style={[styles.symbol, mark]}>
          <Mark />
        </Animated.View>
        <Animated.View style={[styles.wave, wave]}>
          {BARS.map((height, place) => (
            <Bar key={`${height}-${place * 2}`} at={at} height={height} place={place} />
          ))}
        </Animated.View>
        <Choices at={at} />
        <Touch at={at} />
      </View>
      {reducedMotion ? (
        STEPS.map(({ text }, place) => (
          <Text key={text} maxFontSizeMultiplier={1.3} style={styles.caption}>
            {`${place + 1}. ${text}`}
          </Text>
        ))
      ) : (
        <View style={styles.turns}>
          {STEPS.map((step) => (
            <Caption key={step.text} at={at} {...step} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  guide: { alignItems: "center", paddingTop: 20, paddingBottom: 16, paddingHorizontal: 12 },
  stage: {
    width: WIDTH,
    height: HEIGHT,
    overflow: "hidden",
    borderRadius: 20,
    backgroundColor: "#1F1D1C",
  },
  globe: { position: "absolute", left: GLOBE.x - 10, top: GLOBE.y - 10 },
  symbol: { position: "absolute", left: MARK.x - 9, top: MARK.y - 9 },
  wave: {
    position: "absolute",
    top: 30,
    left: 0,
    right: 0,
    height: 110,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  bar: { width: 5, borderRadius: 3, backgroundColor: colors.text },
  menu: {
    position: "absolute",
    left: 8,
    bottom: HEIGHT - 142,
    width: 168,
    padding: 4,
    borderRadius: 14,
    backgroundColor: "#4B4745",
  },
  choice: { height: 30, justifyContent: "center", paddingHorizontal: 12 },
  chosen: {
    ...StyleSheet.absoluteFill,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.24)",
  },
  choiceText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  touch: {
    position: "absolute",
    left: 0,
    top: 0,
    width: TOUCH,
    height: TOUCH,
    borderRadius: TOUCH / 2,
    borderWidth: 2,
    borderColor: colors.accentTop,
    backgroundColor: "rgba(240, 138, 67, 0.55)",
  },
  turns: { alignSelf: "stretch", height: 32, marginTop: 12 },
  turn: { position: "absolute", left: 0, right: 0, top: 0 },
  caption: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    lineHeight: 26,
    textAlign: "center",
    color: colors.text,
  },
});
