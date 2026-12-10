import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import SkeletonLoader from "../../common/SkeletonLoader";
import EmptyState from "../../common/EmptyState";
import Select from "../../form/Select";
import DataTableSortHeader from "./DataTableSortHeader";
import type {
  DataTableColumn,
  DataTableFilterField,
  DataTableMeta,
  DataTableSortOrder,
} from "./data-table.types";
import { DEFAULT_PAGE_SIZE_OPTIONS } from "./data-table.types";
import {
  dataTableControlClass,
  dataTableToolbarSectionClass,
} from "./dataTableToolbarStyles";

export type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  variant?: "default" | "finflow";
  rowClassName?: (row: T) => string;
  loading?: boolean;
  meta: DataTableMeta;
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filterFields?: DataTableFilterField[];
  filterValues?: Record<string, string>;
  onFilterChange?: (id: string, value: string) => void;
  onClearFilters?: () => void;
  sortBy?: string;
  sortOrder?: DataTableSortOrder;
  onSort?: (columnId: string) => void;
  pageSizeOptions?: readonly number[];
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  /** Optional row right-click / actions binding */
  onRowContextMenu?: (
    event: React.MouseEvent,
    row: T,
  ) => void;
  toolbarExtra?: ReactNode;
  /** Full-width block below the primary toolbar row (search + dropdown filters). */
  toolbarSecondary?: ReactNode;
  /** Replaces the default search/filter toolbar and toolbarSecondary (e.g. Orders). */
  customToolbar?: ReactNode;
  /** Skip client-side filtering and sorting when the API owns those operations. */
  serverSide?: boolean;
};

const controlClass = dataTableControlClass;

