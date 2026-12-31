import type { Ref } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Panel, type PanelHandle } from "@/panels/Panel";
import { SettingGroup, TextRow } from "@/settings/SettingRow";
import { colors, fonts } from "@/theme/theme";

import { WIDGET_ORDER, WIDGETS } from "./look";

const ADD_STEPS = [
  "Segure um espaço vazio da tela de início.",
  "Toque em Editar e em Adicionar Widget.",
  "Procure Apiário e escolha o widget e o tamanho.",
];

const LOCK_STEPS = [
  "Segure a tela bloqueada e toque em Personalizar.",
  "Toque na área abaixo da hora e procure Apiário.",
  "Escolha Hive agora ou Novo chat no Hive.",
];

const LIVE_STEPS = [
  "Conecte o seu Hive ao Apiário. A atividade aparece sozinha quando um chat aberto na tela do computador começa a trabalhar ou espera você.",
  "Na primeira vez, toque em Permitir na tela bloqueada.",
  "A tela bloqueada mostra o nome do chat e o que ele está fazendo. Na ilha, segure para ver o mesmo. Se você tirar a atividade da tela, ela só volta depois que os seus chats pararem.",
];

const CHANGE_STEPS = [
  "Segure o widget na tela de início.",
  "Toque em Editar Widget e escolha as cores, os apps e o que aparece. No widget Pólen, escolha qual dos seus ele mostra.",
];

const IPHONE_WIDGETS = [
  ...WIDGET_ORDER.map((kind) => WIDGETS[kind]),
  {
    name: "Hive agora",
    about:
      "Mostra os chats abertos na tela do seu computador, na mesma ordem, e primeiro quem espera você. Um toque abre o chat.",
  },
  {
    name: "Novo chat no Hive",
    about: "Abre um chat novo, falando ou escrevendo. Também entra na Central de Controle.",
  },
];

type WidgetsGuideProps = { ref?: Ref<PanelHandle>; onClosed: () => void };

export function WidgetsGuide({ ref, onClosed }: WidgetsGuideProps) {
  const insets = useSafeAreaInsets();

  return (
    <Panel
      ref={ref}
      label="os widgets"
      onClosed={onClosed}
      header={
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={styles.title}>
          Widgets
        </Text>
      }
    >
      <ScrollView style={styles.fill} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <Steps title="Pôr na tela de início" steps={ADD_STEPS} />
        <Steps title="Pôr na tela bloqueada" steps={LOCK_STEPS} />
        <Steps title="Acompanhar ao vivo" steps={LIVE_STEPS} />
        <Steps title="Mudar o visual" steps={CHANGE_STEPS} />
        <SettingGroup title="Os widgets">
          {IPHONE_WIDGETS.map(({ name, about }, index) => (
            <TextRow key={name} divided={index > 0} label={name} detail={about} />
          ))}
        </SettingGroup>
      </ScrollView>
    </Panel>
  );
}

function Steps({ title, steps }: { title: string; steps: readonly string[] }) {
  return (
    <SettingGroup title={title}>
      {steps.map((step, index) => (
        <TextRow
          key={step}
          divided={index > 0}
          icon={
            <View style={styles.number}>
              <Text maxFontSizeMultiplier={1.2} style={styles.numberText}>
                {index + 1}
              </Text>
            </View>
          }
          label={step}
        />
      ))}
    </SettingGroup>
  );
}

const styles = StyleSheet.create({
  title: { paddingLeft: 4, fontFamily: fonts.extrabold, fontSize: 24, color: colors.text },
  fill: { flex: 1 },
  number: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  numberText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});
