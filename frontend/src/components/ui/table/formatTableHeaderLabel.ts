/** Title Case for table headers; converts snake_case keys when needed. */
export function formatTableHeaderLabel(label: string): string {
  if (!label.includes("_")) {
    return label;
  }

  return label
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}
