export type UtcDateRange = {
  from?: string;
  to?: string;
};

const parseLocalDate = (value?: string): Date | null => {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
};

export const localDateRangeToUtc = (
  startDate?: string,
  endDate?: string,
): UtcDateRange | null => {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);

  if ((startDate && !start) || (endDate && !end)) return null;
  if (start && end && start > end) return null;

  return {
    ...(start
      ? {
          from: new Date(
            start.getFullYear(),
            start.getMonth(),
            start.getDate(),
          ).toISOString(),
        }
      : {}),
    ...(end
      ? {
          to: new Date(
            end.getFullYear(),
            end.getMonth(),
            end.getDate() + 1,
          ).toISOString(),
        }
      : {}),
  };
};

export const localMonthDateRange = (month: string) => {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return null;
  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  if (monthNumber < 1 || monthNumber > 12) return null;

  const end = new Date(year, monthNumber, 0);
  const startDate = `${match[1]}-${match[2]}-01`;
  const endDate = [
    end.getFullYear(),
    String(end.getMonth() + 1).padStart(2, "0"),
    String(end.getDate()).padStart(2, "0"),
  ].join("-");
  return localDateRangeToUtc(startDate, endDate);
};
