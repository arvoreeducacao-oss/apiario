import {
  Blur,
  Canvas,
  ColorMatrix,
  Group,
  LinearGradient,
  Paint,
  Path,
  vec,
} from "@shopify/react-native-skia";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  type SharedValue,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  withSpring,
} from "react-native-reanimated";

import type { WaitingByTool } from "@/honeycomb/Honeycomb";
import { CELL, CELL_CORNER, type Point, hexagonPath } from "@/honeycomb/geometry";
import { HexagonShape } from "@/honeycomb/HexagonShape";
import { ToolLogo } from "@/tools/ToolLogo";
import { TOOLS, type ToolId } from "@/tools/tools";
import { colors, fonts } from "@/theme/theme";

import {
  MENU_CELL,
  MENU_CELL_SCALE,
  MENU_HOVER_SCALE,
  MENU_REACH,
  type MenuCell as Cell,
} from "./geometry";
import { HomeIcon } from "./HomeIcon";

const OUTLINE = hexagonPath(CELL, CELL_CORNER);
const GOO_MARGIN = 40;
const STAGGER = 0.045;
const GOO_END = 0.72;
const GOO_MATRIX = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 20, -8];
const HOVER_SPRING = { damping: 16, stiffness: 420, mass: 1 };

function localProgress(progress: number, index: number): number {
  "worklet";
  const start = index * STAGGER;
  const raw = Math.min(Math.max((progress - start) / (GOO_END - start), 0), 1);
  return 1 - (1 - raw) ** 3;
}

type DropProps = {
  index: number;
  offset: Point;
  center: Point;
  source: Point;
  progress: SharedValue<number>;
};

function Drop({ index, offset, center, source, progress }: DropProps) {
  const transform = useDerivedValue(() => {
    const t = localProgress(progress.get(), index);
    const scale = interpolate(t, [0, 1], [0.2, MENU_CELL_SCALE * 1.03]);
    const x = interpolate(t, [0, 1], [source.x, center.x + offset.x]);
    const y = interpolate(t, [0, 1], [source.y, center.y + offset.y]);
    return [
      { translateX: x - (CELL.width * scale) / 2 },
      { translateY: y - (CELL.height * scale) / 2 },
      { scale },
    ];
  });
  return (
    <Group transform={transform}>
      <Path path={OUTLINE}>
        <LinearGradient
          start={vec(CELL.width / 2, 0)}
          end={vec(CELL.width / 2, CELL.height)}
          colors={[colors.accentTop, colors.accentBottom]}
        />
      </Path>
    </Group>
  );
}

const HOME_TONE = {
  top: colors.accentTop,
  bottom: colors.accentBottom,
  ink: colors.onAccent,
};

type MenuCellProps = Cell & {
  index: number;
  center: Point;
  current: boolean;
  waiting: number;
  progress: SharedValue<number>;
  hover: SharedValue<number>;
  onSelect: (cell: Cell) => void;
};

