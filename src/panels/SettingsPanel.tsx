import Constants from "expo-constants";
import { type Ref, useRef, useState } from "react";
import { Linking, ScrollView, type ScrollViewInstance, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAccount } from "@/account/AccountProvider";
import { tryCall } from "@/calls/calls";
import { company } from "@/company/company";
import { describePlaces } from "@/home/places";
import { startChange } from "@/lock/lock";
import { type NoticeProblem, useNotices } from "@/notices/NoticesProvider";
import type { ChangePreferences, Preferences } from "@/settings/preferences";
import { ActionRow, PersonRow, SettingGroup, SwitchRow } from "@/settings/SettingRow";
import { colors, fonts } from "@/theme/theme";
import { ToolIcon } from "@/tools/ToolIcon";
import { TOOLS, TOOL_ORDER } from "@/tools/tools";

import { hiveCalls } from "../../modules/hive-replies/calls";
import { Panel, type PanelHandle } from "./Panel";
import { SignOut, type SignOutStep } from "./SignOut";

const APP_NAME = "Apiário";
const APP_VERSION = Constants.expoConfig?.version ?? "";

type Trial = "idle" | "coming" | "deaf";

const TRIALS: Record<Trial, string> = {
  idle: "Um chat pode ligar para você. Faça um teste, e o app pede o microfone.",
  coming: "Tocando em instantes. Pode bloquear a tela.",
  deaf: "Toca em instantes, mas o app não pode ouvir você. Libere o microfone e a fala nos ajustes do celular.",
};

const PROBLEMS: Partial<Record<NoticeProblem, { label: string; detail: string }>> = {
  "sign-in": {
    label: "Sua conta não entrou",
    detail: `Escolha a conta da ${company.name} para receber avisos.`,
  },
  link: {
    label: "Este celular ainda não recebe avisos",
    detail: `Confira a internet e a VPN da ${company.name}.`,
  },
};

type SettingsPanelProps = {
  ref?: Ref<PanelHandle>;
  preferences: Preferences;
  recentCount: number;
  hiveAddress: string | null;
  demo: boolean;
  onLeaveDemo: () => void;
  onPreferences: ChangePreferences;
  onForgetPages: () => void;
  onDisconnectHive: () => void;
  onSignOut: () => Promise<void>;
  onArrange: () => void;
  onWidgets?: (() => void) | undefined;
  onDictation?: (() => void) | undefined;
  onClosed: () => void;
};

