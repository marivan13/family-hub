"use client";

import { useTransition } from "react";
import type { CleaningOccurrenceWithRelations, CleaningZone, Member } from "@/lib/types";
import { reassignOccurrence, toggleOccurrence } from "./actions";

const selectClass =
  "rounded-md border border-zinc-300 bg-white px-1.5 py-1 text-xs text-zinc-700 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:focus:border-zinc-100";

const WEEKDAY_NAMES = [
  "Воскресенье",
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
];

function memberLabel(member: Member) {
  return member.display_name || member.email;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function addDaysISO(dateStr: string, days: number) {
  const date = new Date(`${dateStr}T00:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDayLabel(dateStr: string) {
  const today = todayISO();
  const tomorrow = addDaysISO(today, 1);

  const date = new Date(`${dateStr}T00:00:00`);
  const weekday = WEEKDAY_NAMES[date.getDay()];
  const formatted = date.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });

  if (dateStr === today) return `Сегодня · ${weekday}, ${formatted}`;
  if (dateStr === tomorrow) return `Завтра · ${weekday}, ${formatted}`;
  return `${weekday}, ${formatted}`;
}

export function CalendarView({
  occurrences,
  zones,
  members,
}: {
  occurrences: CleaningOccurrenceWithRelations[];
  zones: CleaningZone[];
  members: Member[];
}) {
  const today = todayISO();
  const zoneById = new Map(zones.map((zone) => [zone.id, zone]));

  const upcoming = occurrences
    .filter((occurrence) => occurrence.due_date >= today)
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const grouped = new Map<string, CleaningOccurrenceWithRelations[]>();
  for (const occurrence of upcoming) {
    const list = grouped.get(occurrence.due_date) ?? [];
    list.push(occurrence);
    grouped.set(occurrence.due_date, list);
  }

  if (grouped.size === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-200 p-8 text-center text-sm text-zinc-400 dark:border-zinc-800 dark:text-zinc-600">
        Пока нет запланированных задач. Добавьте их на вкладке «План уборки».
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {Array.from(grouped.entries()).map(([date, items]) => (
        <div key={date} className="space-y-2">
          <h3 className="text-xs font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
            {formatDayLabel(date)}
          </h3>
          <ul className="space-y-2">
            {items.map((occurrence) => (
              <OccurrenceRow
                key={occurrence.id}
                occurrence={occurrence}
                zoneName={
                  occurrence.task?.zone_id
                    ? zoneById.get(occurrence.task.zone_id)?.name
                    : undefined
                }
                members={members}
              />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function OccurrenceRow({
  occurrence,
  zoneName,
  members,
}: {
  occurrence: CleaningOccurrenceWithRelations;
  zoneName?: string;
  members: Member[];
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <li
      className={`rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900 ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={occurrence.is_done}
          onChange={(e) =>
            startTransition(() => toggleOccurrence(occurrence.id, e.target.checked))
          }
          className="h-5 w-5 shrink-0 rounded border-zinc-300 accent-zinc-900 dark:accent-zinc-100"
        />

        <div className="min-w-0 flex-1">
          <p
            className={`truncate text-sm ${
              occurrence.is_done
                ? "text-zinc-400 line-through dark:text-zinc-600"
                : "text-zinc-900 dark:text-zinc-50"
            }`}
          >
            {occurrence.task?.title ?? "Задача удалена"}
          </p>
          {zoneName && (
            <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">{zoneName}</p>
          )}
        </div>

        <select
          value={occurrence.assignee_id ?? "none"}
          onChange={(e) =>
            startTransition(() =>
              reassignOccurrence(
                occurrence.id,
                e.target.value === "none" ? null : e.target.value,
              ),
            )
          }
          className={selectClass}
        >
          <option value="none">Не назначено</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {memberLabel(member)}
            </option>
          ))}
        </select>
      </div>
    </li>
  );
}
