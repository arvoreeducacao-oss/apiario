import { Canvas, Picture, Skia, createPicture } from "@shopify/react-native-skia";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Aurora } from "@/home/Aurora";
import { colors } from "@/theme/theme";

import { AppName } from "./AppName";
import { STOPPED, tick } from "./clock";
import { TRAVEL_MS, buildScene, paintScene } from "./scene";

const NAME_AT_MS = TRAVEL_MS - 300;
const NAME_GAP = 22;
const HOLD_MS = 420;
const LEAVE_MS = 280;
const FORMED_MS = TRAVEL_MS + HOLD_MS;

type OpeningProps = {
  onReveal: () => void;
  onDone: () => void;
};

export function Opening({ onReveal, onDone }: OpeningProps) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const scene = useMemo(() => buildScene(Skia, width, height), [width, height]);
  const clock = useSharedValue(
    reducedMotion ? { ...STOPPED, elapsed: TRAVEL_MS + 1 } : STOPPED,
  );
  const elapsed = useDerivedValue(() =>
    reducedMotion ? FORMED_MS : clock.get().elapsed,
  );
  const presence = useSharedValue(1);
  const [leaving, setLeaving] = useState(false);

  const frames = useFrameCallback(({ timeSincePreviousFrame }) => {
    clock.set(tick(clock.get(), timeSincePreviousFrame ?? 0));
  });

  const leave = useCallback(() => {
    frames.setActive(false);
    setLeaving(true);
    onReveal();
    presence.set(
      withTiming(0, { duration: LEAVE_MS, easing: Easing.in(Easing.quad) }, (finished) => {
        if (finished) {
          scheduleOnRN(onDone);
        }
      }),
    );
  }, [frames, onDone, onReveal, presence]);

  useAnimatedReaction(
    () => clock.get().elapsed >= FORMED_MS,
    (formed, before) => {
      if (formed && !before) {
        scheduleOnRN(leave);
      }
    },
  );

  useEffect(() => () => frames.setActive(false), [frames]);

  const picture = useDerivedValue(() =>
    createPicture((canvas) => {
      "worklet";
      paintScene(canvas, scene, elapsed.get());
    }),
  );

  const style = useAnimatedStyle(() => ({
    opacity: presence.get(),
    transform: [
      { scale: reducedMotion ? 1 : interpolate(presence.get(), [0, 1], [0.55, 1]) },
    ],
  }));

  return (
    <View
      accessibilityViewIsModal={!leaving}
      pointerEvents={leaving ? "none" : "auto"}
      style={StyleSheet.absoluteFill}
    >
      {leaving ? null : (
        <View style={styles.backdrop}>
          <Animated.View entering={FadeIn.duration(260)} style={StyleSheet.absoluteFill}>
            <Aurora active={false} />
          </Animated.View>
        </View>
      )}
      <Animated.View style={[StyleSheet.absoluteFill, style]}>
        <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Picture picture={picture} />
        </Canvas>
        <AppName
          top={scene.route.dot.y + scene.route.dot.radius + NAME_GAP}
          startsAt={NAME_AT_MS}
          elapsed={elapsed}
        />
      </Animated.View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Pular a abertura"
        onPress={leave}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.background },
});
