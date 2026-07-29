"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { computeNextDueDate } from "@/lib/cleaning/recurrence";
import type { CleaningTier, IntervalUnit } from "@/lib/types";

const TIERS: CleaningTier[] = ["daily", "weekly", "general"];
const INTERVAL_UNITS: IntervalUnit[] = ["day", "week", "month"];

function parseTier(input: unknown): CleaningTier {
  const value = String(input);
  return (TIERS as string[]).includes(value) ? (value as CleaningTier) : "daily";
}

function parseIntervalUnit(input: unknown): IntervalUnit {
  const value = String(input);
  return (INTERVAL_UNITS as string[]).includes(value) ? (value as IntervalUnit) : "day";
}

// Treat empty string / "none" as "no selection" (null).
function parseId(input: unknown): string | null {
  const value = String(input ?? "").trim();
  return value === "" || value === "none" ? null : value;
}

function parseWeekdays(formData: FormData): number[] | null {
  const values = formData
    .getAll("weekdays")
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value >= 1 && value <= 7);
  return values.length > 0 ? Array.from(new Set(values)).sort() : null;
}

// ----------------------------------------------------------------------------
// Occurrences (the calendar checklist)
// ----------------------------------------------------------------------------

export async function toggleOccurrence(id: string, isDone: boolean) {
  const supabase = await createClient();

  if (!isDone) {
    await supabase
      .from("cleaning_occurrences")
      .update({ is_done: false, completed_at: null, completed_by: null })
      .eq("id", id);
    revalidatePath("/cleaning");
    return;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: occurrence } = await supabase
    .from("cleaning_occurrences")
    .select("id, task_id, due_date")
    .eq("id", id)
    .single();

  if (!occurrence) return;

  await supabase
    .from("cleaning_occurrences")
    .update({
      is_done: true,
      completed_at: new Date().toISOString(),
      completed_by: user?.id ?? null,
    })
    .eq("id", id);

  const { data: task } = await supabase
    .from("cleaning_tasks")
    .select("id, weekdays, interval_unit, interval_value, default_assignee_id, is_active")
    .eq("id", occurrence.task_id)
    .single();

  // Line up the next occurrence right away so it's visible on the calendar
  // ahead of time, unless one already exists (e.g. rapid toggle on/off).
  if (task?.is_active) {
    const { data: existingNext } = await supabase
      .from("cleaning_occurrences")
      .select("id")
      .eq("task_id", task.id)
      .neq("id", id)
      .gt("due_date", occurrence.due_date)
      .limit(1)
      .maybeSingle();

    if (!existingNext) {
      const nextDue = computeNextDueDate(task, occurrence.due_date);
      await supabase.from("cleaning_occurrences").insert({
        task_id: task.id,
        due_date: nextDue,
        assignee_id: task.default_assignee_id,
      });
    }
  }

  revalidatePath("/cleaning");
}

export async function reassignOccurrence(id: string, assigneeId: string | null) {
  const supabase = await createClient();
  await supabase
    .from("cleaning_occurrences")
    .update({ assignee_id: parseId(assigneeId) })
    .eq("id", id);
  revalidatePath("/cleaning");
}

// ----------------------------------------------------------------------------
// Tasks (the recurring plan)
// ----------------------------------------------------------------------------

export async function addTask(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "Название обязательно." };

  const tier = parseTier(formData.get("tier"));
  const zone_id = parseId(formData.get("zone_id"));
  const default_assignee_id = parseId(formData.get("default_assignee_id"));
  const description = String(formData.get("description") ?? "").trim() || null;
  const recurrenceMode = String(formData.get("recurrence_mode") ?? "");

  let weekdays: number[] | null = null;
  let interval_unit: IntervalUnit | null = null;
  let interval_value: number | null = null;

  if (recurrenceMode === "weekdays") {
    weekdays = parseWeekdays(formData);
    if (!weekdays) return { error: "Выберите хотя бы один день недели." };
  } else {
    interval_unit = parseIntervalUnit(formData.get("interval_unit"));
    interval_value = Math.max(1, Number(formData.get("interval_value") ?? 1) || 1);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("cleaning_tasks").insert({
    title,
    description,
    tier,
    zone_id,
    default_assignee_id,
    weekdays,
    interval_unit,
    interval_value,
  });

  if (error) return { error: error.message };

  revalidatePath("/cleaning");
  return { error: null };
}

export async function updateTask(
  id: string,
  values: {
    title: string;
    description: string | null;
    zone_id: string | null;
    default_assignee_id: string | null;
    is_active: boolean;
  },
) {
  const title = values.title.trim();
  if (!title) return { error: "Название обязательно." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("cleaning_tasks")
    .update({
      title,
      description: values.description,
      zone_id: values.zone_id,
      default_assignee_id: values.default_assignee_id,
      is_active: values.is_active,
    })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/cleaning");
  return { error: null };
}

export async function deleteTask(id: string) {
  const supabase = await createClient();
  await supabase.from("cleaning_tasks").delete().eq("id", id);
  revalidatePath("/cleaning");
}

// ----------------------------------------------------------------------------
// Zones
// ----------------------------------------------------------------------------

export async function addZone(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Название обязательно." };

  const supabase = await createClient();
  const { error } = await supabase.from("cleaning_zones").insert({ name });

  if (error) {
    return {
      error: error.code === "23505" ? "Такая зона уже существует." : error.message,
    };
  }

  revalidatePath("/cleaning");
  return { error: null };
}

export async function updateZone(id: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) return { error: "Название обязательно." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("cleaning_zones")
    .update({ name: trimmed })
    .eq("id", id);

  if (error) {
    return {
      error: error.code === "23505" ? "Такая зона уже существует." : error.message,
    };
  }

  revalidatePath("/cleaning");
  return { error: null };
}

export async function deleteZone(id: string) {
  const supabase = await createClient();
  // Tasks referencing this zone have zone_id set to null (see migration).
  await supabase.from("cleaning_zones").delete().eq("id", id);
  revalidatePath("/cleaning");
}

// ----------------------------------------------------------------------------
// Templates
// ----------------------------------------------------------------------------

export async function addCustomTemplate(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "Название обязательно." };

  const tier = parseTier(formData.get("tier"));

  const supabase = await createClient();
  const { error } = await supabase.from("cleaning_task_templates").insert({
    title,
    tier,
    is_custom: true,
  });

  if (error) {
    return {
      error: error.code === "23505" ? "Такой шаблон уже существует." : error.message,
    };
  }

  revalidatePath("/cleaning");
  return { error: null };
}

export async function deleteTemplate(id: string) {
  const supabase = await createClient();
  await supabase.from("cleaning_task_templates").delete().eq("id", id);
  revalidatePath("/cleaning");
}
