import { useEffect } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import type { Point } from "@/honeycomb/geometry";
import { colors, fonts } from "@/theme/theme";
import type { ToolId } from "@/tools/tools";

import type { Edges } from "./geometry";

const RING = 76;
const DOT = 30;
const PULSE_MS = 1400;

function Touch() {
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    pulse.set(withRepeat(withTiming(1, { duration: PULSE_MS, easing: Easing.out(Easing.quad) }), -1));
    return () => cancelAnimation(pulse);
  }, [pulse, reducedMotion]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 1 : interpolate(pulse.get(), [0, 0.25, 1], [0, 1, 0]),
    transform: [{ scale: reducedMotion ? 1 : interpolate(pulse.get(), [0, 1], [0.55, 1.3]) }],
  }));

  const dotStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: reducedMotion ? 1 : interpolate(pulse.get(), [0, 0.2, 0.7, 1], [1, 0.86, 0.86, 1]) },
    ],
  }));

  return (
    <View style={styles.touch}>
      <Animated.View style={[styles.ring, ringStyle]} />
      <Animated.View style={[styles.dot, dotStyle]} />
    </View>
  );
}

type HoldGuideProps = { tool: ToolId; onOpen: () => void };

export function HoldGuide({ tool, onOpen }: HoldGuideProps) {
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(160)}
      accessible
      accessibilityRole="button"
      accessibilityLabel="Segure em qualquer lugar da tela para abrir o menu das ferramentas"
      accessibilityActions={[{ name: "activate", label: "Abrir o menu das ferramentas" }]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === "activate") {
          onOpen();
        }
      }}
      style={styles.guide}
    >
      <Touch />
      <Text maxFontSizeMultiplier={1.3} style={styles.title}>
        Segure em qualquer lugar da tela
      </Text>
      <Text maxFontSizeMultiplier={1.3} style={styles.body}>
        O menu das ferramentas abre onde seu dedo estiver. Por ele você troca de ferramenta ou
        volta ao início.
      </Text>
      {tool === "favo" ? (
        <Text maxFontSizeMultiplier={1.3} style={styles.body}>
          No Favo, segurar um item abre as ações dele. Para este menu, segure o topo da tela.
        </Text>
      ) : null}
    </Animated.View>
  );
}

type MenuCaptionProps = { center: Point; edges: Edges };

export function MenuCaption({ center, edges }: MenuCaptionProps) {
  const { height } = useWindowDimensions();
  const below = center.y < height / 2;
  return (
    <Animated.View
      entering={FadeIn.duration(200).delay(160)}
      exiting={FadeOut.duration(120)}
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={[
        styles.caption,
        below ? { bottom: edges.bottom + 32 } : { top: edges.top + 32 },
      ]}
    >
      <Text maxFontSizeMultiplier={1.3} style={styles.captionTitle}>
        Deslize até onde quer ir e solte
      </Text>
      <Text maxFontSizeMultiplier={1.3} style={styles.body}>
        Ou toque numa ferramenta. Início volta para a tela inicial.
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  guide: {
    ...StyleSheet.absoluteFill,
    zIndex: 5,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    backgroundColor: "rgba(11, 7, 5, 0.95)",
  },
  touch: {
    width: RING * 1.4,
    height: RING * 1.4,
    marginBottom: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: 3,
    borderColor: colors.accentTop,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: colors.accent,
  },
  title: {
    maxWidth: 320,
    fontFamily: fonts.extrabold,
    fontSize: 24,
    lineHeight: 30,
    textAlign: "center",
    color: colors.text,
  },
  body: {
    maxWidth: 320,
    marginTop: 8,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
    color: colors.textMuted,
  },
  caption: {
    position: "absolute",
    left: 24,
    right: 24,
    alignItems: "center",
  },
  captionTitle: {
    maxWidth: 320,
    fontFamily: fonts.extrabold,
    fontSize: 20,
    lineHeight: 26,
    textAlign: "center",
    color: colors.text,
  },
});
