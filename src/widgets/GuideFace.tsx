import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { CELL, CELL_CORNER, hexagonPath } from "@/honeycomb/geometry";
import { fonts } from "@/theme/theme";
import { ToolLogo } from "@/tools/ToolLogo";
import { isTool, type ToolId, TOOLS } from "@/tools/tools";

import type { GuideWidget } from "./guide";
import { BackdropSample } from "./samples";

const HEXAGON = hexagonPath(CELL, CELL_CORNER, 2);
const TILE = "#1F1D18";
const CLAY = "#F05A35";
const HONEY = "#F2B533";
const DONE = "#7CC7A4";
const QUIET = "rgba(255, 249, 244, 0.28)";
const SHOWN_TOOLS: readonly ToolId[] = ["polen", "zumzum", "hive"];
const ROWS: readonly { tool: ToolId; width: `${number}%` }[] = [
  { tool: "polen", width: "82%" },
  { tool: "hive", width: "64%" },
  { tool: "zumzum", width: "74%" },
];
const CHATS: readonly { color: string; width: `${number}%` }[] = [
  { color: CLAY, width: "84%" },
  { color: HONEY, width: "62%" },
  { color: DONE, width: "74%" },
];

type GuideFaceProps = { widget: GuideWidget; wide: boolean; other?: boolean };

export function GuideFace({ widget, wide, other = false }: GuideFaceProps) {
  const aurora = (widget === "apps" || widget === "notices") !== other;
  return (
    <View style={styles.face}>
      <View style={StyleSheet.absoluteFill}>
        {aurora ? (
          <BackdropSample backdrop="aurora" kind="apps" />
        ) : (
          <View style={[styles.fill, { backgroundColor: TILE }]} />
        )}
      </View>
      <Inside widget={widget} wide={wide} />
    </View>
  );
}

function Inside({ widget, wide }: { widget: GuideWidget; wide: boolean }) {
  switch (widget) {
    case "apps":
      return <Honeycomb wide={wide} />;
    case "record":
      return (
        <View style={styles.middle}>
          <ToolLogo tool="zumzum" size={64} />
        </View>
      );
    case "polen":
      return <Numbers wide={wide} />;
    case "ask":
      return (
        <View style={styles.middle}>
          <View style={[styles.question, wide && styles.questionWide]}>
            <ToolLogo tool="polen" size={24} />
            <Bar width={wide ? "60%" : "50%"} />
          </View>
        </View>
      );
    case "notices":
      return (
        <View style={styles.rows}>
          {ROWS.filter(({ tool }) => isTool(tool)).map(({ tool, width }) => (
            <View key={tool} style={styles.row}>
              <View style={styles.tile}>
                <ToolLogo tool={tool} size={16} />
              </View>
              <Bar width={width} />
            </View>
          ))}
        </View>
      );
    case "hive-now":
      return (
        <View style={styles.rows}>
          {CHATS.map(({ color, width }) => (
            <View key={color} style={styles.row}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Bar width={width} />
            </View>
          ))}
        </View>
      );
    case "new-chat":
      return (
        <View style={styles.newChat}>
          <View style={styles.newChatTop}>
            <ToolLogo tool="hive" size={28} />
            <View style={styles.pencil}>
              <Pencil size={20} />
            </View>
          </View>
          <Text allowFontScaling={false} style={styles.newChatText}>
            {"Novo chat\nno Hive"}
          </Text>
        </View>
      );
  }
}

function Bar({ width }: { width: `${number}%` }) {
  return (
    <View style={styles.fill}>
      <View style={[styles.bar, { width }]} />
    </View>
  );
}

