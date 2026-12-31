import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/theme";

import type { DemoAnswer, DemoRow, DemoState } from "./content";

const TONES = {
  waiting: colors.accentTop,
  working: "#A9C7FF",
  done: "#9BD8A4",
} as const satisfies Record<DemoState["tone"], string>;

type DemoListProps = {
  title?: string | undefined;
  rows: readonly DemoRow[];
  answers: Readonly<Record<string, DemoAnswer>>;
  onOpen: (screen: string) => void;
};

export function DemoList({ title, rows, answers, onOpen }: DemoListProps) {
  return (
    <View style={styles.group}>
      {title ? (
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.6} style={styles.heading}>
          {title}
        </Text>
      ) : null}
      <View style={styles.card}>
        {rows.map((row, index) => {
          const { opens } = row;
          const state = (opens ? answers[opens]?.state : undefined) ?? row.state;
          const divided = index > 0 && styles.divided;
          const content = <RowContent row={row} state={state} />;
          return opens ? (
            <Pressable
              key={row.title}
              accessibilityRole="button"
              onPress={() => onOpen(opens)}
              style={({ pressed }) => [styles.row, divided, pressed && styles.pressed]}
            >
              {content}
            </Pressable>
          ) : (
            <View key={row.title} accessible style={[styles.row, divided]}>
              {content}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function RowContent({ row, state }: { row: DemoRow; state: DemoState | undefined }) {
  return (
    <>
      <View style={styles.texts}>
        <Text maxFontSizeMultiplier={1.6} style={styles.title}>
          {row.title}
        </Text>
        {row.detail ? (
          <Text maxFontSizeMultiplier={1.6} style={styles.detail}>
            {row.detail}
          </Text>
        ) : null}
      </View>
      {state ? (
        <View style={styles.state}>
          <View style={[styles.dot, { backgroundColor: TONES[state.tone] }]} />
          <Text maxFontSizeMultiplier={1.4} style={styles.stateText}>
            {state.label}
          </Text>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  heading: {
    paddingHorizontal: 12,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textMuted,
  },
  card: {
    overflow: "hidden",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 60,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  divided: { borderTopWidth: 1, borderTopColor: "rgba(255, 255, 255, 0.08)" },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.08)" },
  texts: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21, color: colors.text },
  detail: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: colors.textMuted },
  state: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  stateText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
});
