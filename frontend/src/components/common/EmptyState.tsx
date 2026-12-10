import React from "react";
import { FolderOpen } from "lucide-react";
import Button from "../ui/button/Button";

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  variant?: "default" | "finflow";
}

const EmptyState: React.FC<EmptyStateProps> = ({
  title = "No data available",
  description = "There are no records matching your request or criteria at this time.",
  icon,
  actionLabel,
  onAction,
  className = "",
  variant = "default",
}) => {
  const isFinflow = variant === "finflow";

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl p-8 text-center transition-colors duration-200 ${
        isFinflow
          ? "border border-[#C5C5D4]/30 bg-white dark:border-[#2D3A54] dark:bg-[#080D1D]"
          : "rounded-2xl border border-dashed border-[#E8EAF0] bg-[#F8F9FB] dark:border-white/[0.08] dark:bg-[#090D16]/60"
      } ${className}`}
    >
      <div
        className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl shadow-xs ${
          isFinflow
            ? "border border-[#C5C5D4]/30 bg-[#F2F3FF] text-[#253C95] dark:border-[#2D3A54] dark:bg-[#161B2B] dark:text-[#B9C3FF]"
            : "border border-[#E8EAF0] bg-white text-[var(--color-accent)] dark:border-white/[0.08] dark:bg-slate-800"
        }`}
      >
        {icon || <FolderOpen className="h-6 w-6" />}
      </div>
      <h4
        className={`text-sm font-bold tracking-wide ${
          isFinflow ? "text-[#131B2E] dark:text-[#DEE1F9]" : "text-[#18181B] dark:text-white"
        }`}
      >
        {title}
      </h4>
      <p
        className={`mt-1 max-w-sm text-xs leading-relaxed ${
          isFinflow ? "text-[#444652] dark:text-[#C5C5D6]" : "text-[#6B7280] dark:text-gray-400"
        }`}
      >
        {description}
      </p>
      {actionLabel && onAction && (
        <div className="mt-4">
          <Button variant="primary" onClick={onAction} className="text-xs">
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
};

export default EmptyState;
