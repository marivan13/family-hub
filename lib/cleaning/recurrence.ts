import type { IntervalUnit } from "@/lib/types";

// Pure date helpers for the cleaning plan's recurrence rules. Dates are
// plain "YYYY-MM-DD" strings (matching Postgres `date` columns) and all
// arithmetic is done in UTC to avoid local-timezone drift.

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

// ISO weekday numbering: Monday = 1 ... Sunday = 7 (matches Postgres `isodow`).
export function isoWeekdayOf(dateStr: string): number {
  const day = new Date(`${dateStr}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

export function addCalendarInterval(
  dateStr: string,
  unit: IntervalUnit,
  value: number,
): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  if (unit === "day") date.setUTCDate(date.getUTCDate() + value);
  else if (unit === "week") date.setUTCDate(date.getUTCDate() + value * 7);
  else date.setUTCMonth(date.getUTCMonth() + value);
  return date.toISOString().slice(0, 10);
}

// The next date on/after `fromDateStr` (or strictly after, if `inclusive` is
// false) whose ISO weekday is in `weekdays`.
export function nextMatchingWeekday(
  fromDateStr: string,
  weekdays: number[],
  inclusive: boolean,
): string {
  const date = new Date(`${fromDateStr}T00:00:00Z`);
  if (!inclusive) date.setUTCDate(date.getUTCDate() + 1);

  for (let i = 0; i < 7; i++) {
    const iso = date.getUTCDay() === 0 ? 7 : date.getUTCDay();
    if (weekdays.includes(iso)) return date.toISOString().slice(0, 10);
    date.setUTCDate(date.getUTCDate() + 1);
  }
  // Unreachable as long as weekdays is non-empty, but keep a safe fallback.
  return date.toISOString().slice(0, 10);
}

type RecurrenceRule = {
  weekdays: number[] | null;
  interval_unit: IntervalUnit | null;
  interval_value: number | null;
};

// Given a task's recurrence rule and the date its previous occurrence was
// due, compute when the next occurrence should be due.
export function computeNextDueDate(
  task: RecurrenceRule,
  fromDueDate: string,
): string {
  if (task.weekdays && task.weekdays.length > 0) {
    return nextMatchingWeekday(fromDueDate, task.weekdays, false);
  }
  if (task.interval_unit && task.interval_value) {
    return addCalendarInterval(fromDueDate, task.interval_unit, task.interval_value);
  }
  return addCalendarInterval(fromDueDate, "day", 1);
}

const ISO_WEEKDAY_SHORT: Record<number, string> = {
  1: "Пн",
  2: "Вт",
  3: "Ср",
  4: "Чт",
  5: "Пт",
  6: "Сб",
  7: "Вс",
};

const UNIT_FORMS: Record<IntervalUnit, [string, string, string]> = {
  day: ["день", "дня", "дней"],
  week: ["неделю", "недели", "недель"],
  month: ["месяц", "месяца", "месяцев"],
};

function pluralize(value: number, unit: IntervalUnit): string {
  const [one, few, many] = UNIT_FORMS[unit];
  const mod10 = value % 10;
  const mod100 = value % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

// Human-readable Russian description of a task's recurrence, e.g. "Пн, Ср, Пт"
// or "Каждые 3 месяца".
export function describeRecurrence(task: RecurrenceRule): string {
  if (task.weekdays && task.weekdays.length > 0) {
    return task.weekdays
      .slice()
      .sort((a, b) => a - b)
      .map((day) => ISO_WEEKDAY_SHORT[day])
      .join(", ");
  }
  if (task.interval_unit && task.interval_value) {
    if (task.interval_unit === "day" && task.interval_value === 1) {
      return "Каждый день";
    }
    return `Каждые ${task.interval_value} ${pluralize(task.interval_value, task.interval_unit)}`;
  }
  return "—";
}
