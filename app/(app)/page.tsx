import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { count } = await supabase
    .from("todos")
    .select("*", { count: "exact", head: true });

  const today = new Date().toISOString().slice(0, 10);
  const { count: cleaningCount } = await supabase
    .from("cleaning_occurrences")
    .select("*", { count: "exact", head: true })
    .eq("due_date", today)
    .eq("is_done", false);

  const { count: trackerCount } = await supabase
    .from("trackers")
    .select("*", { count: "exact", head: true })
    .eq("owner_id", user?.id ?? "");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Welcome back
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {user?.email}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/todos"
          className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
        >
          <h2 className="font-medium text-zinc-900 dark:text-zinc-50">Todos</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {count ?? 0} item{count === 1 ? "" : "s"} you can see
          </p>
        </Link>

        <Link
          href="/cleaning"
          className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
        >
          <h2 className="font-medium text-zinc-900 dark:text-zinc-50">Уборка</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {cleaningCount ?? 0} задач{cleaningCount === 1 ? "а" : ""} на сегодня
          </p>
        </Link>

        <Link
          href="/tracker"
          className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
        >
          <h2 className="font-medium text-zinc-900 dark:text-zinc-50">Трекер</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {trackerCount ?? 0} ваш{trackerCount === 1 ? "" : "их"} трекер
            {(trackerCount ?? 0) === 1 ? "" : "а"}
          </p>
        </Link>

        <div className="rounded-xl border border-dashed border-zinc-200 p-5 text-zinc-400 dark:border-zinc-800 dark:text-zinc-600">
          <h2 className="font-medium">More sections</h2>
          <p className="mt-1 text-sm">Recipes, documents… coming soon.</p>
        </div>
      </div>
    </div>
  );
}
