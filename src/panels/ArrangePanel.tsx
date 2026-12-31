import { type Ref, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { vibrateSelection } from "@/feedback/haptics";
import {
  DEFAULT_PLACES,
  type HomePlaces,
  PLACE_SLOTS,
  type Choice,
  isDefault,
  isSamePick,
  takeOut,
  toolAt,
  toolsOutside,
  trade,
} from "@/home/places";
import { CELL, HONEYCOMB, SLOT_OFFSETS } from "@/honeycomb/geometry";
import { HexagonShape } from "@/honeycomb/HexagonShape";
import { PlusIcon } from "@/honeycomb/PlusIcon";
import { SearchIcon } from "@/honeycomb/SearchIcon";
import { SettingGroup } from "@/settings/SettingRow";
import { colors, fonts } from "@/theme/theme";
import { ToolIcon } from "@/tools/ToolIcon";
import { TOOLS, type ToolId } from "@/tools/tools";

import { Panel, type PanelHandle } from "./Panel";
import { EmptyPlace, ToolPlace } from "./PlaceCell";

const MAX_UNIT = 1.1;
const SIDE = 20;

function hintFor(places: HomePlaces, picked: Choice | null): string {
  if (!picked) {
    return "Toque em um app e depois no novo lugar.";
  }
  if ("tool" in picked) {
    return "Toque no app que vai sair.";
  }
  return toolAt(places, picked)
    ? "Toque no novo lugar deste app."
    : "Toque no app que vem para este lugar.";
}

type ArrangePanelProps = {
  ref?: Ref<PanelHandle>;
  places: HomePlaces;
  onPlaces: (places: HomePlaces) => void;
  onClosed: () => void;
};

export function ArrangePanel({ ref, places, onPlaces, onClosed }: ArrangePanelProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [picked, setPicked] = useState<Choice | null>(null);
  const unit = Math.min((width - SIDE * 2) / HONEYCOMB.width, MAX_UNIT);
  const outside = toolsOutside(places);
  const pickedPlace = picked && "place" in picked ? picked.place : null;
  const canTakeOut = pickedPlace !== null && places[pickedPlace] !== null;

  const change = (next: HomePlaces) => {
    setPicked(null);
    onPlaces(next);
  };

  const pick = (choice: Choice) => {
    vibrateSelection();
    if (isSamePick(picked, choice)) {
      setPicked(null);
      return;
    }
    if (picked && !("tool" in picked && "tool" in choice)) {
      change(trade(places, picked, choice));
      return;
    }
    const empty = places.indexOf(null);
    if ("tool" in choice && empty >= 0) {
      change(trade(places, choice, { place: empty }));
      return;
    }
    setPicked(choice);
  };

  return (
    <Panel
      ref={ref}
      label="os apps da tela inicial"
      onClosed={onClosed}
      header={
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={styles.title}>
          Tela inicial
        </Text>
      }
    >
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <Text
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={1.6}
          style={styles.hint}
        >
          {hintFor(places, picked)}
        </Text>
        <View style={{ height: HONEYCOMB.height * unit }}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={[
              styles.search,
              {
                width: CELL.width * unit,
                height: CELL.height * unit,
                marginLeft: (-CELL.width * unit) / 2,
                marginTop: (-CELL.height * unit) / 2,
              },
            ]}
          >
            <HexagonShape
              id="place-search"
              top={colors.accentTop}
              bottom={colors.accentBottom}
            />
            <SearchIcon size={26 * unit} color={colors.onAccent} />
          </View>
          {PLACE_SLOTS.map((slot, index) => {
            const tool = places[index];
            const place = {
              number: index + 1,
              total: PLACE_SLOTS.length,
              offset: SLOT_OFFSETS[slot],
              unit,
              picked: isSamePick(picked, { place: index }),
              onPress: () => pick({ place: index }),
            };
            return tool ? (
              <ToolPlace key={tool} tool={tool} {...place} />
            ) : (
              <EmptyPlace key={slot} {...place} />
            );
          })}
        </View>
        <View style={styles.actions}>
          {canTakeOut ? (
            <TextButton
              label="Tirar da tela inicial"
              onPress={() => change(takeOut(places, pickedPlace))}
            />
          ) : isDefault(places) ? null : (
            <TextButton label="Voltar ao padrão" onPress={() => change(DEFAULT_PLACES)} />
          )}
        </View>
        {outside.length > 0 ? (
          <SettingGroup title="Fora da tela inicial">
            {outside.map((tool, index) => (
              <OutsideRow
                key={tool}
                tool={tool}
                divided={index > 0}
                picked={isSamePick(picked, { tool })}
                onPress={() => pick({ tool })}
              />
            ))}
          </SettingGroup>
        ) : null}
      </ScrollView>
    </Panel>
  );
}

function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <Text maxFontSizeMultiplier={1.4} style={styles.actionText}>
        {label}
      </Text>
    </Pressable>
  );
}

type OutsideRowProps = {
  tool: ToolId;
  divided: boolean;
  picked: boolean;
  onPress: () => void;
};

function OutsideRow({ tool, divided, picked, onPress }: OutsideRowProps) {
  const { name } = TOOLS[tool];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Pôr na tela inicial: ${name}`}
      accessibilityState={{ selected: picked }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        divided && styles.divided,
        (pressed || picked) && styles.pressed,
      ]}
    >
      <ToolIcon tool={tool} size={36} />
      <Text maxFontSizeMultiplier={1.6} style={styles.name}>
        {name}
      </Text>
      {picked ? (
        <Text maxFontSizeMultiplier={1.4} style={styles.chosen}>
          Escolhido
        </Text>
      ) : (
        <PlusIcon size={20} color={colors.text} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: {
    paddingLeft: 4,
    fontFamily: fonts.extrabold,
    fontSize: 24,
    color: colors.text,
  },
  hint: {
    paddingBottom: 16,
    paddingHorizontal: 20,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
    color: colors.textMuted,
  },
  search: {
    position: "absolute",
    left: "50%",
    top: "50%",
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.45,
  },
  actions: { height: 60, alignItems: "center", justifyContent: "flex-end" },
  action: {
    minHeight: 44,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  actionText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 60,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  divided: { borderTopWidth: 1, borderTopColor: "rgba(255, 255, 255, 0.08)" },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.16)" },
  name: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  chosen: { fontFamily: fonts.semibold, fontSize: 14, color: colors.accentTop },
});
