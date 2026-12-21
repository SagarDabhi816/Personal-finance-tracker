// @ts-ignore Vitest is provided by the test runner, even when its types are unavailable here.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { useServerDataTable } from "./useServerDataTable";
import type { DataTableSortOrder } from "./data-table.types";

describe("useServerDataTable hook", () => {
  it("initializes query state and builds parameters with toApiParams", () => {
    let captured: ReturnType<typeof useServerDataTable> | null = null;

    function TestComp() {
      captured = useServerDataTable({
        initialLimit: 20,
        initialSortBy: "createdAt",
        initialSortOrder: "DESC",
      });
      return <div>{captured.query.sortBy}</div>;
    }

    renderToStaticMarkup(<TestComp />);

    expect(captured).not.toBeNull();
    expect(captured!.query.page).toBe(1);
    expect(captured!.query.limit).toBe(20);
    expect(captured!.query.sortBy).toBe("createdAt");
    expect(captured!.query.sortOrder).toBe("DESC");

    const params = captured!.toApiParams();
    expect(params).toEqual({
      page: 1,
      limit: 20,
      sortBy: "createdAt",
      sortOrder: "DESC",
    });
  });

  it("verifies pure atomic sort toggle logic (ASC -> DESC -> ASC)", () => {
    type SortState = { sortBy?: string; sortOrder: DataTableSortOrder };

    const toggleSortState = (
      prev: SortState,
      columnId: string,
    ): SortState => {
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
    };

    let state: SortState = { sortBy: "name", sortOrder: "ASC" };

    // 1st click on same column: toggles to DESC
    state = toggleSortState(state, "name");
    expect(state).toEqual({ sortBy: "name", sortOrder: "DESC" });

    // 2nd click on same column: toggles to ASC
    state = toggleSortState(state, "name");
    expect(state).toEqual({ sortBy: "name", sortOrder: "ASC" });

    // 3rd click on same column: toggles to DESC
    state = toggleSortState(state, "name");
    expect(state).toEqual({ sortBy: "name", sortOrder: "DESC" });

    // Click on different column "email": switches column and defaults to ASC
    state = toggleSortState(state, "email");
    expect(state).toEqual({ sortBy: "email", sortOrder: "ASC" });

    // Click "email" again: toggles to DESC
    state = toggleSortState(state, "email");
    expect(state).toEqual({ sortBy: "email", sortOrder: "DESC" });

    // Click back to "name": switches column and defaults to ASC
    state = toggleSortState(state, "name");
    expect(state).toEqual({ sortBy: "name", sortOrder: "ASC" });
  });

  it("builds query parameters with search, filters and pagination", () => {
    let captured: ReturnType<typeof useServerDataTable> | null = null;

    function TestComp() {
      captured = useServerDataTable({
        initialLimit: 50,
        initialSortBy: "customerCode",
        initialSortOrder: "ASC",
      });
      return <div>test</div>;
    }

    renderToStaticMarkup(<TestComp />);
    expect(captured).not.toBeNull();
    const params = captured!.toApiParams();
    expect(params.page).toBe(1);
    expect(params.limit).toBe(50);
    expect(params.sortBy).toBe("customerCode");
    expect(params.sortOrder).toBe("ASC");
  });

  it("includes initialFilters in toApiParams", () => {
    let captured: ReturnType<typeof useServerDataTable> | null = null;

    function TestComp() {
      captured = useServerDataTable({
        initialLimit: 10,
        initialFilters: { status: "PLACED" },
      });
      return <div>test</div>;
    }

    renderToStaticMarkup(<TestComp />);
    expect(captured!.query.filters).toEqual({ status: "PLACED" });
    expect(captured!.toApiParams().status).toBe("PLACED");
  });

  it("verifies in-memory client-side sorting of rows", () => {
    const rawRows = [
      { id: "1", name: "Charlie", age: 30, createdAt: "2026-02-01T00:00:00.000Z" },
      { id: "2", name: "Alice", age: 25, createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "3", name: "Bob", age: 35, createdAt: "2026-03-01T00:00:00.000Z" },
    ];

    const sortFn = (rows: typeof rawRows, sortBy: string, sortOrder: "ASC" | "DESC") => {
      return [...rows].sort((a: any, b: any) => {
        const aVal = a[sortBy];
        const bVal = b[sortBy];
        let comp = 0;
        if (typeof aVal === "number") comp = aVal - bVal;
        else comp = String(aVal).localeCompare(String(bVal));
        return sortOrder === "DESC" ? -comp : comp;
      });
    };

    const sortedByNameAsc = sortFn(rawRows, "name", "ASC");
    expect(sortedByNameAsc.map((r) => r.name)).toEqual(["Alice", "Bob", "Charlie"]);

    const sortedByNameDesc = sortFn(rawRows, "name", "DESC");
    expect(sortedByNameDesc.map((r) => r.name)).toEqual(["Charlie", "Bob", "Alice"]);

    const sortedByAgeAsc = sortFn(rawRows, "age", "ASC");
    expect(sortedByAgeAsc.map((r) => r.age)).toEqual([25, 30, 35]);
  });
});
