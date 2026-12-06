/**
 * Pure date/time helpers, unit tested in tests/datetime.test.ts.
 * All Date values here are "wall clock" dates in the browser's local time, as the user typed them.
 */

const pad = (n: number) => String(n).padStart(2, "0");

/** YYYY-MM-DD in local time (what <input type="date"> uses). toISOString() would shift to UTC. */
export function toDateInput(d: Date): string {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** HH:MM in local time (what <input type="time"> uses). */
export function toTimeInput(d: Date): string {
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Combines the two input values into a local Date, or null if either part is missing or invalid. */
export function combine(date: string, time: string): Date | null {
    const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    const tm = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(time);
    if (!dm || !tm) return null;
    const d = new Date(+dm[1], +dm[2] - 1, +dm[3], +tm[1], +tm[2]);
    // Reject impossible dates such as 2025-02-30 that Date would roll over.
    if (d.getMonth() !== +dm[2] - 1 || d.getDate() !== +dm[3]) return null;
    return d;
}

/**
 * Reads the Earliest/Latest date properties:
 *   "2025-01-31"        a date (local). As the latest date it means the end of that day.
 *   "2025-01-31T09:30"  a date and time (local)
 *   "-7", "0", "30"     days from now
 * Returns undefined for empty or unreadable input.
 */
export function parseBound(input: string | null | undefined, kind: "min" | "max", now: Date = new Date()): Date | undefined {
    const s = (input ?? "").trim();
    if (!s) return undefined;
    if (/^[-+]?\d+(\.\d+)?$/.test(s)) return new Date(now.getTime() + Number(s) * 86400000);
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (dateOnly) {
        const [y, m, d] = [+dateOnly[1], +dateOnly[2] - 1, +dateOnly[3]];
        return kind === "max" ? new Date(y, m, d, 23, 59, 59, 999) : new Date(y, m, d);
    }
    const local = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})$/.exec(s);
    if (local) return new Date(+local[1], +local[2] - 1, +local[3], +local[4], +local[5]);
    const any = new Date(s); // other ISO forms, e.g. with a time zone
    return Number.isNaN(any.getTime()) ? undefined : any;
}

export type ValidationError =
    | { key: "Error_NeedTime" }
    | { key: "Error_NeedDate" }
    | { key: "Error_Before"; bound: Date }
    | { key: "Error_After"; bound: Date }
    | { key: "Error_Step"; step: number };

export interface Validation {
    /** The value to save: a Date, or null to clear the field. */
    value: Date | null;
    error?: ValidationError;
}

/**
 * Turns what's in the two boxes into the value to save.
 * Incomplete or invalid input saves null (an empty field) and returns an error to show,
 * so a date is never saved with a time the user didn't choose.
 */
export function validate(date: string, time: string, min?: Date, max?: Date, minuteStep?: number | null): Validation {
    if (!date && !time) return { value: null };
    if (date && !time) return { value: null, error: { key: "Error_NeedTime" } };
    if (!date && time) return { value: null, error: { key: "Error_NeedDate" } };
    const d = combine(date, time);
    if (!d) return { value: null, error: { key: "Error_NeedTime" } };
    if (min && d < floorMinute(min)) return { value: null, error: { key: "Error_Before", bound: min } };
    if (max && d > max) return { value: null, error: { key: "Error_After", bound: max } };
    if (minuteStep && minuteStep > 1 && (d.getHours() * 60 + d.getMinutes()) % minuteStep !== 0) {
        return { value: null, error: { key: "Error_Step", step: minuteStep } };
    }
    return { value: d };
}

function floorMinute(d: Date): Date {
    return new Date(Math.floor(d.getTime() / 60000) * 60000);
}

/**
 * The platform gives the field value as an instant; show it as the wall-clock time in the user's
 * Power Apps time zone. Same conversion as the original control:
 *   shown = raw + (user's offset + browser's getTimezoneOffset) minutes
 */
export function toUserWallClock(raw: Date, userOffsetMinutes: number): Date {
    return new Date(raw.getTime() + (userOffsetMinutes + raw.getTimezoneOffset()) * 60000);
}

export function sameMinute(a: Date | null, b: Date | null): boolean {
    if (!a || !b) return a === b;
    return Math.floor(a.getTime() / 60000) === Math.floor(b.getTime() / 60000);
}
