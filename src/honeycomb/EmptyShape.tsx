import Svg, { Path } from "react-native-svg";

import { colors } from "@/theme/theme";

import { CELL, CELL_CORNER, hexagonPath } from "./geometry";

const OUTLINE = hexagonPath(CELL, CELL_CORNER, 1);

type EmptyShapeProps = { marked?: boolean };

export function EmptyShape({ marked = false }: EmptyShapeProps) {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${CELL.width} ${CELL.height}`}
      style={{ position: "absolute" }}
    >
      <Path
        d={OUTLINE}
        fill="#FFFFFF"
        fillOpacity={0.05}
        stroke={marked ? colors.accent : "#FFF9F4"}
        strokeOpacity={marked ? 1 : 0.45}
        strokeWidth={marked ? 2.5 : 1.5}
        strokeDasharray={marked ? undefined : [6, 5]}
      />
    </Svg>
  );
}
