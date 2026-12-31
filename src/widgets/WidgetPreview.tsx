import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { pinnedWidgets } from "../../modules/home-widgets";
import { type Look, WIDGETS, type WidgetKind, type WidgetSize } from "./look";

const HEIGHT = 244;

type WidgetPreviewProps = { kind: WidgetKind; look: Look; size: WidgetSize; width: number };

export function WidgetPreview({ kind, look, size, width }: WidgetPreviewProps) {
  const { name } = WIDGETS[kind];
  const [drawn, setDrawn] = useState<{ kind: WidgetKind; uri: string } | null>(null);

  useEffect(() => {
    let current = true;
    pinnedWidgets
      ?.preview(kind, JSON.stringify(look), size.width, size.height)
      .then((uri) => {
        if (current && uri) {
          setDrawn({ kind, uri });
        }
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [kind, look, size]);

  const scale = Math.min((width - 24) / size.width, (HEIGHT - 24) / size.height, 1);

  return (
    <View style={styles.stage}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="phone-wallpaper" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#5E86A8" />
            <Stop offset="0.55" stopColor="#8C8AA6" />
            <Stop offset="1" stopColor="#B98464" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#phone-wallpaper)" />
      </Svg>
      {drawn?.kind === kind ? (
        <Image
          accessibilityLabel={`Prévia do widget ${name}`}
          source={{ uri: drawn.uri }}
          fadeDuration={0}
          style={{ width: size.width * scale, height: size.height * scale }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    height: HEIGHT,
    marginHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 26,
  },
});
