import { StyleSheet, View } from "react-native";
import Animated, { interpolate, useAnimatedStyle } from "react-native-reanimated";

import type { GuideWidget } from "./guide";
import { GuideFace } from "./GuideFace";
import { GuideFinger, type Touch } from "./GuideFinger";
import { Bubble, type Clock, Pill, Sheet } from "./GuidePieces";

const ICON = 56;
const COLUMN = 87.3;
const PLACES = [0, 1, 2, 3, 4, 5].map((place) => ({
  place,
  left: 20 + (place % 4) * COLUMN,
  top: 54 + Math.floor(place / 4) * 72,
}));
const ROOM = 136;
const SMALL_WIDTH = 120;
const LANDS = 2.76;
const touchesOf = (held: number): readonly Touch[] => [
  { at: 0.3, x: 282, y: 290, holds: 0.4 },
  { at: 1.32, x: 88, y: 34 },
  { at: 1.74, x: 194, y: 73 },
  { at: 2.08, x: 262, y: 70 },
  { at: 2.62, x: 264, y: 304 },
  { at: 3.28, x: held, y: 150, holds: 0.2 },
  { at: 3.76, x: 172, y: 207 },
];

const TOUCHES = { wide: touchesOf(252), small: touchesOf(122) };

type GuideHomeProps = Clock & { widget: GuideWidget };

export function GuideHome({ at, widget }: GuideHomeProps) {
  const wide = widget !== "new-chat";
  const scene = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [0, 0.06, 3.94, 4], [0, 1, 1, 0], "clamp"),
  }));
  const icons = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(at.get(), [LANDS, LANDS + 0.14], [0, ROOM], "clamp") },
    ],
  }));
  const bar = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [0.72, 0.82, 2.92, 3], [0, 1, 1, 0], "clamp"),
  }));
  const landed = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [LANDS + 0.04, LANDS + 0.14], [0, 1], "clamp"),
    transform: [
      {
        scale: interpolate(
          at.get(),
          [LANDS + 0.04, LANDS + 0.18, 3.28, 3.42, 3.84, 3.9],
          [0.86, 1, 1, 1.04, 1.04, 1],
          "clamp",
        ),
      },
    ],
  }));
  const other = useAnimatedStyle(() => ({
    opacity: interpolate(at.get(), [3.82, 3.9], [0, 1], "clamp"),
  }));
  const chosen = [styles.widget, !wide && styles.small];
  return (
    <Animated.View style={[StyleSheet.absoluteFill, scene]}>
      <Animated.View style={[StyleSheet.absoluteFill, icons]}>
        {PLACES.map((icon) => (
          <Icon key={icon.place} at={at} {...icon} />
        ))}
      </Animated.View>
      <Animated.View style={[styles.bar, bar]}>
        <Pill text="Editar" />
        <Pill text="OK" />
      </Animated.View>
      <Animated.View style={[chosen, styles.landed, landed]}>
        <GuideFace widget={widget} wide={wide} />
        <Animated.View style={[StyleSheet.absoluteFill, other]}>
          <GuideFace other widget={widget} wide={wide} />
        </Animated.View>
      </Animated.View>
      <Bubble
        at={at}
        from={1.4}
        to={1.82}
        x={20}
        y={50}
        width={200}
        rows={["Adicionar Widget", "Personalizar"]}
      />
      <Sheet at={at} from={1.92} to={2.7}>
        <View style={chosen}>
          <GuideFace widget={widget} wide={wide} />
        </View>
        <View style={styles.add}>
          <Pill strong text="Adicionar Widget" />
        </View>
      </Sheet>
      <Bubble at={at} from={3.44} to={3.82} x={20} y={184} width={180} rows={["Editar Widget"]} />
      <GuideFinger at={at} touches={wide ? TOUCHES.wide : TOUCHES.small} />
    </Animated.View>
  );
}

function Icon({ at, place, left, top }: Clock & { place: number; left: number; top: number }) {
  const style = useAnimatedStyle(() => {
    const now = at.get();
    const loose = interpolate(now, [0.68, 0.76, 2.94, 3], [0, 1, 1, 0], "clamp");
    return {
      transform: [{ rotate: `${Math.sin(now * 46 + place * 1.9) * 1.6 * loose}deg` }],
    };
  });
  return <Animated.View style={[styles.icon, { left, top }, style]} />;
}

const styles = StyleSheet.create({
  icon: {
    position: "absolute",
    width: ICON,
    height: ICON,
    borderRadius: 15,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  bar: {
    position: "absolute",
    left: 16,
    right: 16,
    top: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  widget: { width: 318, height: 120, overflow: "hidden", borderRadius: 24 },
  small: { width: SMALL_WIDTH },
  landed: { position: "absolute", left: 20, top: 54 },
  add: { position: "absolute", bottom: 20 },
});
