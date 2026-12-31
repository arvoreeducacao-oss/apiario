import { useCallback, useEffect, useState } from "react";
import {
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { RecentPage } from "@/data/types";
import { type Point, SLOT_OFFSETS } from "@/honeycomb/geometry";
import { Honeycomb, type WaitingByTool } from "@/honeycomb/Honeycomb";
import type { CellFrame } from "@/honeycomb/HoneycombCell";
import { GearIcon } from "@/panels/icons";
import { RecordChip } from "@/recorder/RecordChip";
import type { RecordingsView } from "@/recorder/recordings";
import { TOOLS, type ToolId } from "@/tools/tools";
import { colors, fonts } from "@/theme/theme";

import { Appear } from "./Appear";
import { Aurora } from "./Aurora";
import { formatToday, greeting, waitingSentence } from "./format";
import { NoticeSpark } from "./NoticeSpark";
import { type HomePlaces, slotOf } from "./places";
import { RecentCard } from "./RecentCard";
import { Ripple } from "./Ripple";
import { RollingNumber } from "./RollingNumber";
import { useNow } from "./useNow";

const DESIGN_WIDTH = 375;
const DESIGN_HEIGHT = 690;
const MAX_UNIT = 1.2;

export type HomeGeometry = { center: Point; unit: number };

export type Notice = { id: number; tool: ToolId };

type HomeScreenProps = {
  covered: boolean;
  active: boolean;
  places: HomePlaces;
  waiting: WaitingByTool | null;
  notice: Notice | null;
  recentPages: RecentPage[];
  onNoticeLanded: (notice: Notice) => void;
  onGeometry?: (geometry: HomeGeometry) => void;
  onOpenTool: (tool: ToolId, frame: CellFrame) => void;
  onOpenPage: (page: RecentPage, frame: CellFrame) => void;
  onSearch: () => void;
  onSettings: () => void;
  onArrange: () => void;
  recordings: RecordingsView;
  onRecord: () => void;
};

export function HomeScreen({
  covered,
  active,
  places,
  waiting,
  notice,
  recentPages,
  onNoticeLanded,
  onGeometry,
  onOpenTool,
  onOpenPage,
  onSearch,
  onSettings,
  onArrange,
  recordings,
  onRecord,
}: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const now = useNow();
  const [honeycomb, setHoneycomb] = useState<{ y: number; height: number } | null>(null);
  const [landed, setLanded] = useState<Notice | null>(null);
  const [pulses, setPulses] = useState<Partial<Record<ToolId, number>>>({});

  const unit = Math.min(
    width / DESIGN_WIDTH,
    (height - insets.top - insets.bottom) / DESIGN_HEIGHT,
    MAX_UNIT,
  );

  const total = waiting
    ? Object.values(waiting).reduce((sum, count) => sum + count, 0)
    : null;
  const sentence = total === null ? greeting(now) : waitingSentence(total);

  const center = honeycomb
    ? { x: width / 2, y: honeycomb.y + honeycomb.height / 2 }
    : null;

  const cellCenter = (tool: ToolId) => {
    const offset = SLOT_OFFSETS[slotOf(places, tool) ?? "center"];
    return center
      ? { x: center.x + offset.x * unit, y: center.y + offset.y * unit }
      : { x: width / 2, y: height / 2 };
  };

  const handleLanded = useCallback(() => {
    if (!notice) {
      return;
    }
    setLanded(notice);
    setPulses((current) => ({
      ...current,
      [notice.tool]: (current[notice.tool] ?? 0) + 1,
    }));
    onNoticeLanded(notice);
  }, [notice, onNoticeLanded]);

  useEffect(() => {
    if (reducedMotion && notice) {
      onNoticeLanded(notice);
    }
  }, [notice, onNoticeLanded, reducedMotion]);

  const handleHoneycombLayout = (event: LayoutChangeEvent) => {
    const { y, height: measured } = event.nativeEvent.layout;
    setHoneycomb({ y, height: measured });
    onGeometry?.({ center: { x: width / 2, y: y + measured / 2 }, unit });
  };

  const titleSize = 32 * unit;
  const titleLine = titleSize * 1.2;
  const titleStyle = {
    fontFamily: fonts.extrabold,
    fontSize: titleSize,
    lineHeight: titleLine,
    letterSpacing: -0.64 * unit,
    color: colors.text,
  };

  return (
    <View style={styles.root}>
      <Aurora active={active} />
      {center && !covered && !reducedMotion ? (
        <Ripple center={center} color={colors.accentTop} delay={140} />
      ) : null}
      {landed && !reducedMotion ? (
        <Ripple
          key={landed.id}
          center={cellCenter(landed.tool)}
          color={TOOLS[landed.tool].tone.trace}
        />
      ) : null}
      <Appear
        shown={!covered}
        style={[styles.header, { paddingTop: insets.top + 26 * unit }]}
      >
        <View style={styles.top}>
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.date, { fontSize: 14 * unit }]}
          >
            {formatToday(now)}
          </Text>
          <View style={styles.actions}>
            <RecordChip recordings={recordings} onPress={onRecord} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Configurações"
              onPress={onSettings}
              style={({ pressed }) => [styles.settings, pressed && styles.pressed]}
            >
              <GearIcon size={24} color={colors.text} />
            </Pressable>
          </View>
        </View>
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={sentence}
          accessibilityLiveRegion="polite"
          style={styles.title}
        >
          {total === null || total === 0 ? (
            <Text allowFontScaling={false} style={titleStyle}>
              {sentence}
            </Text>
          ) : (
            <>
              <RollingNumber
                key={covered ? "covered" : "shown"}
                value={total}
                lineHeight={titleLine}
                textStyle={titleStyle}
              />
              <Text allowFontScaling={false} style={titleStyle}>
                {" esperando você"}
              </Text>
            </>
          )}
        </View>
      </Appear>
      <View
        onLayout={handleHoneycombLayout}
        style={{ marginTop: 40 * unit, marginBottom: 44 * unit }}
      >
        <Honeycomb
          shown={!covered}
          unit={unit}
          places={places}
          waiting={waiting}
          pulses={pulses}
          onOpenTool={onOpenTool}
          onSearch={onSearch}
          onArrange={onArrange}
        />
      </View>
      <View style={styles.recents}>
        {covered ? null : (
          <RecentCard
            pages={recentPages}
            now={now}
            unit={unit}
            bottom={insets.bottom}
            onOpen={onOpenPage}
          />
        )}
      </View>
      {notice && notice.id !== landed?.id && center && !reducedMotion ? (
        <NoticeSpark
          key={notice.id}
          from={{ x: width * 0.78, y: insets.top }}
          to={cellCenter(notice.tool)}
          color={TOOLS[notice.tool].tone.trace}
          onLanded={handleLanded}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 20 },
  date: { fontFamily: fonts.medium, color: colors.textMuted },
  title: { flexDirection: "row", marginTop: 4 },
  recents: { flex: 1 },
  top: {
    height: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  actions: { flexDirection: "row", alignItems: "center" },
  settings: {
    width: 48,
    height: 48,
    marginRight: -10,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.12)" },
});
