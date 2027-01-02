import { type Ref, useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { Panel, type PanelHandle } from "@/panels/Panel";
import { colors, fonts } from "@/theme/theme";

import {
  CHOOSING,
  GUIDE_PLACES,
  GUIDE_STEPS,
  type GuidePlace,
  type GuideWidget,
  guideWidgets,
  named,
  sayGuide,
  stepAt,
  STEP_MS,
  STEPS,
  STILLS,
} from "./guide";
import { GuideFace, LockFace } from "./GuideFace";
import { GuideHome } from "./GuideHome";
import { GuideLock } from "./GuideLock";
import { STAGE, Wallpaper } from "./GuidePieces";

const SIDE = 16;

type WidgetsGuideProps = { ref?: Ref<PanelHandle>; onClosed: () => void };

export function WidgetsGuide({ ref, onClosed }: WidgetsGuideProps) {
  const insets = useSafeAreaInsets();
  const [place, setPlace] = useState<GuidePlace>("home");
  const places = GUIDE_PLACES.filter((option) => guideWidgets(option.place).length > 0);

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
        {places.length > 1 ? (
          <View accessibilityRole="tablist" style={styles.tabs}>
            {places.map((option) => {
              const selected = option.place === place;
              return (
                <Pressable
                  key={option.place}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setPlace(option.place)}
                  style={styles.tab}
                >
                  <View style={[styles.tabFace, selected && styles.tabOn]}>
                    <Text
                      maxFontSizeMultiplier={1.3}
                      numberOfLines={1}
                      style={[styles.tabText, !selected && styles.quiet]}
                    >
                      {option.label}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        <Guide key={place} place={place} />
      </ScrollView>
    </Panel>
  );
}

function Guide({ place }: { place: GuidePlace }) {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const widgets = guideWidgets(place);
  const [widget, setWidget] = useState<GuideWidget>(widgets[0] ?? "apps");
  const [step, setStep] = useState(0);
  const at = useSharedValue(0);
  const scale = (width - SIDE * 2) / STAGE.width;
  const steps = GUIDE_STEPS[place];

  const play = useCallback(
    (from: number) => {
      cancelAnimation(at);
      if (reducedMotion) {
        at.set(STILLS[place][from] ?? from);
        return;
      }
      const clock = (left: number) => ({ duration: left * STEP_MS, easing: Easing.linear });
      at.set(from);
      at.set(
        withSequence(
          withTiming(STEPS, clock(STEPS - from)),
          withTiming(0, { duration: 0 }),
          withRepeat(withTiming(STEPS, clock(STEPS)), -1),
        ),
      );
    },
    [at, place, reducedMotion],
  );

  useEffect(() => {
    play(0);
    return () => cancelAnimation(at);
  }, [at, play]);

  useAnimatedReaction(
    () => stepAt(at.get()),
    (now, before) => {
      if (now !== before) {
        scheduleOnRN(setStep, now);
      }
    },
  );

  const choose = (next: GuideWidget) => {
    setWidget(next);
    play(CHOOSING);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={sayGuide(place)}
        accessibilityHint="Toque duas vezes para ver o próximo passo"
        onPress={() => play((step + 1) % STEPS)}
        style={[styles.stage, { height: STAGE.height * scale }]}
      >
        <Wallpaper />
        <View pointerEvents="none" style={[styles.drawing, { transform: [{ scale }] }]}>
          {place === "home" ? (
            <GuideHome at={at} widget={widget} />
          ) : (
            <GuideLock at={at} widget={widget} />
          )}
        </View>
      </Pressable>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {(reducedMotion ? steps : steps.slice(step, step + 1)).map((text) => {
          const now = text === steps[step];
          return (
            <Animated.Text
              key={text}
              maxFontSizeMultiplier={1.4}
              style={[styles.caption, !now && styles.quiet]}
            >
              {text}
            </Animated.Text>
          );
        })}
        <View style={styles.dots}>
          {steps.map((text, index) => (
            <View key={text} style={[styles.dot, index === step && styles.dotOn]} />
          ))}
        </View>
      </View>
      <ScrollView
        horizontal
        accessibilityRole="radiogroup"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.shelf}
      >
        {widgets.map((option) => {
          const checked = option === widget;
          const { short, about } = named(option);
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityLabel={`${short}. ${about}`}
              accessibilityState={{ checked }}
              onPress={() => choose(option)}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
            >
              <View style={[styles.halo, checked && styles.haloOn]}>
                <View style={[styles.face, place === "lock" && styles.lockFace]}>
                  {place === "home" ? (
                    <GuideFace widget={option} wide={false} />
                  ) : (
                    <LockFace widget={option} />
                  )}
                </View>
              </View>
              <Text
                maxFontSizeMultiplier={1.3}
                numberOfLines={1}
                style={[styles.name, !checked && styles.quiet]}
              >
                {short}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  title: { paddingLeft: 4, fontFamily: fonts.extrabold, fontSize: 24, color: colors.text },
  fill: { flex: 1 },
  tabs: {
    flexDirection: "row",
    marginTop: 8,
    marginHorizontal: SIDE,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  tab: { flex: 1, minHeight: 48, padding: 4 },
  tabFace: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 20 },
  tabOn: { backgroundColor: "rgba(255, 255, 255, 0.16)" },
  tabText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  quiet: { color: colors.textMuted },
  stage: {
    marginTop: 14,
    marginHorizontal: SIDE,
    overflow: "hidden",
    borderRadius: 32,
    borderCurve: "continuous",
  },
  drawing: {
    position: "absolute",
    left: 0,
    top: 0,
    width: STAGE.width,
    height: STAGE.height,
    transformOrigin: "0 0",
  },
  caption: {
    marginTop: 16,
    marginHorizontal: SIDE,
    textAlign: "center",
    fontFamily: fonts.semibold,
    fontSize: 17,
    lineHeight: 24,
    color: colors.text,
  },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255, 255, 255, 0.28)" },
  dotOn: { width: 18, backgroundColor: colors.accentTop },
  shelf: { gap: 4, paddingHorizontal: SIDE - 4, paddingTop: 20 },
  option: { width: 136, alignItems: "center" },
  pressed: { opacity: 0.8 },
  halo: { padding: 2, borderRadius: 30, borderWidth: 2, borderColor: "transparent" },
  haloOn: { borderColor: colors.accentTop },
  face: { width: 128, height: 128, overflow: "hidden", borderRadius: 26 },
  lockFace: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#3B2634",
  },
  name: {
    marginTop: 6,
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
});
