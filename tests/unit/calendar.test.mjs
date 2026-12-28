import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarDays, isSupportedCalendarDate, localDateKey, parseCalendarDate, shiftCalendarDay, shiftCalendarMonth } from "../../src/lib/domain/tasks.ts";

const date = (value) => {
  const result = parseCalendarDate(value);
  assert.ok(result);
  return result;
};

test("calendar month contains six complete Sunday-first weeks", () => {
  const cells = calendarDays(date("2026-12-08"));
  assert.equal(cells.length, 42);
  assert.equal(cells[0].getDay(), 0);
  assert.equal(localDateKey(cells[0]), "2026-11-29");
  assert.equal(localDateKey(cells[41]), "2027-01-09");
  assert.equal(cells.filter((day) => day.getMonth() === 11).length, 31);
});

test("month navigation clamps dates at the end of a month", () => {
  assert.equal(localDateKey(shiftCalendarMonth(date("2027-01-31"), 1)), "2027-02-28");
  assert.equal(localDateKey(shiftCalendarMonth(date("2028-01-31"), 1)), "2028-02-29");
  assert.equal(localDateKey(shiftCalendarMonth(date("2026-12-31"), 1)), "2027-01-31");
  assert.equal(localDateKey(shiftCalendarMonth(date("2028-02-29"), 12)), "2029-02-28");
});

test("calendar input rejects invalid days and retains the supported year range", () => {
  for (const value of ["2027-02-29", "2026-02-31", "2026-2-1", "0000-01-01", "10000-01-01", "not a date"]) assert.equal(parseCalendarDate(value), null);
  assert.equal(localDateKey(date("0001-01-01")), "0001-01-01");
  assert.equal(localDateKey(date("0099-12-31")), "0099-12-31");
  assert.equal(isSupportedCalendarDate(shiftCalendarDay(date("0001-01-01"), -1)), false);
  assert.equal(isSupportedCalendarDate(shiftCalendarDay(date("9999-12-31"), 1)), false);
  assert.equal(localDateKey(shiftCalendarDay(date("2026-12-31"), 1)), "2027-01-01");
});