export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  variant = "default",
  rowClassName,
  loading = false,
  meta,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search…",
  filterFields = [],
  filterValues = {},
  onFilterChange,
  onClearFilters,
  sortBy,
  sortOrder = "DESC",
  onSort,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onPageChange,
  onLimitChange,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting search or filters.",
  emptyActionLabel,
  onEmptyAction,
  onRowContextMenu,
  toolbarExtra,
  toolbarSecondary,
  customToolbar,
  serverSide = false,
}: DataTableProps<T>) {
  const isFinflow = variant === "finflow";
  const hasActiveFilters =
    Boolean(searchValue.trim()) ||
    Object.values(filterValues).some((v) => Boolean(v));

  const filteredRows = useMemo(() => {
    if (serverSide) return rows;
    let result = rows;
    for (const [key, value] of Object.entries(filterValues)) {
      if (!value) continue;
      result = result.filter((row: any) => {
        let rowVal = row[key];
        if (rowVal === undefined && key === "roleId") {
          rowVal = row.role?.id;
        }
        if (rowVal === undefined) return true;
        return String(rowVal).toUpperCase() === String(value).toUpperCase();
      });
    }
    return result;
  }, [rows, filterValues, serverSide]);

  const sortedRows = useMemo(() => {
    if (serverSide) return filteredRows;
    if (!sortBy || filteredRows.length <= 1) return filteredRows;
    return [...filteredRows].sort((a, b) => {
      let aVal: any = (a as any)[sortBy];
      let bVal: any = (b as any)[sortBy];

      if (aVal === undefined && sortBy === "roleName") {
        aVal = (a as any).role?.name;
        bVal = (b as any).role?.name;
      }

      if (aVal === bVal) return 0;
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;

      let comparison = 0;
      if (typeof aVal === "number" && typeof bVal === "number") {
        comparison = aVal - bVal;
      } else if (typeof aVal === "boolean" && typeof bVal === "boolean") {
        comparison = (aVal ? 1 : 0) - (bVal ? 1 : 0);
      } else {
        const aStr = String(aVal);
        const bStr = String(bVal);
        const aDate = Date.parse(aStr);
        const bDate = Date.parse(bStr);
        if (
          !isNaN(aDate) &&
          !isNaN(bDate) &&
          aStr.includes("-") &&
          bStr.includes("-")
        ) {
          comparison = aDate - bDate;
        } else {
          comparison = aStr.localeCompare(bStr, undefined, {
            numeric: true,
            sensitivity: "base",
          });
        }
      }

      return sortOrder === "DESC" ? -comparison : comparison;
    });
  }, [filteredRows, sortBy, sortOrder, serverSide]);

  const rangeStart =
    meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const rangeEnd = Math.min(meta.page * meta.limit, meta.total);

  return (
    <div
      className={`min-w-0 max-w-full overflow-hidden transition-colors duration-200 ${
        isFinflow
          ? "rounded-xl border border-[#C5C5D4]/40 bg-white shadow-sm dark:border-[#2D3A54]/50 dark:bg-[#080D1D] dark:shadow-none"
          : "rounded-2xl border border-[var(--color-border)] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:bg-[#111726] dark:shadow-none"
      }`}
    >
      {customToolbar ? (
        <div
          className={`overflow-visible ${
            isFinflow
              ? "border-b border-[#C5C5D4]/40 dark:border-[#2D3A54]"
              : dataTableToolbarSectionClass
          }`}
        >
          {customToolbar}
        </div>
      ) : (
        <>
          <div
            className={`flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between ${dataTableToolbarSectionClass}`}
          >
            <div className="relative min-w-0 w-full flex-1 sm:min-w-[220px] sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className={`${controlClass} w-full py-2 pr-3 pl-9 placeholder:text-[var(--color-text-muted)]`}
              />
            </div>

            <div className="flex min-w-0 w-full flex-wrap items-center gap-2 sm:w-auto">
              {filterFields.map((field) =>
                field.type === "select" ? (
                  <div key={field.id} className="min-w-[10rem]">
                    <Select
                      size="sm"
                      showSearch={false}
                      placeholder={field.label}
                      value={filterValues[field.id] ?? ""}
                      options={(field.options ?? []).map((opt) => ({
                        value: opt.value,
                        label: opt.label,
                      }))}
                      onChange={(val) => {
                        const selected = Array.isArray(val) ? val[0] : val;
                        onFilterChange?.(field.id, selected);
                      }}
                      clearable
                    />
                  </div>
                ) : (
                  <input
                    key={field.id}
                    type="text"
                    aria-label={field.label}
                    value={filterValues[field.id] ?? ""}
                    placeholder={field.placeholder ?? field.label}
                    onChange={(e) => onFilterChange?.(field.id, e.target.value)}
                    className={`${controlClass} w-full min-w-0 sm:w-40`}
                  />
                ),
              )}

              {hasActiveFilters && onClearFilters && (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-secondary)] transition hover:bg-black/[0.03] hover:text-[var(--color-text-primary)] dark:hover:bg-white/[0.05] dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}

              {toolbarExtra}
            </div>
          </div>

          {toolbarSecondary ? (
            <div className="overflow-visible border-t border-[var(--color-border)] px-4 pb-4 pt-3">
              {toolbarSecondary}
            </div>
          ) : null}
        </>
      )}

      <div className="overflow-x-auto">
        {loading ? (
          <div className="p-4">
            <SkeletonLoader
              type="table"
              variant={isFinflow ? "finflow" : "default"}
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={emptyTitle}
              description={emptyDescription}
              actionLabel={emptyActionLabel}
              onAction={onEmptyAction}
              variant={isFinflow ? "finflow" : "default"}
            />
          </div>
        ) : (
          <table
            className={`text-left ${
              isFinflow
                ? "min-w-[1100px] w-full text-sm text-[#131B2E] dark:text-[#DEE1F9]"
                : "min-w-full text-xs text-[var(--color-text-primary)]"
            }`}
          >
            <thead
              className={`data-table-head border-b ${
                isFinflow
                  ? "border-[#C5C5D4]/50 !bg-[#F2F3FF] text-[#757683] dark:border-[#2D3A54] dark:!bg-[#161B2B] dark:text-[#8F909F]"
                  : "border-[var(--color-border)] !bg-[#EDE8DE] dark:!bg-[#0B101A]"
              }`}
            >
              <tr>
                {columns.map((col) => (
                  <DataTableSortHeader
                    key={col.id}
                    label={col.header}
                    sortable={col.sortable}
                    active={sortBy === col.id}
                    sortOrder={sortOrder}
                    onSort={() => onSort?.(col.id)}
                    className={col.headerClassName}
                    variant={isFinflow ? "finflow" : "default"}
                  />
                ))}
              </tr>
            </thead>
            <tbody
              className={
                isFinflow
                  ? "divide-y divide-[#C5C5D4]/40 bg-white dark:divide-[#2D3A54] dark:bg-[#080D1D]"
                  : "divide-y divide-[var(--color-divider)] bg-white dark:bg-transparent"
              }
            >
              {sortedRows.map((row) => (
                <tr
                  key={rowKey(row)}
                  className={`transition-colors ${
                    isFinflow
                      ? "hover:bg-[#FAF8FF]/70 dark:hover:bg-[#161B2B]"
                      : "hover:bg-[#F8F5EE]/80 dark:hover:bg-white/[0.03]"
                  } ${rowClassName?.(row) ?? ""}`}
                  onContextMenu={(e) => onRowContextMenu?.(e, row)}
                >
                  {columns.map((col) => (
                    <td
                      key={col.id}
                      className={`${
                        isFinflow
                          ? "px-4 py-4 text-[#444652] dark:text-[#C5C5D6]"
                          : "px-4 py-3.5 text-[var(--color-text-secondary)]"
                      } ${col.className ?? ""}`}
                    >
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div
        className={`flex flex-col gap-3 border-t px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
          isFinflow
            ? "border-[#C5C5D4]/40 bg-[#F2F3FF] text-xs text-[#757683] dark:border-[#2D3A54] dark:bg-[#161B2B] dark:text-[#8F909F]"
            : "border-[var(--color-border)] bg-[#F8F5EE] text-xs text-[var(--color-text-secondary)] dark:bg-[#090D16]"
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span>
            {meta.total === 0 ? (
              "0 results"
            ) : (
              <>
                Showing{" "}
                <span
                  className={`font-semibold ${
                    isFinflow
                      ? "text-[#131B2E] dark:text-[#DEE1F9]"
                      : "text-[var(--color-text-primary)]"
                  }`}
                >
                  {rangeStart}
                </span>
                –
                <span
                  className={`font-semibold ${
                    isFinflow
                      ? "text-[#131B2E] dark:text-[#DEE1F9]"
                      : "text-[var(--color-text-primary)]"
                  }`}
                >
                  {rangeEnd}
                </span>{" "}
                of{" "}
                <span
                  className={`font-semibold ${
                    isFinflow
                      ? "text-[#131B2E] dark:text-[#DEE1F9]"
                      : "text-[var(--color-text-primary)]"
                  }`}
                >
                  {meta.total}
                </span>
              </>
            )}
          </span>

          <div className="inline-flex items-center gap-2">
            <span
              className={`whitespace-nowrap ${
                isFinflow
                  ? "text-[#757683] dark:text-[#8F909F]"
                  : "text-[var(--color-text-muted)]"
              }`}
            >
              Rows per page
            </span>
            <div className="w-[5.5rem]">
              <Select
                size="sm"
                showSearch={false}
                value={String(meta.limit)}
                options={pageSizeOptions.map((n) => ({
                  value: String(n),
                  label: String(n),
                }))}
                onChange={(val) => {
                  const num = Number(Array.isArray(val) ? val[0] : val);
                  if (num > 0) onLimitChange(num);
                }}
                triggerClassName="!h-8 !px-2.5 !py-1 text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={meta.page <= 1 || loading}
            onClick={() => onPageChange(meta.page - 1)}
            aria-label="Previous page"
            className={`${
              isFinflow
                ? "h-8 w-8 rounded border-0 bg-transparent p-0 text-[#757683] transition-colors hover:bg-[#E2E7FF] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#8F909F] dark:hover:bg-[#25293A]"
                : "h-9 rounded-lg border border-[var(--color-border)] bg-white px-3 text-xs font-medium text-[var(--color-text-primary)] transition hover:bg-black/[0.03] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#111726] dark:hover:bg-white/[0.05]"
            }`}
          >
            {isFinflow ? <ChevronLeft className="h-4 w-4" /> : "Previous"}
          </button>
          <span
            className={`min-w-[5.5rem] text-center text-xs ${
              isFinflow
                ? "text-[#444652] dark:text-[#C5C5D6]"
                : "text-[var(--color-text-secondary)]"
            }`}
          >
            Page{" "}
            <span
              className={`font-semibold ${
                isFinflow
                  ? "text-[#131B2E] dark:text-[#DEE1F9]"
                  : "text-[var(--color-text-primary)]"
              }`}
            >
              {meta.page}
            </span>
            {" / "}
            <span
              className={`font-semibold ${
                isFinflow
                  ? "text-[#131B2E] dark:text-[#DEE1F9]"
                  : "text-[var(--color-text-primary)]"
              }`}
            >
              {Math.max(1, meta.totalPages)}
            </span>
          </span>
          <button
            type="button"
            disabled={meta.page >= meta.totalPages || loading}
            onClick={() => onPageChange(meta.page + 1)}
            aria-label="Next page"
            className={`${
              isFinflow
                ? "h-8 w-8 rounded border-0 bg-transparent p-0 text-[#757683] transition-colors hover:bg-[#E2E7FF] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#8F909F] dark:hover:bg-[#25293A]"
                : "h-9 rounded-lg border border-[var(--color-border)] bg-white px-3 text-xs font-medium text-[var(--color-text-primary)] transition hover:bg-black/[0.03] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#111726] dark:hover:bg-white/[0.05]"
            }`}
          >
            {isFinflow ? <ChevronRight className="h-4 w-4" /> : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
