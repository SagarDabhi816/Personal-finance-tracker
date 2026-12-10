/**
 * Display wallet / order quantities as whole grams.
 *
 * Storage remains numeric(18,6) ("0.000000"). The business quantity is an
 * integer gram count. Do not treat scale-6 zeros as fractional gold.
 */
export function formatWholeGrams(
  value: string | number | null | undefined,
): string {
  if (value == null || value === "") return "—";
  const whole = toWholeGramsInput(value);
  if (!/^-?\d+$/.test(whole)) return `${String(value).trim()} g`;
  return `${whole} g`;
}

/** Normalize a scale-6 gram string to an integer input, e.g. "100.000000" → "100". */
export function toWholeGramsInput(
  value: string | number | null | undefined,
): string {
  if (value == null || value === "") return "";
  const trimmed = String(value).trim();
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return trimmed;
  const [whole, frac = ""] = trimmed.split(".");
  if (frac !== "" && !/^0+$/.test(frac)) return trimmed;
  const negative = whole.startsWith("-");
  const unsigned = negative ? whole.slice(1) : whole;
  const normalized = unsigned.replace(/^0+(?=\d)/, "") || "0";
  return negative && normalized !== "0" ? `-${normalized}` : normalized;
}
