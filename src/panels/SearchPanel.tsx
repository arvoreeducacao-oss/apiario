import { type Ref, useEffect, useMemo, useRef, useState } from "react";
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { searchEverything } from "@/data/recents";
import type { RecentPage } from "@/data/types";
import { formatVisit } from "@/home/format";
import type { WaitingByTool } from "@/honeycomb/Honeycomb";
import type { CellFrame } from "@/honeycomb/HoneycombCell";
import { SearchIcon } from "@/honeycomb/SearchIcon";
import { colors, fonts } from "@/theme/theme";
import { TOOLS, type ToolId } from "@/tools/tools";

import { PageRow } from "./PageRow";
import { Panel, type PanelHandle } from "./Panel";

const FOCUS_DELAY_MS = 260;

type SearchPanelProps = {
  ref?: Ref<PanelHandle>;
  pages: readonly RecentPage[];
  waiting: WaitingByTool | null;
  keyboard: number;
  onOpenTool: (tool: ToolId, frame: CellFrame) => void;
  onOpenPage: (page: RecentPage, frame: CellFrame) => void;
  onArrange: () => void;
  onClosed: () => void;
};

export function SearchPanel({
  ref,
  pages,
  waiting,
  keyboard,
  onOpenTool,
  onOpenPage,
  onArrange,
  onClosed,
}: SearchPanelProps) {
  const insets = useSafeAreaInsets();
  const input = useRef<TextInputInstance>(null);
  const [query, setQuery] = useState("");
  const [now] = useState(() => new Date());
  const results = useMemo(() => searchEverything(query, pages), [pages, query]);
  const nothing = results.tools.length === 0 && results.pages.length === 0;

  useEffect(() => {
    const timer = setTimeout(() => input.current?.focus(), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const openFirst = () => {
    const frame = { x: 28, y: 160, width: 40, height: 40 };
    const [tool] = results.tools;
    const [page] = results.pages;
    if (!query.trim()) {
      return;
    }
    if (tool) {
      onOpenTool(tool, frame);
    } else if (page) {
      onOpenPage(page, frame);
    }
  };

  return (
    <Panel
      ref={ref}
      label="a busca"
      onClosed={onClosed}
      header={
        <View style={styles.field}>
          <SearchIcon size={20} color={colors.textMuted} />
          <TextInput
            ref={input}
            accessibilityLabel="Buscar"
            autoCapitalize="none"
            autoCorrect={false}
            maxFontSizeMultiplier={1.4}
            onChangeText={setQuery}
            onSubmitEditing={openFirst}
            placeholder="Ferramenta ou página"
            placeholderTextColor={colors.textFaint}
            returnKeyType="go"
            selectionColor={colors.accent}
            style={styles.input}
            submitBehavior="submit"
            value={query}
          />
        </View>
      }
    >
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingBottom: Math.max(keyboard, insets.bottom) + 24 }}
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={Keyboard.dismiss}
      >
        {results.tools.length > 0 ? (
          <View style={styles.top}>
            <Text accessibilityRole="header" style={styles.topHeading}>
              Ferramentas
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Organizar os apps da tela inicial"
              onPress={() => {
                Keyboard.dismiss();
                onArrange();
              }}
              style={({ pressed }) => [styles.arrange, pressed && styles.pressed]}
            >
              <Text maxFontSizeMultiplier={1.4} style={styles.arrangeText}>
                Organizar
              </Text>
            </Pressable>
          </View>
        ) : null}
        {results.tools.map((tool) => (
          <PageRow
            key={tool}
            tool={tool}
            title={TOOLS[tool].name}
            detail={waiting?.[tool] ? `${waiting[tool]} esperando você` : undefined}
            onPress={(frame) => onOpenTool(tool, frame)}
          />
        ))}
        {results.pages.length > 0 ? (
          <Text accessibilityRole="header" style={styles.heading}>
            Páginas que você abriu
          </Text>
        ) : null}
        {results.pages.map((page) => (
          <PageRow
            key={`${page.tool}-${page.url}`}
            tool={page.tool}
            title={page.title}
            detail={TOOLS[page.tool].name}
            time={formatVisit(new Date(page.visitedAt), now)}
            onPress={(frame) => onOpenPage(page, frame)}
          />
        ))}
        {nothing ? (
          <Text accessibilityLiveRegion="polite" style={styles.nothing}>
            {`Nenhuma ferramenta nem página aberta neste celular com “${query.trim()}”.`}
          </Text>
        ) : null}
      </ScrollView>
    </Panel>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    height: 48,
    padding: 0,
    fontFamily: fonts.medium,
    fontSize: 17,
    color: colors.text,
  },
  heading: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 6,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textMuted,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingRight: 12,
  },
  topHeading: {
    paddingHorizontal: 20,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textMuted,
  },
  arrange: {
    minHeight: 44,
    paddingHorizontal: 12,
    justifyContent: "center",
    borderRadius: 22,
  },
  arrangeText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.accentTop },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.1)" },
  nothing: {
    paddingHorizontal: 32,
    paddingTop: 48,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
    color: colors.textMuted,
  },
});
