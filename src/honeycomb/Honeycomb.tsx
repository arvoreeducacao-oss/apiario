import { StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { useSharedValue, withSpring } from "react-native-reanimated";

import { type HomePlaces, PLACE_SLOTS, toolsOutside } from "@/home/places";
import { ToolLogo } from "@/tools/ToolLogo";
import { TOOLS, type ToolId } from "@/tools/tools";
import { colors } from "@/theme/theme";

import { EmptyCell } from "./EmptyCell";
import {
  HONEYCOMB,
  type Point,
  SLOT_OFFSETS,
  rubberBand,
} from "./geometry";
import { type CellFrame, HoneycombCell } from "./HoneycombCell";
import { SearchIcon } from "./SearchIcon";

export type WaitingByTool = Record<ToolId, number>;

const DRAG_LIMIT = 150;
const RELEASE_SPRING = { damping: 14, stiffness: 140, mass: 0.9 };

const CENTER_TONE = {
  top: colors.accentTop,
  bottom: colors.accentBottom,
  ink: colors.onAccent,
  glow: colors.accent,
  trace: colors.text,
};

type HoneycombProps = {
  shown: boolean;
  unit: number;
  places: HomePlaces;
  waiting: WaitingByTool | null;
  pulses: Partial<Record<ToolId, number>>;
  onOpenTool: (tool: ToolId, frame: CellFrame) => void;
  onSearch: () => void;
  onArrange: () => void;
};

export function Honeycomb({
  shown,
  unit,
  places,
  waiting,
  pulses,
  onOpenTool,
  onSearch,
  onArrange,
}: HoneycombProps) {
  const pan = useSharedValue<Point>({ x: 0, y: 0 });
  const elsewhere = toolsOutside(places).reduce((sum, id) => sum + (waiting?.[id] ?? 0), 0);

  const drag = usePanGesture({
    minDistance: 10,
    onUpdate: (event) => {
      "worklet";
      pan.set({
        x: rubberBand(event.translationX, DRAG_LIMIT),
        y: rubberBand(event.translationY, DRAG_LIMIT),
      });
    },
    onFinalize: () => {
      "worklet";
      pan.set(withSpring({ x: 0, y: 0 }, RELEASE_SPRING));
    },
  });

  return (
    <GestureDetector gesture={drag}>
      <View style={[styles.root, { height: HONEYCOMB.height * unit }]}>
        {PLACE_SLOTS.map((slot, index) => {
          const id = places[index];
          if (!id) {
            return (
              <EmptyCell
                key={slot}
                shown={shown}
                offset={SLOT_OFFSETS[slot]}
                order={index + 1}
                unit={unit}
                pan={pan}
                onPress={onArrange}
              />
            );
          }
          const tool = TOOLS[id];
          const count = waiting?.[id] ?? 0;
          return (
            <HoneycombCell
              key={id}
              id={id}
              shown={shown}
              label={tool.name}
              accessibilityLabel={
                count > 0
                  ? `Abrir ${tool.name}, ${count} esperando você`
                  : `Abrir ${tool.name}`
              }
              icon={<ToolLogo tool={id} size={34 * unit} />}
              tone={tool.tone}
              waiting={count}
              offset={SLOT_OFFSETS[slot]}
              order={index + 1}
              unit={unit}
              pan={pan}
              pulse={pulses[id] ?? 0}
              onPress={(frame) => onOpenTool(id, frame)}
              onLongPress={onArrange}
            />
          );
        })}
        <HoneycombCell
          id="search"
          shown={shown}
          label="Buscar"
          accessibilityLabel={
            elsewhere > 0
              ? `Buscar nas ferramentas, ${elsewhere} esperando você fora da tela inicial`
              : "Buscar nas ferramentas"
          }
          icon={<SearchIcon size={28 * unit} color={colors.onAccent} />}
          tone={CENTER_TONE}
          waiting={elsewhere}
          offset={SLOT_OFFSETS.center}
          order={0}
          unit={unit}
          pan={pan}
          pulse={0}
          onPress={onSearch}
        />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: { width: "100%" },
});
