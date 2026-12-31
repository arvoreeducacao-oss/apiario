import { Canvas, Group, Path, interpolateColors } from "@shopify/react-native-skia";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  type SharedValue,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
} from "react-native-reanimated";

import { CELL, CELL_CORNER, type Point, hexagonPath } from "@/honeycomb/geometry";
import { ToolIcon } from "@/tools/ToolIcon";
import type { ToolId } from "@/tools/tools";

import { coverWidth } from "./geometry";

export type BloomOrigin = Point & { width: number };

type BloomProps = {
  tool: ToolId;
  cellColor: string;
  pageColor: string;
  origin: SharedValue<BloomOrigin>;
  progress: SharedValue<number>;
};

const OUTLINE = hexagonPath(CELL, CELL_CORNER);
const LOGO = 34;

export function Bloom({ tool, cellColor, pageColor, origin, progress }: BloomProps) {
  const { width, height } = useWindowDimensions();
  const cover = coverWidth(width, height);

  const hexagon = useDerivedValue(() => {
    const from = origin.get();
    const t = progress.get();
    const travel = Math.min(Math.max(t, 0) * 1.25, 1);
    return {
      x: interpolate(travel, [0, 1], [from.x, width / 2]),
      y: interpolate(travel, [0, 1], [from.y, height / 2]),
      width: interpolate(t, [0, 1], [from.width, cover]),
    };
  });

  const transform = useDerivedValue(() => {
    const { x, y, width: size } = hexagon.get();
    const scale = size / CELL.width;
    return [
      { translateX: x - size / 2 },
      { translateY: y - (CELL.height * scale) / 2 },
      { scale },
    ];
  });

  const color = useDerivedValue(() =>
    interpolateColors(progress.get(), [0.1, 0.8], [cellColor, pageColor]),
  );

  const logoStyle = useAnimatedStyle(() => {
    const { x, y } = hexagon.get();
    return {
      transform: [
        { translateX: x - LOGO },
        { translateY: y - LOGO },
        { scale: interpolate(progress.get(), [0, 1], [0.45, 1]) },
      ],
    };
  });

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        <Group transform={transform}>
          <Path path={OUTLINE} color={color} />
        </Group>
      </Canvas>
      <Animated.View style={[styles.logo, logoStyle]}>
        <ToolIcon tool={tool} size={LOGO * 2} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { position: "absolute", left: 0, top: 0, width: LOGO * 2, height: LOGO * 2 },
});
