import { StatusBar } from "expo-status-bar";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { vibrateTap } from "@/feedback/haptics";
import {
  HangUpIcon,
  KeyboardIcon,
  MicOffIcon,
  SendIcon,
  SpeakerIcon,
} from "@/panels/icons";
import { formatElapsed, sayElapsed } from "@/recorder/time";
import { useElapsed } from "@/recorder/useRecordings";
import { colors, fonts } from "@/theme/theme";

import { type HiveCall, hiveCalls } from "../../modules/hive-replies/calls";
import { CallCells } from "./CallCells";
import { currentCall, subscribeToCall } from "./calls";
import { stateLine } from "./line";

const SKY = "#243841";
const CELLS = "#8FA6AE";
const HANG_UP = "#E5484D";
const WIDEST_CELLS = 400;
const TALLEST_CELLS = 0.42;

export function CallScreen() {
  const call = useSyncExternalStore(subscribeToCall, currentCall);
  return call ? (
    <Animated.View
      key={call.id}
      accessibilityViewIsModal
      entering={FadeIn.duration(220)}
      exiting={FadeOut.duration(220)}
      style={styles.root}
    >
      <Call call={call} />
    </Animated.View>
  ) : null;
}

function run(work: Promise<void> | undefined): void {
  vibrateTap();
  work?.catch(() => undefined);
}

