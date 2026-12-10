import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

export default function AuthThemeToggle() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const Icon = isDark ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      title={`Switch to ${isDark ? "light" : "dark"} theme`}
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-[#C5C5D4]/50 bg-white/70 text-[#444652] shadow-sm transition-all duration-200 hover:bg-white hover:text-[#253C95] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#253C95] motion-reduce:transition-none motion-reduce:active:scale-100 dark:border-[#444653] dark:bg-[#161B2B]/80 dark:text-[#C5C5D6] dark:hover:bg-[#25293A] dark:hover:text-[#B9C3FF] dark:focus-visible:ring-[#B9C3FF]"
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}
