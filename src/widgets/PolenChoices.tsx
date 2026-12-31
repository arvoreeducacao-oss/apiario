import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { vibrateSelection } from "@/feedback/haptics";
import { CheckIcon } from "@/panels/icons";
import { ActionRow, SettingGroup, TextRow } from "@/settings/SettingRow";
import { colors, fonts } from "@/theme/theme";

import type { KeptWidget } from "../../modules/home-widgets";
import { readWidgets } from "./widgetPhone";

type PolenChoicesProps = {
  chosen: string | null;
  onChange: (widget: KeptWidget) => void;
  onAsk: () => void;
};

export function PolenChoices({ chosen, onChange, onAsk }: PolenChoicesProps) {
  const [widgets, setWidgets] = useState<KeptWidget[] | "reading" | "failed">("reading");
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    let current = true;
    readWidgets().then(
      (found) => current && setWidgets([...found].reverse()),
      () => current && setWidgets("failed"),
    );
    return () => {
      current = false;
    };
  }, [turn]);

  const again = () => {
    setWidgets("reading");
    setTurn((last) => last + 1);
  };

  if (widgets === "reading") {
    return (
      <SettingGroup title="Seus widgets">
        <TextRow label="Procurando os seus widgets" />
      </SettingGroup>
    );
  }
  if (widgets === "failed") {
    return (
      <SettingGroup title="Seus widgets">
        <ActionRow label="Não deu para ver os seus widgets" action="Tentar de novo" onPress={again} />
      </SettingGroup>
    );
  }
  if (widgets.length === 0) {
    return (
      <SettingGroup title="Seus widgets">
        <ActionRow label="Você ainda não pediu nenhum" action="Pedir ao Pólen" onPress={onAsk} />
      </SettingGroup>
    );
  }
  const shown = chosen ?? widgets[0]?.id;
  return (
    <SettingGroup title="Seus widgets">
      <View accessibilityRole="radiogroup">
        {widgets.map((widget, index) => {
          const picked = widget.id === shown;
          return (
            <Pressable
              key={widget.id}
              accessibilityRole="radio"
              accessibilityLabel={widget.title}
              accessibilityState={{ checked: picked }}
              onPress={() => {
                vibrateSelection();
                onChange(widget);
              }}
              style={({ pressed }) => [
                styles.row,
                index > 0 && styles.divided,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.dot, picked && styles.dotOn]}>
                {picked ? <CheckIcon size={16} color={colors.onAccent} /> : null}
              </View>
              <Text numberOfLines={2} maxFontSizeMultiplier={1.6} style={styles.title}>
                {widget.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SettingGroup>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  divided: { borderTopWidth: 1, borderTopColor: "rgba(255, 255, 255, 0.08)" },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.1)" },
  dot: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "rgba(255, 249, 244, 0.45)",
  },
  dotOn: { borderColor: colors.accent, backgroundColor: colors.accent },
  title: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
});
