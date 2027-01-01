import { type Ref, useEffect, useEffectEvent, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAccount } from "@/account/AccountProvider";
import { vibrateDone, vibrateHold } from "@/feedback/haptics";
import { Panel, type PanelHandle } from "@/panels/Panel";
import { RoundButton } from "@/panels/RoundButton";
import { ActionRow, SettingGroup } from "@/settings/SettingRow";
import { colors, fonts } from "@/theme/theme";

import { PulsingCell } from "./PulsingCell";
import { askDiscard, startAsPerson } from "./questions";
import {
  pauseRecording,
  type RecordedMeeting,
  resumeRecording,
  retryRecording,
  type RecordingsView,
  type StoredRecording,
  stopRecording,
} from "./recordings";
import { formatElapsed, sayElapsed } from "./time";
import { isRecording, useElapsed } from "./useRecordings";

type Problem = { text: string; action?: { label: string; run: () => void } };

const PROBLEMS = {
  unsupported: { text: "Este celular é antigo demais para gravar. É preciso o Android 10 ou mais novo." },
  "not-allowed": {
    text: "O app não pode usar o microfone. Libere nos ajustes do celular.",
    action: { label: "Abrir ajustes", run: () => void Linking.openSettings() },
  },
  "no-key": { text: "Abra o ZumZum no computador uma vez. Ele cria a chave que protege as suas gravações." },
  offline: { text: "Sem conexão com o ZumZum. Confira a internet e tente de novo." },
  "signed-out": { text: "Entre com o Google da empresa para gravar no ZumZum." },
  failed: { text: "A gravação não começou. Tente de novo." },
} as const satisfies Record<string, Problem>;

const RESTING = { recordedMs: 0, runningSince: null };

type RecordPanelProps = {
  ref?: Ref<PanelHandle>;
  recordings: RecordingsView;
  startNow: boolean;
  meeting?: RecordedMeeting;
  onOpenMeeting: (path: string) => void;
  onClosed: () => void;
};

