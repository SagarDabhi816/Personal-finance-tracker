export const formatPaiseAsRupees = (paise: number | undefined): string => {
  const value = (paise || 0) / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(value);
};

export const paiseFromRupees = (value: string | number): number | null => {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;

  const paise = Math.round(parsed * 100);
  return Math.abs(parsed * 100 - paise) < 0.000001 ? paise : null;
};
