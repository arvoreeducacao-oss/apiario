import {
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
} from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { colors } from "@/theme/theme";

import { CloseIcon } from "./icons";

const RISE = { damping: 24, stiffness: 210, mass: 1 };
const FALL = { duration: 240, easing: Easing.bezier(0.4, 0, 1, 1) };
const DRAG_CLOSE = 110;
const FLICK_CLOSE = 800;
const TOP_GAP = 10;

export type PanelHandle = { close: () => void };

type PanelProps = {
  ref?: Ref<PanelHandle>;
  label: string;
  header: ReactNode;
  children: ReactNode;
  onClosed: () => void;
};

export function Panel({ ref, label, header, children, onClosed }: PanelProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const size = height - insets.top - TOP_GAP;
  const drop = useSharedValue(reducedMotion ? 0 : size);
  const velocity = useSharedValue(0);

  useEffect(() => {
    drop.set(withSpring(0, RISE));
  }, [drop]);

  const close = useCallback(() => {
    drop.set(
      withTiming(size, reducedMotion ? { duration: 0 } : FALL, (finished) => {
        if (finished) {
          scheduleOnRN(onClosed);
        }
      }),
    );
  }, [drop, onClosed, reducedMotion, size]);

  useImperativeHandle(ref, () => ({ close }), [close]);

  const drag = usePanGesture({
    minDistance: 6,
    onBegin: () => {
      "worklet";
      velocity.set(0);
    },
    onUpdate: (event) => {
      "worklet";
      drop.set(Math.max(event.translationY, 0));
      velocity.set(event.velocityY);
    },
    onDeactivate: () => {
      "worklet";
      if (drop.get() > DRAG_CLOSE || velocity.get() > FLICK_CLOSE) {
        scheduleOnRN(close);
      } else {
        drop.set(withSpring(0, RISE));
      }
    },
  });

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(drop.get(), [0, size], [1, 0], "clamp"),
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(drop.get(), 0) }],
  }));

  return (
    <View
      accessibilityViewIsModal
      onAccessibilityEscape={close}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View style={[styles.scrim, scrimStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Fechar ${label}`}
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View style={[styles.sheet, { height: size }, sheetStyle]}>
        <GestureDetector gesture={drag}>
          <View>
            <View style={styles.handle} />
            <View style={styles.header}>
              <View style={styles.headerContent}>{header}</View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Fechar ${label}`}
                onPress={close}
                style={({ pressed }) => [styles.close, pressed && styles.pressed]}
              >
                <CloseIcon size={20} color={colors.text} />
              </Pressable>
            </View>
          </View>
        </GestureDetector>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(11, 7, 5, 0.72)" },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.hairline,
    backgroundColor: colors.panel,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    marginTop: 8,
    borderRadius: 2,
    backgroundColor: "rgba(255, 249, 244, 0.32)",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 8,
    paddingBottom: 12,
    paddingLeft: 16,
    paddingRight: 8,
  },
  headerContent: { flex: 1 },
  close: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.1)" },
});
