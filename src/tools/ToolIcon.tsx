import { View } from "react-native";

import { ToolLogo } from "./ToolLogo";
import { TOOLS, type ToolId } from "./tools";

type ToolIconProps = { tool: ToolId; size: number };

export function ToolIcon({ tool, size }: ToolIconProps) {
  const { tile } = TOOLS[tool];
  const scale = tile === "transparent" ? 1 : 0.68;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.26,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: tile,
      }}
    >
      <ToolLogo tool={tool} size={size * scale} />
    </View>
  );
}
