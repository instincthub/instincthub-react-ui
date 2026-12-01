/** Local-time helpers for DateInputPicker. Values are "YYYY-MM-DD" or "YYYY-MM-DDTHH:MM:SS". */

const pad = (n: number) => String(n).padStart(2, "0");

export const toDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTimeStr = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Split a stored value into the native date and time input values. */
export function splitValue(value: string | null | undefined): { date: string; time: string } {
  const v = (value || "").trim();
  const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(v);
  if (!m) return { date: "", time: "" };
  return { date: m[1], time: m[2] ? `${m[2]}:${m[3]}` : "" };
}

/** Join native input values into the value the picker emits ("" while no date). */
export function joinValue(date: string, time: string, includeTime: boolean, defaultTime = "09:00"): string {
  if (!date) return "";
  if (!includeTime) return date;
  return `${date}T${time || defaultTime}:00`;
}

export interface DateLimits {
  minDate?: string;
  maxDate?: string;
  disabledDates?: string[];
}

/** Reason a date can't be used, or null when it is fine. */
export function dateProblem(date: string, { minDate, maxDate, disabledDates = [] }: DateLimits): string | null {
  if (!date) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T00:00:00`).getTime())) return "Enter a valid date.";
  const min = minDate ? minDate.slice(0, 10) : "";
  const max = maxDate ? maxDate.slice(0, 10) : "";
  if (min && date < min) return `Pick a date on or after ${min}.`;
  if (max && date > max) return `Pick a date on or before ${max}.`;
  if (disabledDates.some((d) => d.slice(0, 10) === date)) return "That date isn't available.";
  return null;
}

export interface QuickPick {
  label: string;
  value: string;
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

function at(d: Date, hours: number, minutes = 0): Date {
  const next = new Date(d.getTime());
  next.setHours(hours, minutes, 0, 0);
  return next;
}

/** Next Monday strictly after `d`. */
function nextMonday(d: Date): Date {
  const days = ((8 - d.getDay()) % 7) || 7;
  return addDays(d, days);
}

/**
 * One-tap choices. With time: "In 1 hour" (rounded up to the half hour),
 * "Tomorrow 9:00", "Next Monday 9:00". Date only: Today, Tomorrow, Next Monday.
 * Choices outside the limits are dropped.
 */
export function quickPicks(now: Date, includeTime: boolean, limits: DateLimits = {}, defaultTime = "09:00"): QuickPick[] {
  const [h, m] = defaultTime.split(":").map((n) => parseInt(n, 10));
  const morning = (d: Date) => at(d, Number.isFinite(h) ? h : 9, Number.isFinite(m) ? m : 0);
  const picks: Array<{ label: string; when: Date }> = includeTime
    ? [
        { label: "In 1 hour", when: (() => {
          const t = new Date(now.getTime() + 60 * 60 * 1000);
          const mins = t.getMinutes();
          return mins === 0 || mins === 30 ? at(t, t.getHours(), mins) : mins < 30 ? at(t, t.getHours(), 30) : at(t, t.getHours() + 1, 0);
        })() },
        { label: `Tomorrow ${defaultTime}`, when: morning(addDays(now, 1)) },
        { label: `Next Monday ${defaultTime}`, when: morning(nextMonday(now)) },
      ]
    : [
        { label: "Today", when: now },
        { label: "Tomorrow", when: addDays(now, 1) },
        { label: "Next Monday", when: nextMonday(now) },
      ];
  return picks
    .map(({ label, when }) => ({ label, value: joinValue(toDateStr(when), toTimeStr(when), includeTime) }))
    .filter((p) => !dateProblem(p.value.slice(0, 10), limits));
}

/**
 * Digits typed into a two-digit hour/minute box. The box already holds a value
 * ("00"), so a typed digit arrives as "001": keep the last two digits. Values
 * over `max` start again from the typed digit.
 */
export function nextTwoDigit(raw: string, max: number): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  const lastTwo = digits.slice(-2);
  if (parseInt(lastTwo, 10) <= max) return lastTwo;
  const last = digits.slice(-1);
  return parseInt(last, 10) <= max ? last : null;
}
