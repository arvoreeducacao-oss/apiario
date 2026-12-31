import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { LinearTransition, useReducedMotion } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { vibrateSelection } from "@/feedback/haptics";
import { CheckIcon } from "@/panels/icons";
import { colors, fonts } from "@/theme/theme";
import { ToolIcon } from "@/tools/ToolIcon";
import { TOOLS, type ToolId } from "@/tools/tools";

import { listTools, moveUp, toggleTool } from "./look";

type ToolChoicesProps = {
  chosen: readonly ToolId[];
  ordered: boolean;
  onChange: (chosen: ToolId[]) => void;
};

export function ToolChoices({ chosen, ordered, onChange }: ToolChoicesProps) {
  const reducedMotion = useReducedMotion();

  const change = (next: ToolId[]) => {
    vibrateSelection();
    onChange(next);
  };

  return listTools(chosen).map((tool) => {
    const { name } = TOOLS[tool];
    const index = chosen.indexOf(tool);
    const picked = index >= 0;
    const only = picked && chosen.length === 1;
    return (
      <Animated.View
        key={tool}
        layout={reducedMotion ? undefined : LinearTransition.springify().damping(22).stiffness(220)}
        style={styles.row}
      >
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={name}
          accessibilityState={{ checked: picked, disabled: only }}
          disabled={only}
          onPress={() => change(toggleTool(chosen, tool))}
          style={({ pressed }) => [styles.pick, pressed && styles.pressed]}
        >
          <View style={[styles.box, picked && styles.boxOn, only && styles.boxOnly]}>
            {picked ? <CheckIcon size={16} color={colors.onAccent} /> : null}
          </View>
          <ToolIcon tool={tool} size={32} />
          <Text maxFontSizeMultiplier={1.6} style={[styles.name, !picked && styles.nameOff]}>
            {name}
          </Text>
        </Pressable>
        {ordered && index > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Pôr ${name} antes de ${TOOLS[chosen[index - 1] ?? tool].name}`}
            onPress={() => change(moveUp(chosen, tool))}
            style={({ pressed }) => [styles.up, pressed && styles.pressed]}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24">
              <Path
                d="M12 19V5M5.5 11.5 12 5l6.5 6.5"
                fill="none"
                stroke={colors.text}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        ) : null}
      </Animated.View>
    );
  });
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  pick: {
    flex: 1,
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
  },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.1)" },
  box: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "rgba(255, 249, 244, 0.45)",
  },
  boxOn: { borderColor: colors.accent, backgroundColor: colors.accent },
  boxOnly: { opacity: 0.6 },
  name: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  nameOff: { color: colors.textMuted },
  up: {
    width: 48,
    height: 48,
    marginRight: 6,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
  },
});
