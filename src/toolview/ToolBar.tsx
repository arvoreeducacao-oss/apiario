import { useMemo } from "react";
import { StyleSheet } from "react-native";

import { SystemBar } from "../../modules/system-bar";
import { drawBarIcon } from "./barIcon";
import { type PageBar, systemBarOf } from "./pageBar";

type ToolBarProps = {
  bar: PageBar;
  up: boolean;
  look: "light" | "dark";
  onChoose: (id: string) => void;
  onCover: (height: number) => void;
};

export function ToolBar({ bar, up, look, onChoose, onCover }: ToolBarProps) {
  const drawn = useMemo(() => systemBarOf(bar, drawBarIcon), [bar]);
  if (!SystemBar) {
    return null;
  }
  return (
    <SystemBar
      bar={drawn}
      up={up}
      look={look}
      onChoose={({ nativeEvent }) => onChoose(nativeEvent.id)}
      onCover={({ nativeEvent }) => onCover(nativeEvent.height)}
      style={StyleSheet.absoluteFill}
    />
  );
}
