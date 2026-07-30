"use client";

import { useRef, useState, useTransition } from "react";
import type {
  TrackerEntryWithRelations,
  TrackerWithRelations,
} from "@/lib/types";
import {
  addTextEntry,
  deleteEntry,
  toggleCheckboxEntry,
} from "./actions";

function memberName(owner: TrackerWithRelations["owner"] | TrackerEntryWithRelations["owner"]) {
  return owner?.display_name || owner?.email || "кто-то";
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function TodayView({
  trackers,
  entries,
  currentUserId,
}: {
  trackers: TrackerWithRelations[];
  entries: TrackerEntryWithRelations[];
  currentUserId: string;
  today: string;
}) {
  const myTrackers = trackers.filter((t) => t.owner_id === currentUserId);

  const loggedTrackerIds = new Set(
    entries
      .filter((e) => e.owner_id === currentUserId)
      .map((e) => e.tracker_id),
  );

  // Checkbox counts as logged only when is_done; text when any entry exists.
  const unmarked = myTrackers.filter((tracker) => {
    if (tracker.kind === "checkbox") {
      return !entries.some(
        (e) =>
          e.tracker_id === tracker.id &&
          e.owner_id === currentUserId &&
          e.is_done &&
          e.text_value == null,
      );
    }
    return !loggedTrackerIds.has(tracker.id);
  });

  const myTextTrackers = myTrackers.filter((t) => t.kind === "text");

  return (
    <div className="space-y-6">
      {unmarked.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wide text-amber-600 dark:text-amber-400">
            Ещё не отмечено сегодня
          </h2>
          <ul className="space-y-2">
            {unmarked.map((tracker) => (
              <UnmarkedRow key={tracker.id} tracker={tracker} />
            ))}
          </ul>
        </section>
      )}

      {myTextTrackers.filter((t) => loggedTrackerIds.has(t.id)).length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
            Ещё одна текстовая запись
          </h2>
          <ul className="space-y-2">
            {myTextTrackers
              .filter((t) => loggedTrackerIds.has(t.id))
              .map((tracker) => (
                <TextLogRow key={tracker.id} tracker={tracker} />
              ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
          Лента за сегодня
        </h2>
        {entries.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-200 p-8 text-center text-sm text-zinc-400 dark:border-zinc-800 dark:text-zinc-600">
            Пока нет записей. Добавьте трекер на вкладке «Мои трекеры» и
            отметьте его здесь.
          </p>
        ) : (
          <ul className="space-y-2">
            {entries.map((entry) => (
              <FeedRow
                key={entry.id}
                entry={entry}
                isOwner={entry.owner_id === currentUserId}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function TextLogRow({ tracker }: { tracker: TrackerWithRelations }) {
  const [isPending, startTransition] = useTransition();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <li
      className={`rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900 ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <p className="mb-2 text-sm text-zinc-700 dark:text-zinc-300">{tracker.title}</p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          startTransition(async () => {
            const result = await addTextEntry(tracker.id, text);
            if (result?.error) {
              setError(result.error);
              return;
            }
            setText("");
          });
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
          placeholder="Ещё заметка…"
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100"
        />
        <button
          type="submit"
          disabled={isPending}
          className="shrink-0 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Добавить
        </button>
      </form>
      {error && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>
      )}
    </li>
  );
}

function UnmarkedRow({ tracker }: { tracker: TrackerWithRelations }) {
  const [isPending, startTransition] = useTransition();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  if (tracker.kind === "checkbox") {
    return (
      <li
        className={`flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/40 ${
          isPending ? "opacity-60" : ""
        }`}
      >
        <input
          type="checkbox"
          checked={false}
          onChange={() =>
            startTransition(() => toggleCheckboxEntry(tracker.id, true))
          }
          className="h-5 w-5 shrink-0 rounded border-zinc-300 accent-zinc-900 dark:accent-zinc-100"
        />
        <p className="min-w-0 flex-1 truncate text-sm text-zinc-900 dark:text-zinc-50">
          {tracker.title}
        </p>
      </li>
    );
  }

  return (
    <li
      className={`rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/40 ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <p className="mb-2 text-sm font-medium text-zinc-900 dark:text-zinc-50">
        {tracker.title}
      </p>
      <form
        ref={formRef}
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          startTransition(async () => {
            const result = await addTextEntry(tracker.id, text);
            if (result?.error) {
              setError(result.error);
              return;
            }
            setText("");
            formRef.current?.reset();
          });
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
          placeholder="Заметка…"
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100"
        />
        <button
          type="submit"
          disabled={isPending}
          className="shrink-0 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Добавить
        </button>
      </form>
      {error && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>
      )}
    </li>
  );
}

function FeedRow({
  entry,
  isOwner,
}: {
  entry: TrackerEntryWithRelations;
  isOwner: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const title = entry.tracker?.title ?? "Трекер удалён";
  const isCheckbox = entry.tracker?.kind === "checkbox" || entry.text_value == null;

  return (
    <li
      className={`rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900 ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        {isCheckbox ? (
          <input
            type="checkbox"
            checked={entry.is_done}
            disabled={!isOwner}
            onChange={(e) =>
              startTransition(() =>
                toggleCheckboxEntry(entry.tracker_id, e.target.checked),
              )
            }
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-zinc-300 accent-zinc-900 disabled:opacity-50 dark:accent-zinc-100"
          />
        ) : null}

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
            {title}
          </p>
          {entry.text_value && (
            <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
              {entry.text_value}
            </p>
          )}
          <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
            {memberName(entry.owner)} · {formatTime(entry.created_at)}
            {entry.tracker?.visibility === "shared" ? " · shared" : ""}
          </p>
        </div>

        {isOwner && (
          <button
            type="button"
            onClick={() => startTransition(() => deleteEntry(entry.id))}
            className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-950"
          >
            Удалить
          </button>
        )}
      </div>
    </li>
  );
}
