import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { DataTableSortOrder } from "./data-table.types";
import type { ReactNode } from "react";
import { formatTableHeaderLabel } from "./formatTableHeaderLabel";

type Props = {
  label: ReactNode;
  sortable?: boolean;
  active?: boolean;
  sortOrder?: DataTableSortOrder;
  onSort?: () => void;
  className?: string;
  variant?: "default" | "finflow";
};

export default function DataTableSortHeader({
  label,
  sortable = false,
  active = false,
  sortOrder = "ASC",
  onSort,
  className = "",
  variant = "default",
}: Props) {
  const displayLabel =
    typeof label === "string" ? formatTableHeaderLabel(label) : label;
  const base = `px-4 py-3.5 text-left text-[11px] font-semibold tracking-wider ${
    variant === "finflow"
      ? "text-[#757683] dark:text-[#8F909F]"
      : "text-[var(--color-text-secondary)]"
  } ${className}`;

  if (!sortable) {
    return <th className={base}>{displayLabel}</th>;
  }

  const Icon = !active
    ? ArrowUpDown
    : sortOrder === "ASC"
      ? ArrowUp
      : ArrowDown;

  return (
    <th className={base}>
      <button
        type="button"
        onClick={onSort}
        className={`inline-flex items-center gap-1.5 rounded-md transition-colors ${
          variant === "finflow"
            ? "hover:text-[#131B2E] dark:hover:text-[#DEE1F9]"
            : "hover:text-[var(--color-text-primary)]"
        } ${
          active
            ? variant === "finflow"
              ? "text-[#131B2E] dark:text-[#DEE1F9]"
              : "text-[var(--color-text-primary)]"
            : ""
        }`}
      >
        <span>{displayLabel}</span>
        <Icon
          className={`h-3.5 w-3.5 shrink-0 ${
            variant === "finflow"
              ? active
                ? "text-[#253C95] opacity-100 dark:text-[#B9C3FF]"
                : "text-[#757683] opacity-50 dark:text-[#8F909F]"
              : active
                ? "text-[var(--color-accent)] opacity-100"
                : "opacity-50"
          }`}
          aria-hidden
        />
      </button>
    </th>
  );
}
