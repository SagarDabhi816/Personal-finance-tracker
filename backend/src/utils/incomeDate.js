const DATE_PATTERN =
  /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:\d{2})?)?$/;

const getCalendarDateAndOffset = (value) => {
  if (typeof value !== "string") return null;
  const match = DATE_PATTERN.exec(value);
  if (!match) return null;
  if (match[2] && !match[3]) return null;

  const date = new Date(`${match[1]}T00:00:00.000Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== match[1]
  ) {
    return null;
  }

  let offsetMinutes = 0;
  if (match[3] && match[3] !== "Z") {
    const [, sign, hours, minutes] = /^([+-])(\d{2}):(\d{2})$/.exec(match[3]);
    const offsetHours = Number(hours);
    const offsetRemainder = Number(minutes);
    if (
      offsetHours > 14 ||
      offsetRemainder > 59 ||
      (offsetHours === 14 && offsetRemainder !== 0)
    ) {
      return null;
    }
    offsetMinutes =
      (sign === "+" ? 1 : -1) * (offsetHours * 60 + offsetRemainder);
  }

  if (match[2]) {
    const parsedDate = new Date(value);
    if (Number.isNaN(parsedDate.getTime())) return null;
  }

  return { calendarDate: match[1], offsetMinutes };
};

const isFutureIncomeDate = (value, now = new Date()) => {
  const parsed = getCalendarDateAndOffset(value);
  if (!parsed) return null;
  const todayInTransactionOffset = new Date(
    now.getTime() + parsed.offsetMinutes * 60_000,
  )
    .toISOString()
    .slice(0, 10);
  return parsed.calendarDate > todayInTransactionOffset;
};

module.exports = {
  isFutureIncomeDate,
};
