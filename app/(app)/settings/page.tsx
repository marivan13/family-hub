import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";
import { CategoryManager } from "./category-manager";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("*")
    .order("name", { ascending: true });

  const categories = (data ?? []) as Category[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Manage the categories used across the app. Everyone in the family
          shares these.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Categories
        </h2>
        <CategoryManager categories={categories} />
      </section>
    </div>
  );
}