export function RecordPanel({
  ref,
  recordings,
  startNow,
  meeting: asked,
  onOpenMeeting,
  onClosed,
}: RecordPanelProps) {
  const insets = useSafeAreaInsets();
  const account = useAccount();
  const [busy, setBusy] = useState(startNow && !isRecording(recordings));
  const [problem, setProblem] = useState<Problem | null>(null);
  const [meeting, setMeeting] = useState(asked);
  const { status, waiting, offline, delivered } = recordings;
  const active = isRecording(recordings);
  const paused = status?.state === "paused";
  const time = useElapsed(active && status ? status : RESTING);
  const refused = waiting.filter(({ refused: reason }) => reason !== null);
  const sending = waiting.filter(({ refused: reason, closed }) => reason === null && closed);

  const start = () =>
    startAsPerson(account.signIn, meeting)
      .catch(() => "failed" as const)
      .then((result) => {
        setBusy(false);
        if (result === "started") {
          setMeeting(undefined);
          vibrateHold();
        } else if (result !== "canceled") {
          setProblem(PROBLEMS[result]);
        }
      });

  const startAgain = () => {
    setBusy(true);
    setProblem(null);
    void start();
  };

  const startAtOnce = useEffectEvent(() => {
    if (startNow && !active) {
      void start();
    }
  });

  useEffect(() => startAtOnce(), []);

  const line = (): string => {
    if (active) {
      if (paused) {
        return "Pausada. Nada é gravado até você continuar.";
      }
      if (status?.muted) {
        return "Outro app está usando o microfone. Volto a ouvir quando ele soltar.";
      }
      return offline
        ? "Sem internet. O áudio fica no celular e vai para o ZumZum depois."
        : "Pode bloquear a tela, a gravação continua.";
    }
    if (sending.length > 0) {
      return offline
        ? "Sem internet. A gravação vai para o ZumZum quando ela voltar."
        : "Mandando a gravação para o ZumZum.";
    }
    return delivered
      ? "A gravação está no ZumZum."
      : "A gravação continua com a tela bloqueada e vai para o ZumZum.";
  };

  return (
    <Panel
      ref={ref}
      label="a gravação"
      onClosed={onClosed}
      header={
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={styles.title}>
          Gravar reunião
        </Text>
      }
    >
      <ScrollView style={styles.fill} contentContainerStyle={styles.content}>
        <PulsingCell listening={active && !paused} />
        {active ? (
          <Text
            accessibilityLabel={`Gravando há ${sayElapsed(time)}`}
            maxFontSizeMultiplier={1.2}
            style={styles.time}
          >
            {formatElapsed(time)}
          </Text>
        ) : null}
        <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.6} style={styles.line}>
          {line()}
        </Text>
        {problem ? (
          <View accessibilityLiveRegion="polite" style={styles.problem}>
            <Text maxFontSizeMultiplier={1.6} style={styles.problemText}>
              {problem.text}
            </Text>
            {problem.action ? (
              <View style={styles.pair}>
                <RoundButton
                  label={problem.action.label}
                  kind="quiet"
                  onPress={problem.action.run}
                />
              </View>
            ) : null}
          </View>
        ) : null}
        {refused.length > 0 ? <Refused recordings={refused} /> : null}
      </ScrollView>
      <View style={[styles.actions, { paddingBottom: insets.bottom + 16 }]}>
        {active ? (
          <View style={styles.pair}>
            <RoundButton
              label={paused ? "Continuar" : "Pausar"}
              kind="quiet"
              onPress={() => void (paused ? resumeRecording() : pauseRecording())}
            />
            <RoundButton
              label="Parar"
              kind="main"
              onPress={() => {
                vibrateDone();
                void stopRecording();
              }}
            />
          </View>
        ) : (
          <>
            {delivered ? (
              <View style={styles.pair}>
                <RoundButton
                  label="Abrir no ZumZum"
                  kind="main"
                  onPress={() => onOpenMeeting(`/n/${delivered.meetingId}`)}
                />
              </View>
            ) : null}
            <View style={styles.pair}>
              <RoundButton
                label={delivered ? "Gravar outra" : "Gravar"}
                kind={delivered ? "quiet" : "main"}
                busy={busy}
                onPress={startAgain}
              />
            </View>
          </>
        )}
      </View>
    </Panel>
  );
}

function Refused({ recordings }: { recordings: readonly StoredRecording[] }) {
  return (
    <View style={styles.refused}>
      <SettingGroup title="O ZumZum não recebeu">
        {recordings.map(({ id, startedAt, recordedMs, refused }, index) => (
          <View key={id}>
            <ActionRow
              divided={index > 0}
              label={`${new Date(startedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}, ${sayElapsed(recordedMs)}`}
              detail={refused ?? undefined}
              action="Tentar"
              onPress={() => void retryRecording(id)}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Apagar esta gravação"
              onPress={() => askDiscard(id)}
              style={({ pressed }) => [styles.discard, pressed && styles.faded]}
            >
              <Text maxFontSizeMultiplier={1.6} style={styles.discardText}>
                Apagar do celular
              </Text>
            </Pressable>
          </View>
        ))}
      </SettingGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { paddingLeft: 4, fontFamily: fonts.extrabold, fontSize: 24, color: colors.text },
  fill: { flex: 1 },
  content: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  time: {
    fontFamily: fonts.extrabold,
    fontSize: 56,
    lineHeight: 68,
    fontVariant: ["tabular-nums"],
    color: colors.text,
  },
  line: {
    maxWidth: 320,
    marginTop: 4,
    textAlign: "center",
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 23,
    color: colors.textMuted,
  },
  problem: { maxWidth: 340, marginTop: 20, gap: 12, alignItems: "stretch" },
  problemText: {
    textAlign: "center",
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 23,
    color: "#FFB1A6",
  },
  actions: { gap: 10, paddingHorizontal: 20, paddingTop: 12 },
  pair: { flexDirection: "row", gap: 10 },
  faded: { opacity: 0.7 },
  refused: { alignSelf: "stretch", marginTop: 16 },
  discard: { minHeight: 48, paddingHorizontal: 16, justifyContent: "center" },
  discardText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.danger },
});
