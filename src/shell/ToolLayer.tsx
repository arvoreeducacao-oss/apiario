import type { ReactNode } from "react";
import { StyleSheet, type ViewProps } from "react-native";
import Animated, { type SharedValue, useAnimatedStyle } from "react-native-reanimated";

export type LayerPlace = "front" | "back" | "away";

type ToolLayerProps = Omit<ViewProps, "children" | "style"> & {
  place: LayerPlace;
  reveal: SharedValue<number>;
  backgroundColor: string;
  paddingTop: number;
  paddingBottom: number;
  children: ReactNode;
};

export function ToolLayer({
  place,
  reveal,
  backgroundColor,
  paddingTop,
  paddingBottom,
  children,
  ...view
}: ToolLayerProps) {
  const fade = useAnimatedStyle(() => {
    if (place === "front") {
      return { opacity: reveal.get() };
    }
    return { opacity: place === "back" ? 1 : 0 };
  }, [place, reveal]);

  return (
    <Animated.View
      {...view}
      style={[
        styles.layer,
        { backgroundColor, paddingTop, paddingBottom, zIndex: place === "front" ? 3 : 1 },
        fade,
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, overflow: "hidden" },
});
