import type { createClient } from "@/lib/supabase/server";
import { computeNextDueDate, todayISO } from "./recurrence";
import type { IntervalUnit } from "@/lib/types";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

type ActiveTaskRow = {
  id: string;
  weekdays: number[] | null;
  interval_unit: IntervalUnit | null;
  interval_value: number | null;
  default_assignee_id: string | null;
};

// Ensures every active cleaning task has an up-to-date occurrence to show on
// the calendar. This is the app's substitute for a cron job:
//
// - A brand-new task (no occurrence yet) gets one due today.
// - A task whose only open occurrence has fallen into the past gets that same
//   row's due_date bumped to today — this is the "carry forward" behavior,
//   it never creates a duplicate for a task that's already pending.
// - Normally the *next* occurrence after a completion is created immediately
//   by the `toggleOccurrence` action (see cleaning/actions.ts); this function
//   is mainly a safety net for tasks that somehow have none yet.
export async function ensureCleaningOccurrences(
  supabase: SupabaseServerClient,
): Promise<void> {
  const today = todayISO();

  const { data: tasks } = await supabase
    .from("cleaning_tasks")
    .select("id, weekdays, interval_unit, interval_value, default_assignee_id")
    .eq("is_active", true);

  const activeTasks = (tasks ?? []) as ActiveTaskRow[];
  if (activeTasks.length === 0) return;

  const taskIds = activeTasks.map((task) => task.id);

  const [{ data: openOccurrences }, { data: latestOccurrences }] = await Promise.all([
    supabase
      .from("cleaning_occurrences")
      .select("id, task_id, due_date")
      .in("task_id", taskIds)
      .eq("is_done", false),
    supabase
      .from("cleaning_occurrences")
      .select("task_id, due_date")
      .in("task_id", taskIds)
      .order("due_date", { ascending: false }),
  ]);

  const openByTask = new Map<string, { id: string; due_date: string }>(
    (openOccurrences ?? []).map((occurrence) => [
      occurrence.task_id as string,
      occurrence as { id: string; due_date: string },
    ]),
  );

  const latestByTask = new Map<string, { due_date: string }>();
  for (const occurrence of latestOccurrences ?? []) {
    const taskId = occurrence.task_id as string;
    if (!latestByTask.has(taskId)) {
      latestByTask.set(taskId, occurrence as { due_date: string });
    }
  }

  const carryForwardIds: string[] = [];
  const toInsert: { task_id: string; due_date: string; assignee_id: string | null }[] = [];

  for (const task of activeTasks) {
    const open = openByTask.get(task.id);
    if (open) {
      if (open.due_date < today) carryForwardIds.push(open.id);
      continue;
    }

    const latest = latestByTask.get(task.id);
    const nextDue = latest ? computeNextDueDate(task, latest.due_date) : today;

    if (nextDue <= today) {
      toInsert.push({
        task_id: task.id,
        due_date: today,
        assignee_id: task.default_assignee_id,
      });
    }
  }

  if (carryForwardIds.length > 0) {
    await supabase
      .from("cleaning_occurrences")
      .update({ due_date: today })
      .in("id", carryForwardIds);
  }

  if (toInsert.length > 0) {
    await supabase.from("cleaning_occurrences").insert(toInsert);
  }
}
