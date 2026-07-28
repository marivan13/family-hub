"use client";

import { useTransition } from "react";
import type { TodoWithOwner } from "@/lib/types";
import { toggleTodo, deleteTodo, setVisibility } from "./actions";

export function TodoItem({
  todo,
  isOwner,
}: {
  todo: TodoWithOwner;
  isOwner: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  const ownerName =
    todo.owner?.display_name || todo.owner?.email || "someone";

  return (
    <li
      className={`flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900 ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <input
        type="checkbox"
        checked={todo.is_done}
        onChange={(e) =>
          startTransition(() => toggleTodo(todo.id, e.target.checked))
        }
        className="h-5 w-5 shrink-0 rounded border-zinc-300 accent-zinc-900 dark:accent-zinc-100"
      />

      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm ${
            todo.is_done
              ? "text-zinc-400 line-through dark:text-zinc-600"
              : "text-zinc-900 dark:text-zinc-50"
          }`}
        >
          {todo.title}
        </p>
        <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">
          {todo.visibility === "shared" ? `Shared · by ${ownerName}` : "Private"}
        </p>
      </div>

      {isOwner && (
        <button
          onClick={() =>
            startTransition(() =>
              setVisibility(
                todo.id,
                todo.visibility === "shared" ? "private" : "shared",
              ),
            )
          }
          className="rounded-md px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
          title="Toggle shared / private"
        >
          {todo.visibility === "shared" ? "Make private" : "Share"}
        </button>
      )}

      {isOwner && (
        <button
          onClick={() => startTransition(() => deleteTodo(todo.id))}
          className="rounded-md px-2 py-1 text-xs font-medium text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-950"
          title="Delete"
        >
          Delete
        </button>
      )}
    </li>
  );
}
