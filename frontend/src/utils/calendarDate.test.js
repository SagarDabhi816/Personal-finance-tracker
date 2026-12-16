import assert from "node:assert/strict";
import test from "node:test";
import { isValidNotFutureCalendarDate } from "./calendarDate.js";

test("accepts past and current calendar dates", () => {
  assert.equal(isValidNotFutureCalendarDate("2026-11-30", "2026-12-11"), true);
  assert.equal(isValidNotFutureCalendarDate("2026-12-10", "2026-12-11"), true);
  assert.equal(isValidNotFutureCalendarDate("2026-12-11", "2026-12-11"), true);
  assert.equal(isValidNotFutureCalendarDate("2026-06-11", "2026-12-11"), true);
});

test("rejects future calendar dates", () => {
  assert.equal(isValidNotFutureCalendarDate("2026-12-12", "2026-12-11"), false);
  assert.equal(isValidNotFutureCalendarDate("2027-06-11", "2026-12-11"), false);
});

test("rejects malformed or impossible calendar dates", () => {
  assert.equal(isValidNotFutureCalendarDate("30/11/2026", "2026-12-11"), false);
  assert.equal(isValidNotFutureCalendarDate("2026-02-30", "2026-12-11"), false);
  assert.equal(isValidNotFutureCalendarDate("2026-1-01", "2026-12-11"), false);
});

test("compares calendar dates without shifting them across time zones", () => {
  assert.equal(isValidNotFutureCalendarDate("2026-12-11", "2026-12-11"), true);
  assert.equal(isValidNotFutureCalendarDate("2026-12-12", "2026-12-11"), false);
});
