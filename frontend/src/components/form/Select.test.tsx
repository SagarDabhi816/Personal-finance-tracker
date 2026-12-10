import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Select from "./Select";

describe("Select visible labels", () => {
  it("shows the placeholder instead of a raw UUID when options have not loaded", () => {
    const uuid = "550e8400-e29b-41d4-a716-446655440000";
    const html = renderToStaticMarkup(
      <Select
        data-testid="contract-select"
        value={uuid}
        placeholder="Loading official contracts…"
        options={[]}
        onChange={vi.fn()}
      />,
    );
    expect(html).toContain("Loading official contracts…");
    expect(html).not.toContain(uuid);
  });

  it("shows the human-readable option label once the selected id is in the list", () => {
    const uuid = "550e8400-e29b-41d4-a716-446655440000";
    const html = renderToStaticMarkup(
      <Select
        data-testid="contract-select"
        value={uuid}
        placeholder="Select official contract"
        options={[{ value: uuid, label: "SILVERM31AUG26FUT" }]}
        onChange={vi.fn()}
      />,
    );
    expect(html).toContain("SILVERM31AUG26FUT");
    expect(html).not.toContain(`>${uuid}<`);
  });
});
