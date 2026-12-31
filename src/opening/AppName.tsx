import { StyleSheet, Text, View } from "react-native";
import Animated, {
  type SharedValue,
  interpolate,
  useAnimatedStyle,
} from "react-native-reanimated";

import { colors, fonts } from "@/theme/theme";

const NAME = "Apiário";
const SIZE = 38;
const STAGGER_MS = 35;
const RISE_MS = 280;

type LetterProps = {
  letter: string;
  startsAt: number;
  elapsed: SharedValue<number>;
};

function Letter({ letter, startsAt, elapsed }: LetterProps) {
  const style = useAnimatedStyle(() => {
    const raw = interpolate(elapsed.get(), [startsAt, startsAt + RISE_MS], [0, 1], "clamp");
    const shown = 1 - (1 - raw) ** 3;
    return { opacity: shown, transform: [{ translateY: (1 - shown) * 16 }] };
  });
  return (
    <Animated.View style={style}>
      <Text allowFontScaling={false} style={styles.letter}>
        {letter}
      </Text>
    </Animated.View>
  );
}

type AppNameProps = { top: number; startsAt: number; elapsed: SharedValue<number> };

export function AppName({ top, startsAt, elapsed }: AppNameProps) {
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={NAME}
      pointerEvents="none"
      style={[styles.name, { top }]}
    >
      {[...NAME].map((letter, at) => (
        <Letter
          key={`${letter}-${at}`}
          letter={letter}
          startsAt={startsAt + at * STAGGER_MS}
          elapsed={elapsed}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  name: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
  },
  letter: {
    fontFamily: fonts.extrabold,
    fontSize: SIZE,
    lineHeight: SIZE * 1.25,
    letterSpacing: SIZE * -0.02,
    color: colors.text,
  },
});
