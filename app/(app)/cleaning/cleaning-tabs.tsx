"use client";

import { useState } from "react";
import type {
  CleaningOccurrenceWithRelations,
  CleaningTaskTemplate,
  CleaningTaskWithRelations,
  CleaningZone,
  Member,
} from "@/lib/types";
import { CalendarView } from "./calendar-view";
import { PlanView } from "./plan-view";

type Tab = "calendar" | "plan";

export function CleaningTabs({
  occurrences,
  tasks,
  zones,
  templates,
  members,
}: {
  occurrences: CleaningOccurrenceWithRelations[];
  tasks: CleaningTaskWithRelations[];
  zones: CleaningZone[];
  templates: CleaningTaskTemplate[];
  members: Member[];
}) {
  const [tab, setTab] = useState<Tab>("calendar");

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-lg border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
        <TabButton active={tab === "calendar"} onClick={() => setTab("calendar")}>
          Календарь
        </TabButton>
        <TabButton active={tab === "plan"} onClick={() => setTab("plan")}>
          План уборки
        </TabButton>
      </div>

      {tab === "calendar" ? (
        <CalendarView occurrences={occurrences} zones={zones} members={members} />
      ) : (
        <PlanView tasks={tasks} zones={zones} templates={templates} members={members} />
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
