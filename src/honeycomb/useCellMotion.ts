import { useEffect } from "react";
import {
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { type Point, lensScale } from "./geometry";

export type CellPlace = {
  shown: boolean;
  offset: Point;
  order: number;
  unit: number;
  pan: SharedValue<Point>;
};

const REST_DISTANCE = 122;
const LENS_REACH = 170;
const PRESSED_SCALE = 0.94;
const ENTER_SPRING = { damping: 13, stiffness: 150, mass: 0.8 };
const PRESS_SPRING = { damping: 18, stiffness: 420, mass: 1 };

export function useCellMotion({ shown, offset, order, unit, pan }: CellPlace, pulse = 0) {
  const reducedMotion = useReducedMotion();
  const enter = useSharedValue(reducedMotion ? 1 : 0);
  const press = useSharedValue(1);
  const beat = useSharedValue(1);

  useEffect(() => {
    if (shown && !reducedMotion) {
      enter.set(withDelay(90 + order * 50, withSpring(1, ENTER_SPRING)));
    }
  }, [enter, order, reducedMotion, shown]);

  useEffect(() => {
    if (pulse > 0 && !reducedMotion) {
      beat.set(
        withSequence(
          withTiming(1.12, { duration: 130 }),
          withSpring(1, { damping: 11, stiffness: 220, mass: 1 }),
        ),
      );
    }
  }, [beat, pulse, reducedMotion]);

  const style = useAnimatedStyle(() => {
    const progress = enter.get();
    const drag = pan.get();
    const x = offset.x * progress + drag.x / unit;
    const y = offset.y * progress + drag.y / unit;
    const lens = lensScale(Math.hypot(x, y), REST_DISTANCE, LENS_REACH);
    const pull = 0.62 + 0.38 * lens;
    return {
      opacity: Math.min(progress * 1.6, 1),
      transform: [
        { translateX: x * pull * unit },
        { translateY: y * pull * unit },
        { scale: lens * Math.max(progress, 0.01) * press.get() * beat.get() },
      ],
    };
  });

  return {
    style,
    pressIn: () => press.set(withSpring(PRESSED_SCALE, PRESS_SPRING)),
    pressOut: () => press.set(withSpring(1, PRESS_SPRING)),
  };
}
