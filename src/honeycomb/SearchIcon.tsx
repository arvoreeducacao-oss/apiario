import Svg, { Path } from "react-native-svg";

type SearchIconProps = { size: number; color: string };

export function SearchIcon({ size, color }: SearchIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256">
      <Path
        fill={color}
        d="M232.49 215.51 185 168a92.12 92.12 0 1 0-17 17l47.53 47.54a12 12 0 0 0 17-17ZM44 112a68 68 0 1 1 68 68 68.07 68.07 0 0 1-68-68Z"
      />
    </Svg>
  );
}
