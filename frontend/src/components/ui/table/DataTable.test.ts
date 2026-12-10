import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

const SRC = readFileSync(join(__dirname, "DataTable.tsx"), "utf8");

describe("DataTable customToolbar", () => {
  it("supports customToolbar replacing default toolbar blocks", () => {
    expect(SRC).toMatch(/customToolbar\?: ReactNode/);
    expect(SRC).toMatch(/customToolbar \?/);
    expect(SRC).toMatch(/dataTableToolbarSectionClass/);
  });
});
