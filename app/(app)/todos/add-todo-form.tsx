"use client";

import { useRef, useState, useTransition } from "react";
import type { Category, Member } from "@/lib/types";
import { addTodo } from "./actions";

const selectClass =
  "rounded-lg border border-zinc-300 bg-white px-2 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100";

function memberLabel(member: Member) {
  return member.display_name || member.email;
}

export function AddTodoForm({
  categories,
  members,
}: {
  categories: Category[];
  members: Member[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [visibility, setVisibility] = useState<"shared" | "private">("private");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      await addTodo(formData);
      formRef.current?.reset();
    });
  }

  return (
    <form
      ref={formRef}
      action={handleSubmit}
      className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          name="title"
          required
          placeholder="What needs doing?"
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100"
        />
        <input type="hidden" name="visibility" value={visibility} />
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {isPending ? "Adding…" : "Add"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select name="category_id" defaultValue="none" className={selectClass}>
          <option value="none">No category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <select name="priority" defaultValue="medium" className={selectClass}>
          <option value="low">Low priority</option>
          <option value="medium">Medium priority</option>
          <option value="high">High priority</option>
        </select>

        <select name="assignee_id" defaultValue="none" className={selectClass}>
          <option value="none">Unassigned</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {memberLabel(member)}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() =>
            setVisibility((v) => (v === "shared" ? "private" : "shared"))
          }
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {visibility === "shared" ? "Shared" : "Private"}
        </button>
      </div>

      <p className="text-xs text-zinc-400 dark:text-zinc-500">
        {visibility === "shared"
          ? "Everyone in the family will see this."
          : "Only you will see this."}
      </p>
    </form>
  );
}
