import { createClient } from "@/lib/supabase/server";
import type {
  TrackerEntryWithRelations,
  TrackerWithRelations,
} from "@/lib/types";
import { TrackerTabs } from "./tracker-tabs";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default async function TrackerPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const today = todayISO();

  const [trackersRes, entriesRes] = await Promise.all([
    supabase
      .from("trackers")
      .select("*, owner:profiles!trackers_owner_id_fkey(display_name, email)")
      .order("created_at", { ascending: true }),
    supabase
      .from("tracker_entries")
      .select(
        "*, tracker:trackers(id, title, kind, visibility, owner_id), owner:profiles!tracker_entries_owner_id_fkey(display_name, email)",
      )
      .eq("entry_date", today)
      .order("created_at", { ascending: false }),
  ]);

  const trackers = (trackersRes.data ?? []) as TrackerWithRelations[];
  const entries = (entriesRes.data ?? []) as TrackerEntryWithRelations[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Трекер
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Личные привычки и заметки. По умолчанию видны только вам — при желании
          можно сделать shared.
        </p>
      </div>

      {(trackersRes.error || entriesRes.error) && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          Не удалось загрузить:{" "}
          {trackersRes.error?.message ?? entriesRes.error?.message}
        </p>
      )}

      <TrackerTabs
        trackers={trackers}
        entries={entries}
        currentUserId={user?.id ?? ""}
        today={today}
      />
    </div>
  );
}
