import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";

import { CELL } from "./geometry";

const SPREAD = 1.55;

type CellGlowProps = {
  id: string;
  color: string;
};

export function CellGlow({ id, color }: CellGlowProps) {
  const width = CELL.width * SPREAD;
  const height = CELL.height * SPREAD;
  return (
    <Svg
      viewBox={`0 0 ${width} ${height}`}
      style={{
        position: "absolute",
        width: `${SPREAD * 100}%`,
        height: `${SPREAD * 100}%`,
        left: `${((1 - SPREAD) / 2) * 100}%`,
        top: `${((1 - SPREAD) / 2) * 100}%`,
      }}
    >
      <Defs>
        <RadialGradient id={`glow-${id}`} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0.45" stopColor={color} stopOpacity={0.55} />
          <Stop offset="0.72" stopColor={color} stopOpacity={0.2} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse
        cx={width / 2}
        cy={height / 2}
        rx={width / 2}
        ry={height / 2}
        fill={`url(#glow-${id})`}
      />
    </Svg>
  );
}
