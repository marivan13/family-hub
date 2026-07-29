"use client";

import { useTransition } from "react";
import type { Category, Member, Priority, TodoWithRelations } from "@/lib/types";
import {
  toggleTodo,
  deleteTodo,
  setVisibility,
  setPriority,
  setCategory,
  setAssignee,
} from "./actions";

const selectClass =
  "rounded-md border border-zinc-300 bg-white px-1.5 py-1 text-xs text-zinc-700 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:focus:border-zinc-100";

const priorityStyles: Record<Priority, string> = {
  low: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  medium: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  high: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
};

function memberLabel(member: Member) {
  return member.display_name || member.email;
}

export function TodoItem({
  todo,
  isOwner,
  categories,
  members,
}: {
  todo: TodoWithRelations;
  isOwner: boolean;
  categories: Category[];
  members: Member[];
}) {
  const [isPending, startTransition] = useTransition();

  const ownerName = todo.owner?.display_name || todo.owner?.email || "someone";

  return (
    <li
      className={`rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900 ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={todo.is_done}
          onChange={(e) =>
            startTransition(() => toggleTodo(todo.id, e.target.checked))
          }
          className="h-5 w-5 shrink-0 rounded border-zinc-300 accent-zinc-900 dark:accent-zinc-100"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {todo.category && (
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: todo.category.color }}
                title={todo.category.name}
              />
            )}
            <p
              className={`truncate text-sm ${
                todo.is_done
                  ? "text-zinc-400 line-through dark:text-zinc-600"
                  : "text-zinc-900 dark:text-zinc-50"
              }`}
            >
              {todo.title}
            </p>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium capitalize ${
                priorityStyles[todo.priority]
              }`}
            >
              {todo.priority}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">
            {todo.visibility === "shared" ? `Shared · by ${ownerName}` : "Private"}
            {todo.assignee &&
              ` · for ${todo.assignee.display_name || todo.assignee.email}`}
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
            className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            title="Toggle shared / private"
          >
            {todo.visibility === "shared" ? "Make private" : "Share"}
          </button>
        )}

        {isOwner && (
          <button
            onClick={() => startTransition(() => deleteTodo(todo.id))}
            className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-950"
            title="Delete"
          >
            Delete
          </button>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 pl-8">
        <select
          value={todo.category_id ?? "none"}
          onChange={(e) =>
            startTransition(() =>
              setCategory(
                todo.id,
                e.target.value === "none" ? null : e.target.value,
              ),
            )
          }
          className={selectClass}
        >
          <option value="none">No category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          value={todo.priority}
          onChange={(e) =>
            startTransition(() =>
              setPriority(todo.id, e.target.value as Priority),
            )
          }
          className={selectClass}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>

        <select
          value={todo.assignee_id ?? "none"}
          onChange={(e) =>
            startTransition(() =>
              setAssignee(
                todo.id,
                e.target.value === "none" ? null : e.target.value,
              ),
            )
          }
          className={selectClass}
        >
          <option value="none">Unassigned</option>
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
