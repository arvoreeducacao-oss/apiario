import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { CELL, CELL_CORNER, hexagonPath } from "./geometry";

type HexagonShapeProps = {
  id: string;
  top: string;
  bottom: string;
  border?: string | undefined;
  borderWidth?: number;
};

const OUTLINE = hexagonPath(CELL, CELL_CORNER, 0.75);

export function HexagonShape({
  id,
  top,
  bottom,
  border = "rgba(255, 255, 255, 0.16)",
  borderWidth = 1,
}: HexagonShapeProps) {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${CELL.width} ${CELL.height}`}
      style={{ position: "absolute" }}
    >
      <Defs>
        <LinearGradient id={`fill-${id}`} x1="0.2" y1="0" x2="0.6" y2="1">
          <Stop offset="0" stopColor={top} />
          <Stop offset="1" stopColor={bottom} />
        </LinearGradient>
      </Defs>
      <Path d={OUTLINE} fill={`url(#fill-${id})`} stroke={border} strokeWidth={borderWidth} />
    </Svg>
  );
}
