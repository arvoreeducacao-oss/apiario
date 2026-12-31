import { requireNativeView } from "expo";
import type { ComponentType } from "react";
import { Platform, View, type ViewProps } from "react-native";

export const InsetShield: ComponentType<ViewProps> =
  Platform.OS === "android" ? requireNativeView<ViewProps>("InsetShield") : View;
