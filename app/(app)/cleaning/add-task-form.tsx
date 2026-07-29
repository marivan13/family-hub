"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import type {
  CleaningTaskTemplate,
  CleaningTier,
  CleaningZone,
  IntervalUnit,
  Member,
} from "@/lib/types";
import { addTask } from "./actions";

const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100";

const selectClass =
  "rounded-lg border border-zinc-300 bg-white px-2 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100";

const TIER_LABELS: Record<CleaningTier, string> = {
  daily: "Ежедневная",
  weekly: "Еженедельная",
  general: "Генеральная",
};

const WEEKDAYS: { value: number; label: string }[] = [
  { value: 1, label: "Пн" },
  { value: 2, label: "Вт" },
  { value: 3, label: "Ср" },
  { value: 4, label: "Чт" },
  { value: 5, label: "Пт" },
  { value: 6, label: "Сб" },
  { value: 7, label: "Вс" },
];

function memberLabel(member: Member) {
  return member.display_name || member.email;
}

export function AddTaskForm({
  zones,
  templates,
  members,
  onDone,
}: {
  zones: CleaningZone[];
  templates: CleaningTaskTemplate[];
  members: Member[];
  onDone: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [templateId, setTemplateId] = useState("blank");
  const [title, setTitle] = useState("");
  const [tier, setTier] = useState<CleaningTier>("daily");
  const [recurrenceMode, setRecurrenceMode] = useState<"weekdays" | "interval">("interval");
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [intervalUnit, setIntervalUnit] = useState<IntervalUnit>("day");
  const [intervalValue, setIntervalValue] = useState(1);

  const templatesByTier = useMemo(() => {
    const map = new Map<CleaningTier, CleaningTaskTemplate[]>();
    for (const template of templates) {
      const list = map.get(template.tier) ?? [];
      list.push(template);
      map.set(template.tier, list);
    }
    return map;
  }, [templates]);

  function applyTemplate(id: string) {
    setTemplateId(id);
    if (id === "blank") return;

    const template = templates.find((t) => t.id === id);
    if (!template) return;

    setTitle(template.title);
    setTier(template.tier);

    if (template.suggested_weekdays && template.suggested_weekdays.length > 0) {
      setRecurrenceMode("weekdays");
      setWeekdays(template.suggested_weekdays);
    } else if (template.suggested_interval_unit && template.suggested_interval_value) {
      setRecurrenceMode("interval");
      setIntervalUnit(template.suggested_interval_unit);
      setIntervalValue(template.suggested_interval_value);
    }
  }

  function toggleWeekday(value: number) {
    setWeekdays((prev) =>
      prev.includes(value)
        ? prev.filter((day) => day !== value)
        : [...prev, value].sort((a, b) => a - b),
    );
  }

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await addTask(formData);
      if (result?.error) {
        setError(result.error);
        return;
      }
      formRef.current?.reset();
      setTitle("");
      setWeekdays([]);
      setTemplateId("blank");
      onDone();
    });
  }

  return (
    <form
      ref={formRef}
      action={handleSubmit}
      className="space-y-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Начать с рекомендации (необязательно)
        </label>
        <select
          value={templateId}
          onChange={(e) => applyTemplate(e.target.value)}
          className={`${selectClass} w-full`}
        >
          <option value="blank">Своя задача</option>
          {(["daily", "weekly", "general"] as CleaningTier[]).map((currentTier) => {
            const items = templatesByTier.get(currentTier) ?? [];
            if (items.length === 0) return null;
            return (
              <optgroup key={currentTier} label={TIER_LABELS[currentTier]}>
                {items.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.title}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </div>

      <input
        name="title"
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Название задачи"
        className={inputClass}
      />

      <div className="flex flex-wrap gap-2">
        <select
          name="tier"
          value={tier}
          onChange={(e) => setTier(e.target.value as CleaningTier)}
          className={selectClass}
        >
          <option value="daily">Ежедневная</option>
          <option value="weekly">Еженедельная</option>
          <option value="general">Генеральная</option>
        </select>

        <select name="zone_id" defaultValue="none" className={selectClass}>
          <option value="none">Без зоны</option>
          {zones.map((zone) => (
            <option key={zone.id} value={zone.id}>
              {zone.name}
            </option>
          ))}
        </select>

        <select name="default_assignee_id" defaultValue="none" className={selectClass}>
          <option value="none">Не назначено</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {memberLabel(member)}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
        <input type="hidden" name="recurrence_mode" value={recurrenceMode} />
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setRecurrenceMode("weekdays")}
            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              recurrenceMode === "weekdays"
                ? "bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900"
                : "border border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
            }`}
          >
            По дням недели
          </button>
          <button
            type="button"
            onClick={() => setRecurrenceMode("interval")}
            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
              recurrenceMode === "interval"
                ? "bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900"
                : "border border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
            }`}
          >
            Через интервал
          </button>
        </div>

        {recurrenceMode === "weekdays" ? (
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map((day) => (
              <label key={day.value} className="cursor-pointer">
                <input
                  type="checkbox"
                  name="weekdays"
                  value={day.value}
                  checked={weekdays.includes(day.value)}
                  onChange={() => toggleWeekday(day.value)}
                  className="peer sr-only"
                />
                <span className="inline-block rounded-md border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-600 peer-checked:border-zinc-900 peer-checked:bg-zinc-900 peer-checked:text-white dark:border-zinc-700 dark:text-zinc-400 dark:peer-checked:border-zinc-100 dark:peer-checked:bg-zinc-50 dark:peer-checked:text-zinc-900">
                  {day.label}
                </span>
              </label>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-500 dark:text-zinc-400">Каждые</span>
            <input
              type="number"
              name="interval_value"
              min={1}
              value={intervalValue}
              onChange={(e) => setIntervalValue(Number(e.target.value) || 1)}
              className={`${inputClass} w-16`}
            />
            <select
              name="interval_unit"
              value={intervalUnit}
              onChange={(e) => setIntervalUnit(e.target.value as IntervalUnit)}
              className={selectClass}
            >
              <option value="day">дней</option>
              <option value="week">недель</option>
              <option value="month">месяцев</option>
            </select>
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        {isPending ? "Сохранение…" : "Добавить в план"}
      </button>
    </form>
  );
}
