import { useEffect } from "react";
import { StyleSheet, Text, type TextStyle, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const ROLL_SPRING = { damping: 19, stiffness: 120, mass: 1 };

type DigitProps = { digit: number; lineHeight: number; textStyle: TextStyle };

function Digit({ digit, lineHeight, textStyle }: DigitProps) {
  const reducedMotion = useReducedMotion();
  const position = useSharedValue(reducedMotion ? digit : 0);

  useEffect(() => {
    position.set(reducedMotion ? digit : withSpring(digit, ROLL_SPRING));
  }, [digit, position, reducedMotion]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -position.get() * lineHeight }],
  }));

  return (
    <View style={[styles.window, { height: lineHeight }]}>
      <Text allowFontScaling={false} style={[textStyle, styles.sizer]}>
        {DIGITS[digit]}
      </Text>
      <Animated.View style={[styles.strip, style]}>
        {DIGITS.map((character) => (
          <Text key={character} allowFontScaling={false} style={textStyle}>
            {character}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

type RollingNumberProps = {
  value: number;
  lineHeight: number;
  textStyle: TextStyle;
};

export function RollingNumber({ value, lineHeight, textStyle }: RollingNumberProps) {
  const digits = String(value).split("");
  return (
    <View style={styles.row}>
      {digits.map((character, index) => (
        <Digit
          key={digits.length - index}
          digit={Number(character)}
          lineHeight={lineHeight}
          textStyle={textStyle}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  window: { overflow: "hidden" },
  sizer: { opacity: 0 },
  strip: { position: "absolute", left: 0, top: 0 },
});
