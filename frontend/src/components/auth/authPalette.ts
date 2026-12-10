import type { ResolvedTheme } from "../../context/ThemeContext";

const lightPalette = {
  primary: "#253C95",
  primaryContainer: "#3F55AE",
  secondary: "#00696B",
  background: "#FAF8FF",
  surface: "#FFFFFF",
  surfaceContainerLow: "#F2F3FF",
  surfaceContainer: "#EAEDFF",
  surfaceContainerHigh: "#E2E7FF",
  surfaceContainerLowest: "#FFFFFF",
  onSurface: "#131B2E",
  onSurfaceVariant: "#444652",
  outline: "#757683",
  outlineVariant: "#C5C5D4",
  secondaryContainer: "#96EEF0",
  tertiary: "#6A3700",
  warning: "#F59E0B",
  info: "#3B82F6",
  primaryFixed: "#DDE1FF",
  onSecondary: "#FFFFFF",
  onPrimary: "#FFFFFF",
  error: "#BA1A1A",
  cardShadow:
    "0 20px 60px rgba(37,60,149,0.08), 0 1px 3px rgba(37,60,149,0.06)",
  focusShadow: "0 0 0 3px rgba(37,60,149,0.12)",
  actionShadow: "0 4px 14px rgba(37,60,149,0.3)",
  actionHoverShadow: "0 6px 20px rgba(37,60,149,0.4)",
};

const darkPalette = {
  primary: "#B9C3FF",
  primaryContainer: "#7088FE",
  secondary: "#44E2CD",
  background: "#0E1323",
  surface: "#1E293B",
  surfaceContainerLow: "#161B2B",
  surfaceContainer: "#1A1F30",
  surfaceContainerHigh: "#25293A",
  surfaceContainerLowest: "#080D1D",
  onSurface: "#DEE1F9",
  onSurfaceVariant: "#C5C5D6",
  outline: "#8F909F",
  outlineVariant: "#444653",
  secondaryContainer: "#03C6B2",
  tertiary: "#FFB779",
  warning: "#FFB779",
  info: "#B9C3FF",
  primaryFixed: "#DEE1FF",
  onSecondary: "#003731",
  onPrimary: "#00218C",
  error: "#FFB4AB",
  cardShadow: "0 20px 60px rgba(0,0,0,0.5), 0 1px 3px rgba(0,0,0,0.3)",
  focusShadow: "0 0 0 3px rgba(185,195,255,0.25)",
  actionShadow: "0 4px 14px rgba(0,0,0,0.3)",
  actionHoverShadow: "0 6px 20px rgba(0,0,0,0.4)",
};

export function getAuthPalette(theme: ResolvedTheme) {
  return theme === "dark" ? darkPalette : lightPalette;
}
