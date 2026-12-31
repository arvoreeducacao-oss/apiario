import { Platform } from "react-native";

export const colors = {
  background: "#0B0705",
  bar: "#17110E",
  text: "#FFF9F4",
  textMuted: "rgba(255, 249, 244, 0.72)",
  textFaint: "rgba(255, 249, 244, 0.6)",
  hairline: "rgba(255, 255, 255, 0.14)",
  surface: "rgba(255, 255, 255, 0.07)",
  panel: "#1A120E",
  danger: "#FF9C8A",
  accent: "#F08A43",
  accentTop: "#FFA867",
  accentBottom: "#EE7A30",
  onAccent: "#1B120C",
  auroraOrange: "#8A4A1E",
  auroraPurple: "#4E3272",
  auroraTeal: "#0C5860",
} as const;

export const fonts = {
  medium: Platform.select({ ios: "Figtree-Medium", default: "Figtree_500Medium" }),
  semibold: Platform.select({
    ios: "Figtree-SemiBold",
    default: "Figtree_600SemiBold",
  }),
  extrabold: Platform.select({
    ios: "Figtree-ExtraBold",
    default: "Figtree_800ExtraBold",
  }),
} as const;
