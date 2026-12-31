import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";

import { CELL, CELL_CORNER, hexagonPath } from "@/honeycomb/geometry";
import { colors } from "@/theme/theme";
import { TOOLS } from "@/tools/tools";

import type { Backdrop, CellStyle, WidgetKind } from "./look";

const HEXAGON = hexagonPath(CELL, CELL_CORNER, 1);

function Wallpaper() {
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="wallpaper" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7FA7C9" />
          <Stop offset="1" stopColor="#C98F6B" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#wallpaper)" />
    </Svg>
  );
}

function Glow({ id, color, cx, cy }: { id: string; color: string; cx: string; cy: string }) {
  return (
    <>
      <Defs>
        <RadialGradient id={id} cx={cx} cy={cy} rx="75%" ry="90%">
          <Stop offset="0" stopColor={color} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </>
  );
}

export function BackdropSample({ backdrop, kind }: { backdrop: Backdrop; kind: WidgetKind }) {
  const { tone } = TOOLS[kind === "record" ? "zumzum" : "polen"];
  switch (backdrop) {
    case "aurora":
      return (
        <Svg width="100%" height="100%">
          <Rect width="100%" height="100%" fill="#120C09" />
          <Glow id="sample-orange" color={colors.auroraOrange} cx="95%" cy="0%" />
          <Glow id="sample-purple" color={colors.auroraPurple} cx="0%" cy="45%" />
          <Glow id="sample-teal" color={colors.auroraTeal} cx="85%" cy="100%" />
        </Svg>
      );
    case "dark":
      return <View style={[styles.fill, { backgroundColor: colors.bar }]} />;
    case "tool":
      return <View style={[styles.fill, { backgroundColor: tone.bottom }]} />;
    case "glass":
      return (
        <View style={styles.fill}>
          <Wallpaper />
          <View style={[styles.fill, styles.glass]} />
        </View>
      );
    case "none":
      return (
        <View style={styles.fill}>
          <Wallpaper />
        </View>
      );
  }
}

const CELL_FILL: Record<CellStyle, { fill: string; stroke: string }> = {
  color: { fill: TOOLS.favo.tone.bottom, stroke: colors.hairline },
  light: { fill: "#FFFFFF", stroke: colors.hairline },
  glass: { fill: "rgba(255, 255, 255, 0.18)", stroke: "rgba(255, 255, 255, 0.3)" },
};

export function CellSample({ cells }: { cells: CellStyle }) {
  return (
    <View style={[styles.fill, styles.middle]}>
      <Svg width={42} height={46} viewBox={`0 0 ${CELL.width} ${CELL.height}`}>
        <Path d={HEXAGON} {...CELL_FILL[cells]} strokeWidth={2} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  middle: { alignItems: "center", justifyContent: "center" },
  glass: { backgroundColor: "rgba(16, 11, 8, 0.6)" },
});