export function SettingsPanel({
  ref,
  preferences,
  recentCount,
  hiveAddress,
  demo,
  onLeaveDemo,
  onPreferences,
  onForgetPages,
  onDisconnectHive,
  onSignOut,
  onArrange,
  onWidgets,
  onDictation,
  onClosed,
}: SettingsPanelProps) {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const notices = useNotices();
  const account = useAccount();
  const [signOut, setSignOut] = useState<SignOutStep>("idle");
  const [trial, setTrial] = useState<Trial>("idle");
  const problem = notices.problem ? PROBLEMS[notices.problem] : undefined;

  const callMe = async () => {
    setTrial("coming");
    const hears = await tryCall().catch(() => false);
    setTrial(hears ? "coming" : "deaf");
  };

  const leave = async () => {
    setSignOut("leaving");
    await notices.leave();
    await Promise.all([account.signOut(), onSignOut()]);
    setSignOut("done");
  };

  return (
    <Panel
      ref={ref}
      label="as configurações"
      onClosed={onClosed}
      header={
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={styles.title}>
          Configurações
        </Text>
      }
    >
      <ScrollView
        ref={scroll}
        onContentSizeChange={() => {
          if (signOut === "asking") {
            scroll.current?.scrollToEnd({ animated: true });
          }
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        {demo ? (
          <SettingGroup title="Demonstração">
            <ActionRow
              label="Dados inventados"
              detail="Saia para entrar com a conta da empresa."
              action="Sair"
              onPress={onLeaveDemo}
            />
          </SettingGroup>
        ) : null}
        {account.person ? (
          <SettingGroup title="Conta">
            <PersonRow person={account.person} />
          </SettingGroup>
        ) : null}
        <SettingGroup title="Segurança">
          <ActionRow
            label="PIN do Apiário"
            detail="Pedido toda vez que o app abre"
            action="Mudar"
            onPress={startChange}
          />
        </SettingGroup>
        <SettingGroup title="Tela inicial">
          <ActionRow
            label="Apps e ordem"
            detail={describePlaces(preferences.home)}
            action="Mudar"
            onPress={onArrange}
          />
          {onWidgets ? (
            <ActionRow
              divided
              label="Widgets"
              detail="Apps, avisos e gravação direto na tela do celular"
              action="Abrir"
              onPress={onWidgets}
            />
          ) : null}
          {onDictation ? (
            <ActionRow
              divided
              label="Ditado"
              detail={`Um teclado que escreve o que você fala, pelo ${TOOLS.zumzum.name}`}
              action="Abrir"
              onPress={onDictation}
            />
          ) : null}
        </SettingGroup>
        {demo ? null : (
          <SettingGroup title="Avisos">
            {notices.permission === "blocked" ? (
              <ActionRow
                label="Avisos bloqueados"
                detail="Libere os avisos deste app nos ajustes do celular."
                action="Abrir ajustes"
                onPress={() => Linking.openSettings()}
              />
            ) : (
              <SwitchRow
                label="Receber avisos"
                value={notices.on}
                onChange={notices.turn}
              />
            )}
            {problem ? (
              <ActionRow
                divided
                label={problem.label}
                detail={problem.detail}
                action="Tentar de novo"
                onPress={notices.retry}
              />
            ) : null}
            {TOOL_ORDER.map((tool) => (
              <SwitchRow
                key={tool}
                divided
                label={TOOLS[tool].name}
                icon={<ToolIcon tool={tool} size={32} />}
                detail={
                  notices.problem === tool
                    ? `A escolha não foi salva. Confira a internet e a VPN da ${company.name}.`
                    : undefined
                }
                disabled={!notices.on}
                value={notices.on && preferences.noticesByTool[tool]}
                onChange={(value) => notices.choose(tool, value)}
              />
            ))}
            {hiveCalls && hiveAddress ? (
              <ActionRow
                divided
                label="Ligações do Hive"
                detail={TRIALS[trial]}
                action="Testar"
                onPress={() => void callMe()}
              />
            ) : null}
          </SettingGroup>
        )}
        <SettingGroup title="Geral">
          <SwitchRow
            label="Vibrar ao tocar"
            value={preferences.vibration}
            onChange={(vibration) => onPreferences((current) => ({ ...current, vibration }))}
          />
          {recentCount > 0 && !demo ? (
            <ActionRow
              divided
              label="Páginas abertas"
              detail={
                recentCount === 1
                  ? "1 página guardada neste celular"
                  : `${recentCount} páginas guardadas neste celular`
              }
              action="Apagar"
              onPress={onForgetPages}
            />
          ) : null}
          {hiveAddress ? (
            <ActionRow
              divided
              label="Seu Hive"
              detail={new URL(hiveAddress).host}
              action="Desconectar"
              onPress={onDisconnectHive}
            />
          ) : null}
          <ActionRow
            divided
            label="Privacidade"
            detail="Quais dados o app usa e como apagar"
            action="Abrir"
            onPress={() => void Linking.openURL(company.privacyPage).catch(() => undefined)}
          />
        </SettingGroup>
        {demo ? null : <SignOut step={signOut} onStep={setSignOut} onLeave={leave} />}
        <Text maxFontSizeMultiplier={1.6} style={styles.version}>
          {`${APP_NAME} ${APP_VERSION}`}
        </Text>
      </ScrollView>
    </Panel>
  );
}

const styles = StyleSheet.create({
  title: {
    paddingLeft: 4,
    fontFamily: fonts.extrabold,
    fontSize: 24,
    color: colors.text,
  },
  version: {
    marginTop: 16,
    textAlign: "center",
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textFaint,
  },
});
