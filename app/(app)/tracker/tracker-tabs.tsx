"use client";

import { useState } from "react";
import type {
  TrackerEntryWithRelations,
  TrackerWithRelations,
} from "@/lib/types";
import { TodayView } from "./today-view";
import { MyTrackersView } from "./my-trackers-view";

type Tab = "today" | "mine";

export function TrackerTabs({
  trackers,
  entries,
  currentUserId,
  today,
}: {
  trackers: TrackerWithRelations[];
  entries: TrackerEntryWithRelations[];
  currentUserId: string;
  today: string;
}) {
  const [tab, setTab] = useState<Tab>("today");

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-lg border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
        <TabButton active={tab === "today"} onClick={() => setTab("today")}>
          Сегодня
        </TabButton>
        <TabButton active={tab === "mine"} onClick={() => setTab("mine")}>
          Мои трекеры
        </TabButton>
      </div>

      {tab === "today" ? (
        <TodayView
          trackers={trackers}
          entries={entries}
          currentUserId={currentUserId}
          today={today}
        />
      ) : (
        <MyTrackersView trackers={trackers} currentUserId={currentUserId} />
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900"
          : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
      }`}
    >
      {children}
    </button>
  );
}
