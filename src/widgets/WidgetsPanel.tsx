import { type ReactNode, type Ref, useEffect, useMemo, useState } from "react";
import { AppState, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { type HomePlaces, toolsInside } from "@/home/places";
import { Panel, type PanelHandle } from "@/panels/Panel";
import { RoundButton } from "@/panels/RoundButton";
import { ActionRow, SettingGroup, SwitchRow } from "@/settings/SettingRow";
import { colors, fonts } from "@/theme/theme";
import { TOOL_ORDER, type ToolId } from "@/tools/tools";

import { pinnedWidgets } from "../../modules/home-widgets";
import { Choices } from "./Choices";
import {
  type Backdrop,
  type CellStyle,
  defaultLook,
  isWidgetKind,
  type Look,
  readLook,
  WIDGET_ORDER,
  WIDGETS,
  type WidgetKind,
  type WidgetSize,
} from "./look";
import { PolenChoices } from "./PolenChoices";
import { BackdropSample, CellSample } from "./samples";
import { ToolChoices } from "./ToolChoices";
import { WidgetPreview } from "./WidgetPreview";

type Editing = { id: number | null; kind: WidgetKind; look: Look; size: WidgetSize };

const BACKDROP_NAMES: Record<Backdrop, string> = {
  aurora: "Degradê",
  dark: "Escuro",
  glass: "Vidro",
  tool: "Cor do app",
  none: "Sem fundo",
};

const CELL_STYLES: readonly { value: CellStyle; label: string }[] = [
  { value: "color", label: "Coloridos" },
  { value: "light", label: "Claros" },
  { value: "glass", label: "Vidro" },
];

function placedWidgets(): (Editing & { id: number })[] {
  return (pinnedWidgets?.placed() ?? []).flatMap(({ id, kind, look, width, height }) =>
    isWidgetKind(kind)
      ? [{ id, kind, look: readLook(kind, look), size: { width, height } }]
      : [],
  );
}

function fresh(kind: WidgetKind): Editing {
  return { id: null, kind, look: defaultLook(kind), size: WIDGETS[kind].size };
}

type WidgetsPanelProps = {
  ref?: Ref<PanelHandle>;
  target: number | null;
  places: HomePlaces;
  onAskPolen: () => void;
  onClosed: () => void;
};

export function WidgetsPanel({ ref, target, places, onAskPolen, onClosed }: WidgetsPanelProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [placed, setPlaced] = useState(placedWidgets);
  const [asked, setAsked] = useState(false);
  const [refused, setRefused] = useState(false);
  const [editing, setEditing] = useState<Editing>(
    () => placed.find(({ id }) => id === target) ?? fresh("apps"),
  );
  const { id, kind, look, size } = editing;
  const { about, backdrops, name } = WIDGETS[kind];
  const canAdd = useMemo(() => pinnedWidgets?.canAdd() ?? false, []);

  useEffect(() => {
    if (!asked) {
      return;
    }
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        return;
      }
      const now = placedWidgets();
      setAsked(false);
      setPlaced(now);
      setRefused(now.length === placed.length && pinnedWidgets?.inWorkProfile() === true);
    });
    return () => subscription.remove();
  }, [asked, placed.length]);

  const add = () => {
    setRefused(false);
    setAsked(pinnedWidgets?.add(kind, JSON.stringify(look)) ?? false);
  };

  const change = (next: Partial<Look>) => {
    const changed = { ...look, ...next };
    setEditing({ ...editing, look: changed });
    if (id !== null) {
      pinnedWidgets?.saveLook(id, kind, JSON.stringify(changed));
    }
  };

  const everyTool = kind === "apps" ? toolsInside(places) : [...TOOL_ORDER];

  return (
    <Panel
      ref={ref}
      label="os widgets"
      onClosed={onClosed}
      header={
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={styles.title}>
          {id === null ? "Widgets" : name}
        </Text>
      }
    >
      <WidgetPreview kind={kind} look={look} size={size} width={width - 24} />
      {id === null ? (
        <View style={styles.kinds}>
          <Choices
            label="Widget"
            options={WIDGET_ORDER.map((value) => ({ value, label: WIDGETS[value].short }))}
            value={kind}
            onChange={(next) => setEditing(fresh(next))}
          />
        </View>
      ) : null}
      <ScrollView key={kind} style={styles.fill} contentContainerStyle={{ paddingBottom: (id === null ? 0 : insets.bottom) + 24 }}>
        <Text maxFontSizeMultiplier={1.6} style={styles.about}>
          {id === null ? about : "Para mudar o tamanho, segure o widget na tela do celular."}
        </Text>
        {kind === "polen" ? (
          <PolenChoices
            chosen={look.widget}
            onChange={({ id: widget, title }) => change({ widget, title })}
            onAsk={onAskPolen}
          />
        ) : (
          <Group title="Fundo">
            <Choices
              label="Fundo"
              options={backdrops.map((value) => ({
                value,
                label: BACKDROP_NAMES[value],
                sample: <BackdropSample backdrop={value} kind={kind} />,
              }))}
              value={look.backdrop}
              onChange={(backdrop) => change({ backdrop })}
            />
          </Group>
        )}
        {kind === "apps" ? (
          <Group title="Hexágonos">
            <Choices
              label="Hexágonos"
              options={CELL_STYLES.map((option) => ({
                ...option,
                sample: <CellSample cells={option.value} />,
              }))}
              value={look.cells}
              onChange={(cells) => change({ cells })}
            />
          </Group>
        ) : null}
        {kind === "apps" || kind === "notices" ? (
          <SettingGroup title="Apps">
            <SwitchRow
              label={kind === "apps" ? "Os mesmos da tela inicial" : "Avisos de todos os apps"}
              value={look.tools === null}
              onChange={(every) => change({ tools: every ? null : everyTool })}
            />
            {look.tools ? (
              <ToolChoices
                chosen={look.tools}
                ordered={kind === "apps"}
                onChange={(tools: ToolId[]) => change({ tools })}
              />
            ) : null}
          </SettingGroup>
        ) : null}
        {kind === "apps" ? (
          <SettingGroup title="Mostrar">
            <SwitchRow
              label="Nome dos apps"
              value={look.names}
              onChange={(names) => change({ names })}
            />
            <SwitchRow
              divided
              label="Quantidade de avisos"
              value={look.counts}
              onChange={(counts) => change({ counts })}
            />
          </SettingGroup>
        ) : null}
        {id === null && placed.length > 0 ? (
          <SettingGroup title="Na tela do celular">
            {placed.map((widget, index) => (
              <ActionRow
                key={widget.id}
                divided={index > 0}
                label={WIDGETS[widget.kind].name}
                action="Mudar"
                onPress={() => setEditing(widget)}
              />
            ))}
          </SettingGroup>
        ) : null}
      </ScrollView>
      {id === null && refused ? (
        <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.6} style={styles.refused}>
          O widget não apareceu? No perfil de trabalho, o celular só aceita widgets que a empresa
          libera.
        </Text>
      ) : null}
      {id === null ? (
        <View style={[styles.actions, { paddingBottom: insets.bottom + 16 }]}>
          {canAdd ? (
            <RoundButton
              label="Pôr na tela do celular"
              kind="main"
              onPress={add}
            />
          ) : (
            <Text maxFontSizeMultiplier={1.6} style={styles.about}>
              Segure um espaço vazio da tela do celular, toque em Widgets e procure Apiário.
            </Text>
          )}
        </View>
      ) : null}
    </Panel>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.6} style={styles.heading}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { paddingLeft: 4, fontFamily: fonts.extrabold, fontSize: 24, color: colors.text },
  fill: { flex: 1 },
  kinds: { marginTop: 12, paddingBottom: 4 },
  about: {
    marginTop: 8,
    paddingHorizontal: 24,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textMuted,
  },
  refused: {
    paddingTop: 12,
    paddingHorizontal: 24,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 21,
    color: colors.text,
  },
  group: { marginTop: 20 },
  heading: {
    paddingHorizontal: 24,
    paddingBottom: 8,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textMuted,
  },
  actions: { flexDirection: "row", paddingHorizontal: 20, paddingTop: 12 },
});
