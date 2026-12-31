import { requireNativeView } from "expo";
import type { ComponentType } from "react";
import { type NativeSyntheticEvent, Platform, type ViewProps } from "react-native";

export type SystemBarAction = { id: string; label: string; icon: string };

export type SystemBarPlace = SystemBarAction & { iconOn: string; badge: number };

export type SystemBarContent = {
  items: SystemBarPlace[];
  active?: string;
  action?: SystemBarAction;
};

type SystemBarProps = ViewProps & {
  bar: SystemBarContent;
  up: boolean;
  look: "light" | "dark";
  onChoose: (event: NativeSyntheticEvent<{ id: string }>) => void;
  onCover: (event: NativeSyntheticEvent<{ height: number }>) => void;
};

const FIRST_IOS = 26;

export const SystemBar: ComponentType<SystemBarProps> | null =
  Platform.OS === "ios" && Number.parseInt(Platform.Version, 10) >= FIRST_IOS
    ? requireNativeView<SystemBarProps>("SystemBar")
    : null;
