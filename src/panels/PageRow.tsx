import {
  type GestureResponderEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type { CellFrame } from "@/honeycomb/HoneycombCell";
import { colors, fonts } from "@/theme/theme";
import { ToolIcon } from "@/tools/ToolIcon";
import type { ToolId } from "@/tools/tools";

const ICON = 40;

type PageRowProps = {
  tool: ToolId;
  title: string;
  detail?: string | undefined;
  time?: string | undefined;
  onPress: (frame: CellFrame) => void;
};

function frameAt(event: GestureResponderEvent): CellFrame {
  const { pageX, pageY } = event.nativeEvent;
  return { x: pageX - ICON / 2, y: pageY - ICON / 2, width: ICON, height: ICON };
}

export function PageRow({ tool, title, detail, time, onPress }: PageRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}, ${detail}` : `Abrir ${title}`}
      onPress={(event) => onPress(frameAt(event))}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <ToolIcon tool={tool} size={ICON} />
      <View style={styles.text}>
        <Text maxFontSizeMultiplier={1.6} numberOfLines={2} style={styles.title}>
          {title}
        </Text>
        {detail ? (
          <Text maxFontSizeMultiplier={1.6} numberOfLines={1} style={styles.detail}>
            {detail}
          </Text>
        ) : null}
      </View>
      {time ? (
        <Text maxFontSizeMultiplier={1.6} style={styles.detail}>
          {time}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 60,
    paddingVertical: 8,
    paddingHorizontal: 20,
  },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.08)" },
  text: { flex: 1 },
  title: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  detail: { fontFamily: fonts.medium, fontSize: 13, color: colors.textFaint },
});