function Call({ call }: { call: HiveCall }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const time = useElapsed({ recordedMs: 0, runningSince: call.startedAt });
  const answer = draft.trim();

  const write = (on: boolean) => {
    setTyping(on);
    hiveCalls?.type(on).catch(() => undefined);
  };

  const send = () => {
    if (!answer) {
      return;
    }
    run(hiveCalls?.answer(answer));
    setDraft("");
    write(false);
    Keyboard.dismiss();
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.fill, { paddingTop: insets.top + 24 }]}
    >
      <StatusBar style="light" />
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="call-sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={SKY} />
            <Stop offset="0.62" stopColor={colors.background} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#call-sky)" />
      </Svg>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.4}
        numberOfLines={2}
        style={styles.title}
      >
        {call.title}
      </Text>
      <Text
        accessibilityLabel={`Em ligação há ${sayElapsed(time)}`}
        maxFontSizeMultiplier={1.4}
        style={styles.time}
      >
        {formatElapsed(time)}
      </Text>
      <View style={styles.middle}>
        {typing ? null : (
          <CallCells color={CELLS} width={Math.min(width, WIDEST_CELLS, height * TALLEST_CELLS)} />
        )}
      </View>
      <ScrollView
        bounces={false}
        contentContainerStyle={styles.lines}
        keyboardShouldPersistTaps="handled"
        style={{ flexGrow: 0, maxHeight: height * 0.24 }}
      >
        {call.words ? (
          <Text maxFontSizeMultiplier={1.4} style={styles.words}>
            {call.words}
          </Text>
        ) : null}
        {call.said ? (
          <Text maxFontSizeMultiplier={1.4} style={styles.said}>
            {`Você: ${call.said}`}
          </Text>
        ) : null}
      </ScrollView>
      <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.4} style={styles.state}>
        {stateLine(call, typing)}
      </Text>
      {call.answers.length > 0 && !typing ? (
        <View style={styles.answers}>
          {call.answers.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              onPress={() => run(hiveCalls?.answer(option))}
              style={({ pressed }) => [styles.answer, pressed && styles.pressed]}
            >
              <Text maxFontSizeMultiplier={1.3} numberOfLines={2} style={styles.answerText}>
                {option}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {typing ? (
        <View style={[styles.field, { marginBottom: insets.bottom + 12 }]}>
          <TextInput
            autoFocus
            accessibilityLabel="Sua resposta"
            maxFontSizeMultiplier={1.4}
            onBlur={() => write(false)}
            onChangeText={setDraft}
            onSubmitEditing={send}
            placeholder="Sua resposta"
            placeholderTextColor={colors.textFaint}
            returnKeyType="send"
            selectionColor={colors.accent}
            style={styles.input}
            submitBehavior="submit"
            value={draft}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar"
            accessibilityState={{ disabled: !answer }}
            disabled={!answer}
            onPress={send}
            style={({ pressed }) => [styles.send, (pressed || !answer) && styles.faded]}
          >
            <SendIcon size={22} color={colors.onAccent} />
          </Pressable>
        </View>
      ) : (
        <View style={[styles.controls, { paddingBottom: insets.bottom + 20 }]}>
          <Control
            label="Mudo"
            on={call.muted}
            onPress={() => run(hiveCalls?.mute(!call.muted))}
            icon={(color) => <MicOffIcon size={27} color={color} />}
          />
          <Control
            label="Viva-voz"
            on={call.speaker}
            onPress={() => run(hiveCalls?.speaker(!call.speaker))}
            icon={(color) => <SpeakerIcon size={27} color={color} />}
          />
          <Control
            label="Digitar"
            onPress={() => write(true)}
            icon={(color) => <KeyboardIcon size={27} color={color} />}
          />
          <Control
            ends
            label="Desligar"
            onPress={() => run(hiveCalls?.hangUp())}
            icon={(color) => <HangUpIcon size={30} color={color} />}
          />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

type ControlProps = {
  label: string;
  on?: boolean;
  ends?: boolean;
  onPress: () => void;
  icon: (color: string) => ReactNode;
};

function Control({ label, on, ends = false, onPress, icon }: ControlProps) {
  return (
    <Pressable
      accessibilityRole={on === undefined ? "button" : "switch"}
      accessibilityLabel={label}
      accessibilityState={on === undefined ? {} : { checked: on }}
      onPress={onPress}
      style={({ pressed }) => [styles.control, pressed && styles.faded]}
    >
      <View style={[styles.round, on && styles.roundOn, ends && styles.roundEnds]}>
        {icon(on ? colors.onAccent : colors.text)}
      </View>
      <Text allowFontScaling={false} style={styles.controlText}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: colors.background },
  fill: { flex: 1 },
  title: {
    paddingHorizontal: 24,
    fontFamily: fonts.extrabold,
    fontSize: 26,
    lineHeight: 32,
    textAlign: "center",
    color: colors.text,
  },
  time: {
    paddingTop: 4,
    fontFamily: fonts.medium,
    fontSize: 17,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
    color: colors.textMuted,
  },
  middle: { flex: 1, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  lines: { gap: 10, paddingHorizontal: 28 },
  words: {
    fontFamily: fonts.semibold,
    fontSize: 21,
    lineHeight: 28,
    textAlign: "center",
    color: colors.text,
  },
  said: {
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
    textAlign: "center",
    color: colors.textMuted,
  },
  state: {
    paddingTop: 12,
    paddingHorizontal: 24,
    fontFamily: fonts.medium,
    fontSize: 15,
    textAlign: "center",
    color: colors.textFaint,
  },
  answers: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingTop: 18,
    paddingHorizontal: 20,
  },
  answer: {
    flexGrow: 1,
    flexBasis: "46%",
    minHeight: 52,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "rgba(255, 249, 244, 0.32)",
  },
  answerText: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    textAlign: "center",
    color: colors.text,
  },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.12)" },
  faded: { opacity: 0.6 },
  controls: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    paddingTop: 30,
    paddingHorizontal: 12,
  },
  control: { width: 80, alignItems: "center", gap: 8 },
  round: {
    width: 66,
    height: 66,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 33,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  roundOn: { backgroundColor: colors.text },
  roundEnds: { backgroundColor: HANG_UP },
  controlText: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 18,
    marginHorizontal: 16,
    paddingLeft: 18,
    paddingRight: 6,
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontFamily: fonts.medium,
    fontSize: 17,
    color: colors.text,
  },
  send: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: colors.accent,
  },
});
