import { useState, useEffect } from "react";
import { Monitor, Moon, Sun, Check } from "lucide-react";
import { useTheme, type ThemeMode } from "../../context/ThemeContext";
import { Dropdown } from "../ui/dropdown/Dropdown";

const OPTIONS: {
  mode: ThemeMode;
  label: string;
  description: string;
  icon: typeof Sun;
}[] = [
  {
    mode: "light",
    label: "Light",
    description: "Bright surfaces",
    icon: Sun,
  },
  {
    mode: "dark",
    label: "Dark",
    description: "Slate console",
    icon: Moon,
  },
  {
    mode: "system",
    label: "System",
    description: "Match device",
    icon: Monitor,
  },
];

export const ThemeToggleButton: React.FC = () => {
  const { themeMode, setThemeMode, resolvedTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    if (isOpen) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const ActiveIcon =
    themeMode === "system" ? Monitor : resolvedTheme === "dark" ? Moon : Sun;

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Appearance theme"
        onClick={() => setIsOpen((o) => !o)}
        className="dropdown-toggle relative flex h-10 w-10 items-center justify-center rounded-lg text-[#444652] transition-colors hover:bg-[#E2E7FF] hover:text-[#131B2E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#253C95] dark:text-[#DEE1F9] dark:hover:bg-[#25293A] dark:hover:text-white dark:focus-visible:ring-[#B9C3FF]"
      >
        <ActiveIcon className="size-5" strokeWidth={1.75} />
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        className="w-56 overflow-hidden border-[#E8EAF0]! p-1.5 shadow-xl dark:border-white/10! dark:bg-[#111726]!"
      >
        <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF] dark:text-slate-500">
          Appearance
        </p>
        {OPTIONS.map(({ mode, label, description, icon: Icon }) => {
          const selected = themeMode === mode;
          return (
            <button
              key={mode}
              type="button"
              role="menuitemradio"
              aria-checked={selected}
              onClick={() => {
                setThemeMode(mode);
                setIsOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors ${
                selected
                  ? "bg-[var(--color-accent)]/12 bg-(--color-accent)/12 text-[#18181B] dark:text-white"
                  : "text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#18181B] dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-white"
              }`}
            >
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg border ${
                  selected
                    ? "border-[var(--color-accent)]/50 bg-[var(--color-accent)]/15 text-[var(--color-accent)]"
                    : "border-[#E8EAF0] bg-white dark:border-white/10 dark:bg-[#182032]"
                }`}
              >
                <Icon className="size-4" strokeWidth={1.75} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold">{label}</span>
                <span className="block text-[11px] font-medium opacity-70">
                  {description}
                </span>
              </span>
              {selected && (
                <Check
                  className="size-4 shrink-0 text-[var(--color-accent)]"
                  strokeWidth={2.5}
                />
              )}
            </button>
          );
        })}
      </Dropdown>
    </div>
  );
};
