import { type ReactNode, useEffect } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

type AppearProps = { shown: boolean; style?: StyleProp<ViewStyle>; children: ReactNode };

export function Appear({ shown, style, children }: AppearProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (shown) {
      progress.set(withTiming(1, { duration: reducedMotion ? 0 : 420 }));
    }
  }, [progress, reducedMotion, shown]);

  const fade = useAnimatedStyle(() => ({ opacity: progress.get() }));

  return <Animated.View style={[style, fade]}>{children}</Animated.View>;
}