function Honeycomb({ wide }: { wide: boolean }) {
  const tools = SHOWN_TOOLS.filter((tool) => isTool(tool));
  const [width, height] = wide ? [66, 74] : [48, 54];
  const cell = (tool: ToolId, style?: object): ReactNode => (
    <View key={tool} style={[{ width, height }, styles.centered, style]}>
      <Svg width={width} height={height} viewBox={`0 0 ${CELL.width} ${CELL.height}`} style={StyleSheet.absoluteFill}>
        <Path d={HEXAGON} fill={TOOLS[tool].tone.bottom} />
      </Svg>
      <ToolLogo tool={tool} size={height * 0.5} />
    </View>
  );
  if (wide) {
    return <View style={[styles.middle, styles.line]}>{tools.map((tool) => cell(tool))}</View>;
  }
  const [first, second, third] = tools;
  return (
    <View style={styles.middle}>
      <View style={styles.pair}>
        {first ? cell(first) : null}
        {second ? cell(second) : null}
      </View>
      {third ? cell(third, styles.under) : null}
    </View>
  );
}

function Numbers({ wide }: { wide: boolean }) {
  return (
    <View style={[styles.middle, styles.line, { gap: 18 }]}>
      <View style={styles.centered}>
        <Svg width={72} height={72} viewBox="0 0 72 72">
          <Circle cx={36} cy={36} r={30} stroke={QUIET} strokeWidth={8} fill="none" />
          <Circle
            cx={36}
            cy={36}
            r={30}
            stroke={HONEY}
            strokeWidth={8}
            strokeLinecap="round"
            strokeDasharray="136 200"
            fill="none"
            transform="rotate(-90 36 36)"
          />
        </Svg>
        <View style={styles.inRing}>
          <ToolLogo tool="polen" size={26} />
        </View>
      </View>
      {wide ? (
        <View style={styles.legend}>
          <View style={[styles.bar, { width: "90%", backgroundColor: HONEY }]} />
          <View style={[styles.bar, { width: "70%" }]} />
          <View style={[styles.bar, { width: "80%" }]} />
        </View>
      ) : null}
    </View>
  );
}

export function Pencil({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M4.5 19.5 5.6 15.3 15.9 5a2 2 0 0 1 2.8 0l.3.3a2 2 0 0 1 0 2.8L8.7 18.4Z"
        stroke="#FFFFFF"
        strokeWidth={2}
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

export function LockFace({ widget }: { widget: GuideWidget }) {
  if (widget === "new-chat") {
    return (
      <View style={styles.lockRound}>
        <Pencil size={26} />
      </View>
    );
  }
  return (
    <View style={styles.lockWide}>
      <Text allowFontScaling={false} style={styles.lockTitle}>
        Hive
      </Text>
      <Text allowFontScaling={false} numberOfLines={1} style={styles.lockText}>
        2 esperam você
      </Text>
      <Text allowFontScaling={false} numberOfLines={1} style={styles.lockFaint}>
        3 trabalhando
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  face: { flex: 1, overflow: "hidden" },
  centered: { alignItems: "center", justifyContent: "center" },
  middle: { flex: 1, alignItems: "center", justifyContent: "center" },
  line: { flexDirection: "row", gap: 12 },
  pair: { flexDirection: "row", gap: 4 },
  under: { marginTop: -9 },
  question: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: 104,
    height: 44,
    paddingHorizontal: 10,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  questionWide: { width: 270, height: 52, paddingHorizontal: 16, borderRadius: 26 },
  rows: { flex: 1, justifyContent: "center", gap: 10, paddingHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  tile: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 7,
    backgroundColor: TILE,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
  bar: { height: 9, borderRadius: 5, backgroundColor: QUIET },
  inRing: { position: "absolute" },
  legend: { width: 130, gap: 10 },
  newChat: { flex: 1, justifyContent: "space-between", padding: 14 },
  newChatTop: { flexDirection: "row", justifyContent: "space-between" },
  newChatText: {
    fontFamily: fonts.extrabold,
    fontSize: 15,
    lineHeight: 18,
    color: "#FFF9F4",
  },
  pencil: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: CLAY,
  },
  lockRound: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 30,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  lockWide: { width: 142, height: 60, justifyContent: "center" },
  lockTitle: { fontFamily: fonts.extrabold, fontSize: 13, lineHeight: 18, color: "#FFFFFF" },
  lockText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: "#FFFFFF" },
  lockFaint: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 19,
    color: "rgba(255, 255, 255, 0.76)",
  },
});
