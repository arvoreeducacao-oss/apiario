import { requireNativeView } from "expo";
import type { ComponentType } from "react";
import { Platform, View, type ViewProps } from "react-native";

export type Look = "light" | "dark";

export const KeyboardLook: ComponentType<ViewProps & { look: Look }> =
  Platform.OS === "ios" ? requireNativeView<ViewProps & { look: Look }>("KeyboardLook") : View;
