import { type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { openKeyboardSettings } from "@/dictation/access";
import { BackIcon } from "@/panels/icons";
import { RoundButton } from "@/panels/RoundButton";
import { colors, fonts } from "@/theme/theme";
import { ToolIcon } from "@/tools/ToolIcon";
import type { ToolId } from "@/tools/tools";
import type { ToolViewHandle } from "@/toolview/ToolView";

import { DEMO, type DemoAnswer, type DemoBlock, type DemoMessage, demoPath } from "./content";
import { DemoComposer } from "./DemoComposer";
import { DemoList } from "./DemoList";
import { DemoMessages } from "./DemoMessages";
import { DemoQuestion } from "./DemoQuestion";
import { DemoRecorder } from "./DemoRecorder";

const REPLY_MS = 900;

type DemoToolProps = {
  ref?: Ref<ToolViewHandle>;
  tool: ToolId;
  address: string | null;
  onReady: (tool: ToolId) => void;
  onBackground: (tool: ToolId, color: string) => void;
  onLeave: () => void;
};

export function DemoTool({ ref, tool, address, onReady, onBackground, onLeave }: DemoToolProps) {
  const { home, screens } = DEMO[tool];
  const scroll = useRef<ScrollViewInstance>(null);
  const reply = useRef<ReturnType<typeof setTimeout>>(undefined);
  const follow = useRef(false);
  const [path, setPath] = useState(() => demoPath(tool, address));
  const [answers, setAnswers] = useState<Record<string, DemoAnswer>>({});
  const [sent, setSent] = useState<Record<string, DemoMessage[]>>({});
  const [writing, setWriting] = useState<string | null>(null);

  const current = path.at(-1) ?? home;
  const screen = screens[current] ?? screens[home];
  const deep = path.length > 1;

  const goBack = () => {
    if (!deep) {
      return false;
    }
    Keyboard.dismiss();
    setPath((steps) => steps.slice(0, -1));
    return true;
  };

  useImperativeHandle(ref, () => ({ goBack, putKeyboardAway: Keyboard.dismiss }));

  useEffect(() => () => clearTimeout(reply.current), []);

  if (!screen) {
    return null;
  }

  const { composer } = screen;

  const add = (message: DemoMessage) => {
    follow.current = true;
    setSent((all) => ({ ...all, [current]: [...(all[current] ?? []), message] }));
  };

  const send = (text: string) => {
    if (!composer) {
      return;
    }
    add({ from: "Você", text, mine: true });
    setWriting(current);
    clearTimeout(reply.current);
    reply.current = setTimeout(() => {
      setWriting(null);
      add({ from: composer.from, text: composer.reply });
    }, REPLY_MS);
  };

  const open = (next: string) => setPath((steps) => [...steps, next]);

  const show = (block: DemoBlock) => {
    switch (block.kind) {
      case "text":
        return (
          <Text maxFontSizeMultiplier={1.6} style={styles.text}>
            {block.text}
          </Text>
        );
      case "list":
        return <DemoList title={block.title} rows={block.rows} answers={answers} onOpen={open} />;
      case "messages":
        return <DemoMessages messages={block.messages} />;
      case "question":
        return (
          <DemoQuestion
            text={block.text}
            answers={block.answers}
            chosen={answers[current]}
            onAnswer={(answer) => setAnswers((all) => ({ ...all, [current]: answer }))}
          />
        );
      case "recorder":
        return (
          <DemoRecorder
            onDone={() => setPath((steps) => [...steps.slice(0, -1), block.opens])}
          />
        );
      case "keyboards":
        return (
          <View style={styles.action}>
            <RoundButton label={block.label} kind="main" onPress={openKeyboardSettings} />
          </View>
        );
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      onLayout={() => {
        onBackground(tool, colors.bar);
        onReady(tool);
      }}
      style={styles.root}
    >
      <View style={styles.header}>
        {deep ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            onPress={goBack}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <BackIcon size={24} color={colors.text} />
          </Pressable>
        ) : (
          <View style={styles.icon}>
            <ToolIcon tool={tool} size={36} />
          </View>
        )}
        <View style={styles.names}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.4}
            numberOfLines={1}
            style={styles.title}
          >
            {screen.title}
          </Text>
          <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={styles.label}>
            Demonstração com dados inventados
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sair da demonstração"
          onPress={onLeave}
          style={({ pressed }) => [styles.leave, pressed && styles.pressed]}
        >
          <Text maxFontSizeMultiplier={1.4} style={styles.leaveText}>
            Sair
          </Text>
        </Pressable>
      </View>
      <ScrollView
        key={current}
        ref={scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          if (follow.current) {
            follow.current = false;
            scroll.current?.scrollToEnd({ animated: true });
          }
        }}
        style={styles.fill}
      >
        {screen.blocks.map((block, index) => (
          <View key={`${current}-${index}`}>{show(block)}</View>
        ))}
        {sent[current] ? <DemoMessages messages={sent[current]} /> : null}
        {writing === current ? (
          <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.6} style={styles.label}>
            Escrevendo…
          </Text>
        ) : null}
      </ScrollView>
      {composer ? (
        <DemoComposer
          key={`${current}-composer`}
          busy={writing === current}
          placeholder={composer.placeholder}
          onSend={send}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bar },
  fill: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 64,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  icon: { width: 44, alignItems: "center" },
  back: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },
  names: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.text },
  label: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted },
  leave: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  leaveText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.2)" },
  content: { flexGrow: 1, gap: 24, paddingHorizontal: 16, paddingVertical: 20 },
  action: { flexDirection: "row" },
  text: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.text },
});
