import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";

import { hasOwnName } from "@/data/recents";
import type { RecentPage } from "@/data/types";
import type { CellFrame } from "@/honeycomb/HoneycombCell";
import { ToolIcon } from "@/tools/ToolIcon";
import { TOOLS } from "@/tools/tools";
import { colors, fonts } from "@/theme/theme";

import { formatVisit } from "./format";
const ROW_HEIGHT = 58;
const CORNER = 24;

const detailOf = (page: RecentPage) =>
  hasOwnName(page) ? TOOLS[page.tool].name : "Última tela aberta";

type RecentCardProps = {
  pages: RecentPage[];
  now: Date;
  unit: number;
  bottom: number;
  onOpen: (page: RecentPage, frame: CellFrame) => void;
};

export function RecentCard({ pages, now, unit, bottom, onOpen }: RecentCardProps) {
  const reducedMotion = useReducedMotion();
  if (pages.length === 0) {
    return null;
  }
  const row = ROW_HEIGHT * unit;
  const corner = CORNER * unit;
  return (
    <Animated.View
      entering={
        reducedMotion ? undefined : FadeInDown.delay(280).springify().damping(18).stiffness(140).mass(1)
      }
      style={[styles.card, { borderRadius: corner, marginBottom: -corner }]}
    >
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.3}
        style={[styles.heading, { fontSize: 13 * unit, paddingTop: 14 * unit }]}
      >
        Continue de onde parou
      </Text>
      <ScrollView
        alwaysBounceVertical={false}
        contentContainerStyle={{ paddingBottom: bottom + corner + 12 * unit }}
        style={styles.list}
      >
        {pages.map((page, index) => (
          <Pressable
            key={`${page.tool}-${page.url}`}
            accessibilityRole="button"
            accessibilityLabel={`${page.title}, ${detailOf(page)}`}
            onPress={(event) => {
              const { pageX, pageY } = event.nativeEvent;
              const size = 34 * unit;
              onOpen(page, {
                x: pageX - size / 2,
                y: pageY - size / 2,
                width: size,
                height: size,
              });
            }}
            style={({ pressed }) => [
              styles.row,
              { minHeight: row },
              index > 0 && styles.divided,
              pressed && styles.pressed,
            ]}
          >
            <ToolIcon tool={page.tool} size={34 * unit} />
            <View style={styles.text}>
              <Text
                maxFontSizeMultiplier={1.3}
                numberOfLines={1}
                style={[styles.title, { fontSize: 15 * unit }]}
              >
                {page.title}
              </Text>
              <Text
                maxFontSizeMultiplier={1.3}
                numberOfLines={1}
                style={[styles.tool, { fontSize: 12.5 * unit }]}
              >
                {detailOf(page)}
              </Text>
            </View>
            <Text
              maxFontSizeMultiplier={1.3}
              style={[styles.time, { fontSize: 12.5 * unit }]}
            >
              {formatVisit(new Date(page.visitedAt), now)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    marginHorizontal: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  heading: {
    paddingHorizontal: 18,
    paddingBottom: 4,
    fontFamily: fonts.semibold,
    color: colors.textMuted,
  },
  list: { flex: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
  },
  divided: { borderTopWidth: 1, borderTopColor: "rgba(255, 255, 255, 0.08)" },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.08)" },
  text: { flex: 1 },
  title: { fontFamily: fonts.semibold, color: colors.text },
  tool: { fontFamily: fonts.medium, color: colors.textFaint },
  time: { fontFamily: fonts.medium, color: colors.textFaint },
});
