"use client";

import { useRef, useState, useTransition } from "react";
import type { Category } from "@/lib/types";
import { addCategory, updateCategory, deleteCategory } from "./actions";

const DEFAULT_COLOR = "#6b7280";

export function CategoryManager({ categories }: { categories: Category[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAdd(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await addCategory(formData);
      if (result?.error) {
        setError(result.error);
      } else {
        formRef.current?.reset();
        setColor(DEFAULT_COLOR);
      }
    });
  }

  return (
    <div className="space-y-4">
      <form
        ref={formRef}
        action={handleAdd}
        className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900"
      >
        <input
          type="color"
          name="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="h-9 w-12 shrink-0 cursor-pointer rounded border border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-950"
          aria-label="Category color"
        />
        <input
          name="name"
          required
          placeholder="New category name"
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100"
        />
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Add category
        </button>
      </form>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {categories.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-200 p-6 text-center text-sm text-zinc-400 dark:border-zinc-800 dark:text-zinc-600">
          No categories yet. Add one above.
        </p>
      ) : (
        <ul className="space-y-2">
          {categories.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </ul>
      )}
    </div>
  );
}

function CategoryRow({ category }: { category: Category }) {
  const [name, setName] = useState(category.name);
  const [color, setColor] = useState(category.color);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const dirty = name !== category.name || color !== category.color;

  function handleSave() {
    setError(null);
    startTransition(async () => {
      const result = await updateCategory(category.id, { name, color });
      if (result?.error) setError(result.error);
    });
  }

  function handleDelete() {
    startTransition(() => deleteCategory(category.id));
  }

  return (
    <li
      className={`flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900 ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <input
        type="color"
        value={color}
        onChange={(e) => setColor(e.target.value)}
        className="h-8 w-10 shrink-0 cursor-pointer rounded border border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-950"
        aria-label={`Color for ${category.name}`}
      />
      <div className="min-w-0 flex-1">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm text-zinc-900 outline-none focus:border-zinc-300 focus:bg-white dark:text-zinc-50 dark:focus:border-zinc-700 dark:focus:bg-zinc-950"
        />
        {error && (
          <p className="px-2 text-xs text-red-600 dark:text-red-400">{error}</p>
        )}
      </div>
      {dirty && (
        <button
          onClick={handleSave}
          disabled={isPending}
          className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Save
        </button>
      )}
      <button
        onClick={handleDelete}
        disabled={isPending}
        className="rounded-md px-2 py-1 text-xs font-medium text-red-500 transition-colors hover:bg-red-50 disabled:opacity-60 dark:hover:bg-red-950"
        title="Delete category"
      >
        Delete
      </button>
    </li>
  );
}
