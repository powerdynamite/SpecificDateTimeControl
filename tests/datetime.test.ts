import { test } from "node:test";
import assert from "node:assert/strict";
import { combine, parseBound, sameMinute, toDateInput, toTimeInput, toUserWallClock, validate } from "../SpecificDatePicker/datetime.ts";

const now = new Date(2025, 5, 15, 10, 30); // 15 Jun 2025 10:30 local

test("input formats use local time", () => {
    const d = new Date(2025, 0, 5, 7, 3);
    assert.equal(toDateInput(d), "2025-01-05");
    assert.equal(toTimeInput(d), "07:03");
});

test("combine", () => {
    assert.deepEqual(combine("2025-02-28", "23:59"), new Date(2025, 1, 28, 23, 59));
    assert.equal(combine("2025-02-30", "10:00"), null);
    assert.equal(combine("2025-02-28", ""), null);
    assert.equal(combine("", "10:00"), null);
    assert.deepEqual(combine("2025-02-28", "10:00:00"), new Date(2025, 1, 28, 10, 0));
});

test("bounds: ISO dates, date-times and day offsets", () => {
    assert.deepEqual(parseBound("2025-01-31", "min", now), new Date(2025, 0, 31));
    assert.deepEqual(parseBound("2025-01-31", "max", now), new Date(2025, 0, 31, 23, 59, 59, 999));
    assert.deepEqual(parseBound("2025-01-31T09:30", "min", now), new Date(2025, 0, 31, 9, 30));
    assert.deepEqual(parseBound("0", "min", now), now);
    assert.deepEqual(parseBound("-7", "min", now), new Date(now.getTime() - 7 * 86400000));
    assert.deepEqual(parseBound("+30", "max", now), new Date(now.getTime() + 30 * 86400000));
    assert.deepEqual(parseBound("2025-01-31T09:30:00Z", "min", now), new Date(Date.UTC(2025, 0, 31, 9, 30)));
    assert.equal(parseBound("", "min", now), undefined);
    assert.equal(parseBound("next week", "min", now), undefined);
});

test("never saves a date without a time", () => {
    assert.deepEqual(validate("", ""), { value: null });
    assert.deepEqual(validate("2025-06-20", ""), { value: null, error: { key: "Error_NeedTime" } });
    assert.deepEqual(validate("", "09:00"), { value: null, error: { key: "Error_NeedDate" } });
    assert.deepEqual(validate("2025-06-20", "09:00"), { value: new Date(2025, 5, 20, 9, 0) });
});

test("range and step", () => {
    const min = parseBound("0", "min", now)!; // now, 10:30
    const max = parseBound("2025-06-30", "max", now)!;
    assert.equal(validate("2025-06-15", "10:30", min, max).error, undefined, "now itself is allowed");
    assert.equal(validate("2025-06-15", "10:29", min, max).error?.key, "Error_Before");
    assert.equal(validate("2025-06-30", "23:59", min, max).error, undefined, "whole last day allowed");
    assert.equal(validate("2025-07-01", "00:00", min, max).error?.key, "Error_After");
    assert.equal(validate("2025-06-20", "09:15", undefined, undefined, 15).error, undefined);
    assert.deepEqual(validate("2025-06-20", "09:10", undefined, undefined, 15).error, { key: "Error_Step", step: 15 });
});

test("wall clock conversion matches the original control", () => {
    const raw = new Date(Date.UTC(2025, 5, 15, 12, 0));
    // When the user's Power Apps time zone equals the browser's, the time is unchanged.
    assert.equal(toUserWallClock(raw, -raw.getTimezoneOffset()).getTime(), raw.getTime());
    // Shown time = raw + (user offset + browser getTimezoneOffset)
    assert.equal(toUserWallClock(raw, 120).getTime(), raw.getTime() + (120 + raw.getTimezoneOffset()) * 60000);
});

test("sameMinute", () => {
    assert.ok(sameMinute(null, null));
    assert.ok(!sameMinute(null, now));
    assert.ok(sameMinute(new Date(2025, 0, 1, 9, 0, 10), new Date(2025, 0, 1, 9, 0, 50)));
});
