"use client";

import { useState } from "react";
import type {
  CleaningTaskTemplate,
  CleaningTaskWithRelations,
  CleaningTier,
  CleaningZone,
  Member,
} from "@/lib/types";
import { AddTaskForm } from "./add-task-form";
import { TaskRow } from "./task-row";
import { ZoneManager } from "./zone-manager";

const TIER_LABELS: Record<CleaningTier, string> = {
  daily: "Ежедневные",
  weekly: "Еженедельные",
  general: "Генеральные",
};

const TIER_ORDER: CleaningTier[] = ["daily", "weekly", "general"];

export function PlanView({
  tasks,
  zones,
  templates,
  members,
}: {
  tasks: CleaningTaskWithRelations[];
  zones: CleaningZone[];
  templates: CleaningTaskTemplate[];
  members: Member[];
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showZones, setShowZones] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {showAddForm ? "Отменить" : "+ Добавить задачу"}
        </button>
        <button
          type="button"
          onClick={() => setShowZones((v) => !v)}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {showZones ? "Скрыть зоны" : "Управлять зонами"}
        </button>
      </div>

      {showZones && <ZoneManager zones={zones} />}

      {showAddForm && (
        <AddTaskForm
          zones={zones}
          templates={templates}
          members={members}
          onDone={() => setShowAddForm(false)}
        />
      )}

      {TIER_ORDER.map((tier) => {
        const tierTasks = tasks.filter((task) => task.tier === tier && task.is_active);
        return (
          <section key={tier} className="space-y-2">
            <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {TIER_LABELS[tier]}
            </h2>
            {tierTasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-zinc-200 p-4 text-center text-sm text-zinc-400 dark:border-zinc-800 dark:text-zinc-600">
                Нет задач в этой категории.
              </p>
            ) : (
              <ul className="space-y-2">
                {tierTasks.map((task) => (
                  <TaskRow key={task.id} task={task} zones={zones} members={members} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
