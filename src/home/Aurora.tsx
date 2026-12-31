import {
  Canvas,
  Circle,
  Fill,
  RadialGradient,
  vec,
} from "@shopify/react-native-skia";
import { useEffect } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import {
  Easing,
  type SharedValue,
  cancelAnimation,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { colors } from "@/theme/theme";

const DRIFT_MS = 14000;
const STOPS = [0, 0.35, 0.7, 1];

type BlobProps = {
  color: string;
  x: number;
  y: number;
  radius: number;
  driftX: number;
  driftY: number;
  drift: SharedValue<number>;
};

function Blob({ color, x, y, radius, driftX, driftY, drift }: BlobProps) {
  const center = useDerivedValue(() =>
    vec(x + driftX * drift.get(), y + driftY * drift.get()),
  );
  return (
    <Circle c={center} r={radius}>
      <RadialGradient
        c={center}
        r={radius}
        colors={[color, `${color}D9`, `${color}4D`, `${color}00`]}
        positions={STOPS}
      />
    </Circle>
  );
}

type AuroraProps = { active: boolean };

export function Aurora({ active }: AuroraProps) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const drift = useSharedValue(0);

  useEffect(() => {
    if (!active || reducedMotion) {
      cancelAnimation(drift);
      return;
    }
    drift.set(
      withRepeat(
        withTiming(1, { duration: DRIFT_MS, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
    return () => cancelAnimation(drift);
  }, [active, drift, reducedMotion]);

  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Fill color={colors.background} />
      <Blob
        color={colors.auroraOrange}
        x={width * 0.92}
        y={height * 0.1}
        radius={width * 0.72}
        driftX={-width * 0.14}
        driftY={height * 0.05}
        drift={drift}
      />
      <Blob
        color={colors.auroraPurple}
        x={width * 0.05}
        y={height * 0.5}
        radius={width * 0.66}
        driftX={width * 0.12}
        driftY={-height * 0.05}
        drift={drift}
      />
      <Blob
        color={colors.auroraTeal}
        x={width * 0.84}
        y={height * 0.88}
        radius={width * 0.76}
        driftX={-width * 0.12}
        driftY={-height * 0.04}
        drift={drift}
      />
    </Canvas>
  );
}
