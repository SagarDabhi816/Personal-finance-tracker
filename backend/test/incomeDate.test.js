const test = require("node:test");
const assert = require("node:assert/strict");
const { isFutureIncomeDate } = require("../src/utils/incomeDate.js");

test("income calendar-date validation respects the supplied UTC offset", () => {
  const now = new Date("2026-12-09T18:34:00.000Z");

  assert.equal(
    isFutureIncomeDate("2026-12-10T23:59:00+05:30", now),
    false,
  );
  assert.equal(
    isFutureIncomeDate("2026-12-11T00:01:00+05:30", now),
    true,
  );
  assert.equal(
    isFutureIncomeDate("2026-12-09T23:59:00+05:30", now),
    false,
  );
});

test("income calendar-date validation rejects malformed dates and offsets", () => {
  assert.equal(isFutureIncomeDate("2026-02-31T12:00:00Z"), null);
  assert.equal(isFutureIncomeDate("2026-12-10T12:00:00+14:30"), null);
  assert.equal(isFutureIncomeDate("2026-12-10T12:00:00"), null);
  assert.equal(isFutureIncomeDate("not-a-date"), null);
});
