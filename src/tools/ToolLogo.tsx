import Svg, { Circle, G, Path, Text } from "react-native-svg";

import { fonts } from "@/theme/theme";

import { type ToolId, TOOLS } from "./tools";

type ToolLogoProps = {
  tool: ToolId;
  size: number;
};

const FAVO_LETTER =
  "M69 27C65 13 50 13 47.5 28L41 76C39 90 22 88 24 74C26 60 48 55 64 52";
const ZUMZUM_WAVE = "M11 43V57M28.5 28V72M46 13V87M63.5 32V68";

const COLMEIA_HIVE =
  "M33.5 83H22C10 48 26 16 50 16C74 16 90 48 78 83H66.5M26 39C40 43 60 43 74 39M19 60C38 65 62 65 81 60";

const PROPOLIS_CHECK =
  "M33 48L45 61L65 38C84 17 68 13 50 13C29 13 13 29 13 50C13 71 29 87 50 87C67 87 81 77 85.5 62";

const HIVE_CELL =
  "M83.8 49.3L83.8 39.9Q83.8 30.5 75.1 25.5L58.7 16Q50 11 41.3 16L24.9 25.5Q16.2 30.5 16.2 40.5L16.2 59.5Q16.2 69.5 24.9 74.5L41.3 84Q50 89 58.2 84.3L66.3 79.6";

export function ToolLogo({ tool, size }: ToolLogoProps) {
  switch (tool) {
    case "hive":
      return (
        <Svg width={size} height={size} viewBox="8 6 88 88">
          <Path
            d={HIVE_CELL}
            fill="none"
            stroke="#FEFEFC"
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={81.6} cy={68.2} r={11} fill="#F05A35" />
        </Svg>
      );
    case "polen":
      return (
        <Svg width={size} height={size} viewBox="8 8 84 84">
          <Path
            d="M18 80C30 72 50 68 58 54C66 40 56 26 45 32C34 38 40 58 56 58C68 58 72 42 74 36"
            fill="none"
            stroke="#FEFEFC"
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={78} cy={23} r={9} fill="#F2B533" />
        </Svg>
      );
    case "zumzum":
      return (
        <Svg width={size} height={size} viewBox="6 6 88 88">
          <Path
            d={ZUMZUM_WAVE}
            fill="none"
            stroke="#FEFEFC"
            strokeWidth={9}
            strokeLinecap="round"
          />
          <Circle cx={83} cy={50} r={10} fill="#FFC21A" />
        </Svg>
      );
    case "favo":
      return (
        <Svg width={size} height={size} viewBox="9 7 88 88">
          <Path
            d={FAVO_LETTER}
            fill="none"
            stroke="#FEFEFC"
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={77.8} cy={49.4} r={9.5} fill="#3FC3CF" />
        </Svg>
      );
    case "colmeia":
      return (
        <Svg width={size} height={size} viewBox="8 8 84 84">
          <Path
            d={COLMEIA_HIVE}
            fill="none"
            stroke="#FEFEFC"
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={50} cy={82} r={9.5} fill="#AFC1FE" />
        </Svg>
      );
    case "propolis":
      return (
        <Svg width={size} height={size} viewBox="7 6 88 88">
          <Path
            d={PROPOLIS_CHECK}
            fill="none"
            stroke="#FEFEFC"
            strokeWidth={9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={83.5} cy={41} r={10.5} fill="#B96C44" />
        </Svg>
      );
    case "revoada":
      return (
        <Svg width={size} height={size} viewBox="9.5 12 84 84">
          <G
            transform="rotate(-12 50 50)"
            fill="none"
            stroke="#FEFEFC"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path
              d="M21 58V48C21 10 79 10 79 48V62C79 78 71 85 62 85"
              strokeWidth={9}
            />
            <Path d="M21 52V63M79 52V63" strokeWidth={16} />
            <Circle cx={46} cy={85} r={9} fill="#F2B533" stroke="none" />
          </G>
        </Svg>
      );
    default:
      return (
        <Svg width={size} height={size} viewBox="8 8 84 84">
          <Text
            x={42}
            y={73}
            fill="#FEFEFC"
            fontFamily={fonts.extrabold}
            fontWeight="800"
            fontSize={66}
            textAnchor="middle"
          >
            {[...TOOLS[tool].name][0]?.toUpperCase()}
          </Text>
          <Circle cx={81.5} cy={64} r={9.5} fill={TOOLS[tool].tone.trace} />
        </Svg>
      );
  }
}
