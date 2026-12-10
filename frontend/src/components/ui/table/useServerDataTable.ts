import { useCallback, useMemo, useState } from "react";
import { useDebounce } from "../../../hooks/useDebounce";
import type {
  DataTableQueryState,
  DataTableSortOrder,
} from "./data-table.types";

const DEFAULT_LIMIT = 10;

export type UseServerDataTableOptions = {
  initialLimit?: number;
  initialSortBy?: string;
  initialSortOrder?: DataTableSortOrder;
  initialFilters?: Record<string, string>;
  debounceMs?: number;
};

export function useServerDataTable(options: UseServerDataTableOptions = {}) {
  const {
    initialLimit = DEFAULT_LIMIT,
    initialSortBy,
    initialSortOrder = "DESC",
    initialFilters,
    debounceMs = 400,
  } = options;

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(initialLimit);
  const [searchInput, setSearchInput] = useState("");
  const [sort, setSort] = useState<{
    sortBy?: string;
    sortOrder: DataTableSortOrder;
  }>({
    sortBy: initialSortBy,
    sortOrder: initialSortOrder,
  });
  const [filters, setFilters] = useState<Record<string, string>>(
    () => initialFilters ?? {},
  );
  const debouncedSearch = useDebounce(searchInput, debounceMs);

  const query: DataTableQueryState = useMemo(
    () => ({
      page,
      limit,
      search: debouncedSearch.trim(),
      sortBy: sort.sortBy,
      sortOrder: sort.sortOrder,
      filters,
    }),
    [page, limit, debouncedSearch, sort.sortBy, sort.sortOrder, filters],
  );

  const setFilter = useCallback((id: string, value: string) => {
    setFilters((prev) => {
      const next = { ...prev };
      if (!value) delete next[id];
      else next[id] = value;
      return next;
    });
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({});
    setSearchInput("");
    setPage(1);
  }, []);

  const toggleSort = useCallback((columnId: string) => {
    setSort((prev) => {
      if (prev.sortBy === columnId) {
        return {
          sortBy: columnId,
          sortOrder: prev.sortOrder === "ASC" ? "DESC" : "ASC",
        };
      }
      return {
        sortBy: columnId,
        sortOrder: "ASC",
      };
    });
  }, []);

  const onLimitChange = useCallback((next: number) => {
    setLimit(next);
    setPage(1);
  }, []);

  const onSearchChange = useCallback((value: string) => {
    setSearchInput(value);
    setPage(1);
  }, []);

  /** Stable key for server-side fetches (changes only on page, limit, or search updates; filters & sorting are handled in-memory on loaded data) */
  const fetchKey = useMemo(
    () => `${page}-${limit}-${debouncedSearch.trim()}`,
    [page, limit, debouncedSearch],
  );

  /** Build axios params for list endpoints using PaginationDto + filters. */
  const toApiParams = useCallback(() => {
    const params: Record<string, string | number> = {
      page: query.page,
      limit: query.limit,
      sortOrder: query.sortOrder,
    };
    if (query.sortBy) params.sortBy = query.sortBy;
    if (query.search) params.search = query.search;
    for (const [key, value] of Object.entries(query.filters)) {
      if (value) params[key] = value;
    }
    return params;
  }, [query]);

  return {
    query,
    fetchKey,
    searchInput,
    setSearchInput: onSearchChange,
    setPage,
    setLimit: onLimitChange,
    setFilter,
    clearFilters,
    toggleSort,
    toApiParams,
  };
}
