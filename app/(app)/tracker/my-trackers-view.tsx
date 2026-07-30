"use client";

import { useRef, useState, useTransition } from "react";
import type { TrackerKind, TrackerWithRelations, Visibility } from "@/lib/types";
import {
  addTracker,
  deleteTracker,
  setTrackerVisibility,
} from "./actions";

const selectClass =
  "rounded-lg border border-zinc-300 bg-white px-2 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100";

const KIND_LABELS: Record<TrackerKind, string> = {
  checkbox: "Чекбокс",
  text: "Текст",
};

export function MyTrackersView({
  trackers,
  currentUserId,
}: {
  trackers: TrackerWithRelations[];
  currentUserId: string;
}) {
  const mine = trackers.filter((t) => t.owner_id === currentUserId);
  const sharedOthers = trackers.filter((t) => t.owner_id !== currentUserId);

  return (
    <div className="space-y-6">
      <AddTrackerForm />

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Мои трекеры
        </h2>
        {mine.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-200 p-6 text-center text-sm text-zinc-400 dark:border-zinc-800 dark:text-zinc-600">
            Пока нет трекеров. Добавьте первый выше.
          </p>
        ) : (
          <ul className="space-y-2">
            {mine.map((tracker) => (
              <TrackerRow key={tracker.id} tracker={tracker} isOwner />
            ))}
          </ul>
        )}
      </section>

      {sharedOthers.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Shared от семьи
          </h2>
          <ul className="space-y-2">
            {sharedOthers.map((tracker) => (
              <TrackerRow key={tracker.id} tracker={tracker} isOwner={false} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function AddTrackerForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [kind, setKind] = useState<TrackerKind>("checkbox");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await addTracker(formData);
      if (result?.error) {
        setError(result.error);
        return;
      }
      formRef.current?.reset();
      setVisibility("private");
      setKind("checkbox");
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
          placeholder="Что отслеживать?"
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100"
        />
        <input type="hidden" name="visibility" value={visibility} />
        <input type="hidden" name="kind" value={kind} />
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {isPending ? "Добавление…" : "Добавить"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as TrackerKind)}
          className={selectClass}
        >
          <option value="checkbox">Чекбокс</option>
          <option value="text">Текст</option>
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
          ? "Семья увидит этот трекер и ваши записи."
          : "Только вы увидите этот трекер."}{" "}
        {kind === "checkbox"
          ? "Отметка «сделано» раз в день."
          : "Свободные текстовые записи (можно несколько за день)."}
      </p>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </form>
  );
}

function TrackerRow({
  tracker,
  isOwner,
}: {
  tracker: TrackerWithRelations;
  isOwner: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const ownerName =
    tracker.owner?.display_name || tracker.owner?.email || "кто-то";

  return (
    <li
      className={`rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900 ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-zinc-900 dark:text-zinc-50">
            {tracker.title}
          </p>
          <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">
            {KIND_LABELS[tracker.kind]} ·{" "}
            {tracker.visibility === "shared"
              ? isOwner
                ? "Shared"
                : `Shared · ${ownerName}`
              : "Private"}
          </p>
        </div>

        {isOwner && (
          <>
            <button
              type="button"
              onClick={() =>
                startTransition(() =>
                  setTrackerVisibility(
                    tracker.id,
                    tracker.visibility === "shared" ? "private" : "shared",
                  ),
                )
              }
              className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              {tracker.visibility === "shared" ? "Make private" : "Share"}
            </button>
            <button
              type="button"
              onClick={() => startTransition(() => deleteTracker(tracker.id))}
              className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-950"
            >
              Удалить
            </button>
          </>
        )}
      </div>
    </li>
  );
}