function MenuCell({
  target,
  offset,
  index,
  center,
  current,
  waiting,
  progress,
  hover,
  onSelect,
}: MenuCellProps) {
  const tone = target === "home" ? HOME_TONE : TOOLS[target].tone;
  const name = target === "home" ? "Início" : TOOLS[target].name;

  const lift = useDerivedValue(() =>
    withSpring(hover.get() === index ? MENU_HOVER_SCALE : 1, HOVER_SPRING),
  );

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(
      progress.get(),
      [GOO_END - 0.06 + index * 0.012, 0.92 + index * 0.012],
      [0, 1],
      "clamp",
    ),
    zIndex: hover.get() === index ? 2 : 1,
    transform: [{ scale: lift.get() }],
  }));

  return (
    <Animated.View
      style={[
        styles.cell,
        {
          left: center.x + offset.x - MENU_CELL.width / 2,
          top: center.y + offset.y - MENU_CELL.height / 2,
        },
        style,
      ]}
    >
      <HexagonShape
        id={`menu-${target}`}
        top={tone.top}
        bottom={tone.bottom}
        border={current ? colors.accent : undefined}
        borderWidth={current ? 3 : 1}
      />
      <Pressable
        accessibilityRole="menuitem"
        accessibilityLabel={
          waiting > 0 ? `${name}, ${waiting} esperando você` : name
        }
        accessibilityState={{ selected: current }}
        onPress={() => onSelect({ target, offset })}
        style={styles.cellContent}
      >
        {target === "home" ? (
          <HomeIcon size={22} color={tone.ink} />
        ) : (
          <ToolLogo tool={target} size={26} />
        )}
        <Text
          maxFontSizeMultiplier={1.15}
          numberOfLines={1}
          style={[styles.cellLabel, { color: tone.ink }]}
        >
          {name}
        </Text>
      </Pressable>
      {waiting > 0 ? (
        <View pointerEvents="none" style={styles.badge}>
          <Text allowFontScaling={false} style={styles.badgeText}>
            {waiting > 99 ? "99" : waiting}
          </Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

type LiquidMenuProps = {
  center: Point;
  source: Point;
  screen: { width: number; height: number };
  cells: readonly Cell[];
  current: ToolId | null;
  waiting: WaitingByTool | null;
  open: boolean;
  progress: SharedValue<number>;
  hover: SharedValue<number>;
  onSelect: (cell: Cell) => void;
  onDismiss: () => void;
};

export function LiquidMenu({
  center,
  source,
  screen,
  cells,
  current,
  waiting,
  open,
  progress,
  hover,
  onSelect,
  onDismiss,
}: LiquidMenuProps) {
  const regionTop = Math.max(Math.min(source.y, center.y - MENU_REACH.y) - GOO_MARGIN, 0);
  const regionBottom = Math.min(
    Math.max(source.y, center.y + MENU_REACH.y) + GOO_MARGIN,
    screen.height,
  );
  const local = (point: Point) => ({ x: point.x, y: point.y - regionTop });

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.6], [0, 1], "clamp"),
  }));

  const gooStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      progress.get(),
      [0, 0.04, GOO_END + 0.04, 0.96],
      [0, 1, 1, 0],
      "clamp",
    ),
  }));

  return (
    <View
      accessibilityViewIsModal={open}
      importantForAccessibility={open ? "yes" : "no-hide-descendants"}
      onAccessibilityEscape={onDismiss}
      pointerEvents={open ? "auto" : "none"}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View style={[styles.scrim, scrimStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar o menu"
          onPress={onDismiss}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[styles.goo, { top: regionTop, height: regionBottom - regionTop }, gooStyle]}
      >
        <Canvas style={StyleSheet.absoluteFill}>
          <Group
            layer={
              <Paint>
                <Blur blur={7} />
                <ColorMatrix matrix={GOO_MATRIX} />
              </Paint>
            }
          >
            {cells.map(({ target, offset }, index) => (
              <Drop
                key={target}
                index={index}
                offset={offset}
                center={local(center)}
                source={local(source)}
                progress={progress}
              />
            ))}
          </Group>
        </Canvas>
      </Animated.View>
      {cells.map(({ target, offset }, index) => (
        <MenuCell
          key={target}
          target={target}
          offset={offset}
          index={index}
          center={center}
          current={target === current}
          waiting={target === "home" ? 0 : (waiting?.[target] ?? 0)}
          progress={progress}
          hover={hover}
          onSelect={onSelect}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(16, 11, 8, 0.72)",
  },
  goo: { position: "absolute", left: 0, right: 0 },
  cell: {
    position: "absolute",
    width: MENU_CELL.width,
    height: MENU_CELL.height,
  },
  cellContent: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4 },
  cellLabel: { fontFamily: fonts.semibold, fontSize: 12 },
  badge: {
    position: "absolute",
    top: 8,
    right: 4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  badgeText: { fontFamily: fonts.extrabold, fontSize: 12, color: colors.onAccent },
});
