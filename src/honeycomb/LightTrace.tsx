import { useEffect } from "react";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { CELL, CELL_CORNER, hexagonPath, hexagonPerimeter } from "./geometry";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const OUTLINE = hexagonPath(CELL, CELL_CORNER, 0.75);
const PERIMETER = hexagonPerimeter(CELL, CELL_CORNER);
const TRACE = 46;
const LAP_MS = 4200;

type LightTraceProps = {
  color: string;
  phase: number;
};

export function LightTrace({ color, phase }: LightTraceProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    progress.set(
      withRepeat(withTiming(1, { duration: LAP_MS, easing: Easing.linear }), -1),
    );
    return () => cancelAnimation(progress);
  }, [progress, reducedMotion]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: -PERIMETER * (progress.get() + phase),
  }));

  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${CELL.width} ${CELL.height}`}
      style={{ position: "absolute" }}
    >
      <AnimatedPath
        animatedProps={animatedProps}
        d={OUTLINE}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray={[TRACE, PERIMETER - TRACE]}
      />
    </Svg>
  );
}
