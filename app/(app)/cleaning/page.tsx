import { createClient } from "@/lib/supabase/server";
import { ensureCleaningOccurrences } from "@/lib/cleaning/sync";
import type {
  CleaningOccurrenceWithRelations,
  CleaningTaskTemplate,
  CleaningTaskWithRelations,
  CleaningZone,
  Member,
} from "@/lib/types";
import { CleaningTabs } from "./cleaning-tabs";

export default async function CleaningPage() {
  const supabase = await createClient();

  // Lazily create/carry-forward today's occurrences before reading anything —
  // no cron job needed, see lib/cleaning/sync.ts.
  await ensureCleaningOccurrences(supabase);

  const [occurrencesRes, tasksRes, zonesRes, templatesRes, membersRes] = await Promise.all([
    supabase
      .from("cleaning_occurrences")
      .select(
        "*, task:cleaning_tasks(id, title, tier, zone_id), assignee:profiles!cleaning_occurrences_assignee_id_fkey(display_name, email), completed_by_profile:profiles!cleaning_occurrences_completed_by_fkey(display_name, email)",
      )
      .order("due_date", { ascending: true }),
    supabase
      .from("cleaning_tasks")
      .select(
        "*, zone:cleaning_zones(id, name), default_assignee:profiles!cleaning_tasks_default_assignee_id_fkey(display_name, email)",
      )
      .order("created_at", { ascending: true }),
    supabase.from("cleaning_zones").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("cleaning_task_templates")
      .select("*")
      .order("tier", { ascending: true })
      .order("title", { ascending: true }),
    supabase
      .from("profiles")
      .select("id, display_name, email")
      .order("display_name", { ascending: true }),
  ]);

  const occurrences = (occurrencesRes.data ?? []) as CleaningOccurrenceWithRelations[];
  const tasks = (tasksRes.data ?? []) as CleaningTaskWithRelations[];
  const zones = (zonesRes.data ?? []) as CleaningZone[];
  const templates = (templatesRes.data ?? []) as CleaningTaskTemplate[];
  const members = (membersRes.data ?? []) as Member[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Уборка
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Общий план уборки дома — ежедневные, еженедельные и генеральные задачи.
          Отмечайте выполненное и назначайте задачи друг другу.
        </p>
      </div>

      {occurrencesRes.error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          Не удалось загрузить календарь: {occurrencesRes.error.message}
        </p>
      )}

      <CleaningTabs
        occurrences={occurrences}
        tasks={tasks}
        zones={zones}
        templates={templates}
        members={members}
      />
    </div>
  );
}
