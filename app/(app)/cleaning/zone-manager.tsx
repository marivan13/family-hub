"use client";

import { useRef, useState, useTransition } from "react";
import type { CleaningZone } from "@/lib/types";
import { addZone, deleteZone, updateZone } from "./actions";

export function ZoneManager({ zones }: { zones: CleaningZone[] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAdd(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await addZone(formData);
      if (result?.error) {
        setError(result.error);
      } else {
        formRef.current?.reset();
      }
    });
  }

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Зоны дома</h3>

      <form ref={formRef} action={handleAdd} className="flex gap-2">
        <input
          name="name"
          required
          placeholder="Новая зона"
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100"
        />
        <button
          type="submit"
          disabled={isPending}
          className="shrink-0 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Добавить
        </button>
      </form>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <ul className="flex flex-wrap gap-2">
        {zones.map((zone) => (
          <ZoneChip key={zone.id} zone={zone} />
        ))}
      </ul>
    </div>
  );
}

function ZoneChip({ zone }: { zone: CleaningZone }) {
  const [name, setName] = useState(zone.name);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const dirty = name.trim() !== zone.name;

  function handleSave() {
    setError(null);
    startTransition(async () => {
      const result = await updateZone(zone.id, name);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 dark:border-zinc-800 dark:bg-zinc-950">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-28 bg-transparent text-sm text-zinc-900 outline-none dark:text-zinc-50"
        />
        {dirty && (
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            title="Сохранить"
            className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            ✓
          </button>
        )}
        <button
          type="button"
          onClick={() => startTransition(() => deleteZone(zone.id))}
          disabled={isPending}
          title="Удалить"
          className="text-sm font-medium leading-none text-red-500 hover:text-red-700"
        >
          ×
        </button>
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </li>
  );
}
