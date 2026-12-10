import type { ReactNode } from "react";

export type DataTableSortOrder = "ASC" | "DESC";

export type DataTableColumn<T> = {
  /** Stable column id; used as sortBy when sortable */
  id: string;
  header: ReactNode;
  sortable?: boolean;
  className?: string;
  headerClassName?: string;
  /** Cell renderer */
  cell: (row: T) => ReactNode;
};

export type DataTableFilterOption = {
  label: string;
  value: string;
};

export type DataTableFilterField = {
  id: string;
  label: string;
  type: "select" | "text";
  options?: DataTableFilterOption[];
  placeholder?: string;
};

export type DataTableMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type DataTableQueryState = {
  page: number;
  limit: number;
  search: string;
  sortBy?: string;
  sortOrder: DataTableSortOrder;
  filters: Record<string, string>;
};

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;
