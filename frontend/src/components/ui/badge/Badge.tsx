import React from "react";

type BadgeVariant = "light" | "solid" | "outline";
type BadgeSize = "sm" | "md";
type BadgeColor =
  | "primary"
  | "success"
  | "error"
  | "warning"
  | "info"
  | "neutral";

interface BadgeProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  color?: BadgeColor;
  withDot?: boolean;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const Badge: React.FC<BadgeProps> = ({
  variant = "light",
  color = "primary",
  size = "md",
  withDot = false,
  startIcon,
  endIcon,
  children,
  className = "",
}) => {
  const baseStyles =
    "inline-flex items-center justify-center font-semibold rounded-full tracking-wide transition-colors";

  const sizeStyles = {
    sm: "px-2 py-0.5 text-[10px]",
    md: "px-2.5 py-0.5 text-xs",
  };

  const dotColors: Record<BadgeColor, string> = {
    primary: "bg-[var(--color-accent)]",
    success: "bg-[#22C55E]",
    error: "bg-[#EF4444]",
    warning: "bg-[#F59E0B]",
    info: "bg-[#3B82F6]",
    neutral: "bg-gray-400 dark:bg-gray-500",
  };

  const variants: Record<BadgeVariant, Record<BadgeColor, string>> = {
    light: {
      primary:
        "bg-[var(--color-accent)]/15 text-[var(--color-accent)] border border-[var(--color-accent)]/30",
      success:
        "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30",
      error:
        "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30",
      warning:
        "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30",
      info: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30",
      neutral:
        "bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-slate-700",
    },
    solid: {
      primary: "bg-[var(--color-accent)] text-[var(--color-accent-text)]",
      success: "bg-[#22C55E] text-white",
      error: "bg-[#EF4444] text-white",
      warning: "bg-[#F59E0B] text-white",
      info: "bg-[#3B82F6] text-white",
      neutral: "bg-gray-800 text-white dark:bg-slate-700",
    },
    outline: {
      primary:
        "bg-transparent text-[var(--color-accent)] border border-[var(--color-accent)]/50",
      success:
        "bg-transparent text-emerald-600 dark:text-emerald-400 border border-emerald-500/50",
      error:
        "bg-transparent text-rose-600 dark:text-rose-400 border border-rose-500/50",
      warning:
        "bg-transparent text-amber-600 dark:text-amber-400 border border-amber-500/50",
      info: "bg-transparent text-blue-600 dark:text-blue-400 border border-blue-500/50",
      neutral:
        "bg-transparent text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-slate-700",
    },
  };

  const sizeClass = sizeStyles[size];
  const colorStyles = variants[variant][color];

  return (
    <span className={`${baseStyles} ${sizeClass} ${colorStyles} ${className}`}>
      {withDot && (
        <span
          className={`w-1.5 h-1.5 rounded-full mr-1.5 ${dotColors[color]}`}
        />
      )}
      {startIcon && <span className="mr-1">{startIcon}</span>}
      {children}
      {endIcon && <span className="ml-1">{endIcon}</span>}
    </span>
  );
};

export default Badge;
