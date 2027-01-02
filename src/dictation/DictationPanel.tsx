import { type Ref, useCallback, useEffect, useState } from "react";
import {
  AppState,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { zumzumToken } from "@/account/zumzum";
import { company } from "@/company/company";
import { Panel, type PanelHandle } from "@/panels/Panel";
import { ActionRow, SettingGroup, TextRow } from "@/settings/SettingRow";
import { colors, fonts } from "@/theme/theme";

import type { DictationState } from "../../modules/dictation";
import { allowDictation, dictation } from "./access";
import { KeyboardGuide } from "./KeyboardGuide";
import { dictationSteps } from "./steps";

const CHECK =
  "M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z";

const LOOK_EVERY = 1000;

const NOTHING: DictationState = {
  microphone: "undetermined",
  keyboard: false,
  openAccess: false,
  signedIn: false,
};

async function bringKey(): Promise<boolean> {
  try {
    allowDictation(await zumzumToken());
    return true;
  } catch {
    return false;
  }
}

type DictationPanelProps = { ref?: Ref<PanelHandle>; onClosed: () => void };

export function DictationPanel({ ref, onClosed }: DictationPanelProps) {
  const insets = useSafeAreaInsets();
  const [state, setState] = useState(() => dictation?.state() ?? NOTHING);
  const [offline, setOffline] = useState(false);
  const steps = dictationSteps(state);
  const ready = steps.every(({ done }) => done);

  const look = useCallback(() => setState(dictation?.state() ?? NOTHING), []);

  const tryAgain = async () => {
    setOffline(false);
    setOffline(!(await bringKey()));
    look();
  };

  useEffect(() => {
    void bringKey().then((brought) => {
      setOffline(!brought);
      look();
    });
    void dictation?.allowMicrophone().then(look);
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        look();
      }
    });
    return () => subscription.remove();
  }, [look]);

  useEffect(() => {
    if (ready) {
      return;
    }
    const timer = setInterval(look, LOOK_EVERY);
    return () => clearInterval(timer);
  }, [look, ready]);

  return (
    <Panel
      ref={ref}
      label="o ditado"
      onClosed={onClosed}
      header={
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={styles.title}>
          Dite em qualquer app
        </Text>
      }
    >
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <SettingGroup title={ready ? "Tudo ligado" : "Nos Ajustes do iPhone"}>
          {steps.map(({ label, detail, done }, index) => (
            <TextRow
              key={label}
              divided={index > 0}
              label={label}
              detail={detail}
              icon={<Mark done={done} number={index + 1} />}
            />
          ))}
          {offline ? (
            <ActionRow
              divided
              label="O ZumZum não respondeu"
              detail={`Confira a internet e a VPN da ${company.name}.`}
              action="Tentar de novo"
              onPress={() => void tryAgain()}
            />
          ) : null}
        </SettingGroup>
        {ready ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={() => void Linking.openSettings()}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Text maxFontSizeMultiplier={1.4} style={styles.buttonText}>
              Abrir os Ajustes
            </Text>
          </Pressable>
        )}
        {state.keyboard ? (
          <SettingGroup title="Experimente">
            <KeyboardGuide />
            <TextInput
              accessibilityLabel="Texto para experimentar o ditado"
              multiline
              placeholder="Toque aqui para abrir o teclado"
              placeholderTextColor={colors.textFaint}
              style={styles.field}
            />
          </SettingGroup>
        ) : null}
      </ScrollView>
    </Panel>
  );
}

function Mark({ done, number }: { done: boolean; number: number }) {
  return (
    <View style={[styles.mark, done && styles.markDone]}>
      {done ? (
        <Svg width={16} height={16} viewBox="0 0 256 256">
          <Path d={CHECK} fill="#10231A" />
        </Svg>
      ) : (
        <Text maxFontSizeMultiplier={1.2} style={styles.number}>
          {number}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    paddingLeft: 4,
    fontFamily: fonts.extrabold,
    fontSize: 24,
    color: colors.text,
  },
  mark: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  markDone: { backgroundColor: "#7CC7A4" },
  number: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  button: {
    minHeight: 52,
    marginTop: 20,
    marginHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 26,
    backgroundColor: colors.text,
  },
  pressed: { opacity: 0.8 },
  buttonText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.background },
  field: {
    minHeight: 112,
    padding: 16,
    textAlignVertical: "top",
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },
});
