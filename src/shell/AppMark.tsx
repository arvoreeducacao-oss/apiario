import Svg, { Circle, Path } from "react-native-svg";

import { MARK, MARK_DOT, MARK_STROKE, toPath } from "@/opening/drawings";

const LINE = toPath(MARK);

type AppMarkProps = { size: number; color: string };

export function AppMark({ size, color }: AppMarkProps) {
  return (
    <Svg width={size} height={size} viewBox="88 112 177 177">
      <Path
        d={LINE}
        fill="none"
        stroke={color}
        strokeWidth={MARK_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={MARK_DOT.x} cy={MARK_DOT.y} r={MARK_DOT.radius} fill={color} />
    </Svg>
  );
}
