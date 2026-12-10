"use client";

import type React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";
export type Theme = ResolvedTheme;

export type AccentPreset =
  | "gold"
  | "blue"
  | "green"
  | "purple"
  | "red"
  | "orange"
  | "teal";

export interface AccentConfig {
  name: string;
  primary: string;
  hover: string;
  text: string;
  subtle: string;
}

export const ACCENT_PRESETS: Record<AccentPreset, AccentConfig> = {
  gold: { name: "Gold", primary: "#D4AF37", hover: "#F5D76E", text: "#241320", subtle: "rgba(212, 175, 55, 0.15)" },
  blue: { name: "Blue", primary: "#3B82F6", hover: "#60A5FA", text: "#FFFFFF", subtle: "rgba(59, 130, 246, 0.15)" },
  green: { name: "Green", primary: "#10B981", hover: "#34D399", text: "#FFFFFF", subtle: "rgba(16, 185, 129, 0.15)" },
  purple: { name: "Purple", primary: "#8B5CF6", hover: "#A78BFA", text: "#FFFFFF", subtle: "rgba(139, 92, 246, 0.15)" },
  red: { name: "Red", primary: "#EF4444", hover: "#F87171", text: "#FFFFFF", subtle: "rgba(239, 68, 68, 0.15)" },
  orange: { name: "Orange", primary: "#F97316", hover: "#FB923C", text: "#FFFFFF", subtle: "rgba(249, 115, 22, 0.15)" },
  teal: { name: "Teal", primary: "#14B8A6", hover: "#2DD4BF", text: "#FFFFFF", subtle: "rgba(20, 184, 166, 0.15)" },
};

function resolveThemeMode(mode: ThemeMode): ResolvedTheme {
  if (mode === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return mode;
}

function hexToRgba(hex: string, alpha: number): string {
  const raw = hex.replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  const n = Number.parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

type ThemeContextType = {
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  theme: ResolvedTheme;
  setThemeMode: (mode: ThemeMode) => void;
  setTheme: (theme: ResolvedTheme) => void;
  toggleTheme: () => void;
  accent: AccentPreset;
  setAccent: (accent: AccentPreset) => void;
  accentConfig: AccentConfig;
  saveAppearance: () => Promise<void>;
  isSavingAppearance: boolean;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const stored = localStorage.getItem("finflow-theme");
    return stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
  });
  const [accent, setAccentState] = useState<AccentPreset>(() => {
    const stored = localStorage.getItem("finflow-accent");
    return stored && stored in ACCENT_PRESETS ? (stored as AccentPreset) : "gold";
  });
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolveThemeMode(themeMode));

  const applyDocumentTheme = useCallback((resolved: ResolvedTheme) => {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    document.documentElement.dataset.theme = resolved;
  }, []);

  const applyAccent = useCallback((nextAccent: AccentPreset) => {
    const config = ACCENT_PRESETS[nextAccent];
    const root = document.documentElement;
    root.style.setProperty("--color-accent", config.primary);
    root.style.setProperty("--color-accent-hover", config.hover);
    root.style.setProperty("--color-accent-text", config.text);
    root.style.setProperty("--color-accent-subtle", config.subtle);
    root.style.setProperty("--color-border", hexToRgba(config.primary, 0.18));
    root.dataset.accent = config.name.toLowerCase();
  }, []);

  useEffect(() => {
    const resolved = resolveThemeMode(themeMode);
    setResolvedTheme(resolved);
    applyDocumentTheme(resolved);
    localStorage.setItem("finflow-theme", themeMode);
  }, [themeMode, applyDocumentTheme]);

  useEffect(() => {
    if (themeMode !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      const resolved = resolveThemeMode("system");
      setResolvedTheme(resolved);
      applyDocumentTheme(resolved);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [themeMode, applyDocumentTheme]);

  useEffect(() => {
    applyAccent(accent);
    localStorage.setItem("finflow-accent", accent);
  }, [accent, applyAccent]);

  const setThemeMode = useCallback((mode: ThemeMode) => setThemeModeState(mode), []);
  const setTheme = useCallback((theme: ResolvedTheme) => setThemeModeState(theme), []);
  const toggleTheme = useCallback(
    () => setThemeModeState((current) => (resolveThemeMode(current) === "dark" ? "light" : "dark")),
    [],
  );
  const setAccent = useCallback((nextAccent: AccentPreset) => setAccentState(nextAccent), []);

  const value = useMemo(
    () => ({
      themeMode,
      resolvedTheme,
      theme: resolvedTheme,
      setThemeMode,
      setTheme,
      toggleTheme,
      accent,
      setAccent,
      accentConfig: ACCENT_PRESETS[accent],
      saveAppearance: async () => undefined,
      isSavingAppearance: false,
    }),
    [themeMode, resolvedTheme, setThemeMode, setTheme, toggleTheme, accent, setAccent],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
};
