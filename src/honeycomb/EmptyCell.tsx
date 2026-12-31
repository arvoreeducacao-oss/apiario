import { Pressable, StyleSheet } from "react-native";
import Animated from "react-native-reanimated";

import { vibrateTap } from "@/feedback/haptics";
import { colors } from "@/theme/theme";

import { CELL } from "./geometry";
import { EmptyShape } from "./EmptyShape";
import { PlusIcon } from "./PlusIcon";
import { type CellPlace, useCellMotion } from "./useCellMotion";

type EmptyCellProps = CellPlace & { onPress: () => void };

export function EmptyCell({ onPress, ...place }: EmptyCellProps) {
  const { style, pressIn, pressOut } = useCellMotion(place);
  const width = CELL.width * place.unit;
  const height = CELL.height * place.unit;
  return (
    <Animated.View
      style={[
        styles.cell,
        { width, height, marginLeft: -width / 2, marginTop: -height / 2 },
        style,
      ]}
    >
      <EmptyShape />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Escolher um app para este lugar"
        onPressIn={pressIn}
        onPressOut={pressOut}
        onPress={() => {
          vibrateTap();
          onPress();
        }}
        style={styles.content}
      >
        <PlusIcon size={26 * place.unit} color={colors.textMuted} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cell: { position: "absolute", left: "50%", top: "50%" },
  content: { flex: 1, alignItems: "center", justifyContent: "center" },
});
