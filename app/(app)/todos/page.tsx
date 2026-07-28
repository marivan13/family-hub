import { createClient } from "@/lib/supabase/server";
import type { TodoWithOwner } from "@/lib/types";
import { AddTodoForm } from "./add-todo-form";
import { TodoItem } from "./todo-item";

export default async function TodosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // RLS ensures we only get shared todos + our own private ones.
  const { data, error } = await supabase
    .from("todos")
    .select("*, owner:profiles!todos_owner_id_fkey(display_name, email)")
    .order("is_done", { ascending: true })
    .order("created_at", { ascending: false });

  const todos = (data ?? []) as TodoWithOwner[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Todos
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Shared todos are visible to everyone. Private todos are just for you.
        </p>
      </div>

      <AddTodoForm />

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          Couldn&apos;t load todos: {error.message}
        </p>
      )}

      {todos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-200 p-8 text-center text-sm text-zinc-400 dark:border-zinc-800 dark:text-zinc-600">
          No todos yet. Add your first one above.
        </p>
      ) : (
        <ul className="space-y-2">
          {todos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              isOwner={todo.owner_id === user?.id}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
