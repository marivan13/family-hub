"use client";

import { useTransition } from "react";
import type { CleaningTaskWithRelations, CleaningZone, Member } from "@/lib/types";
import { describeRecurrence } from "@/lib/cleaning/recurrence";
import { deleteTask, updateTask } from "./actions";

const selectClass =
  "rounded-md border border-zinc-300 bg-white px-1.5 py-1 text-xs text-zinc-700 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:focus:border-zinc-100";

function memberLabel(member: Member) {
  return member.display_name || member.email;
}

export function TaskRow({
  task,
  zones,
  members,
}: {
  task: CleaningTaskWithRelations;
  zones: CleaningZone[];
  members: Member[];
}) {
  const [isPending, startTransition] = useTransition();

  function handleZoneChange(zoneId: string) {
    startTransition(async () => {
      await updateTask(task.id, {
        title: task.title,
        description: task.description,
        zone_id: zoneId === "none" ? null : zoneId,
        default_assignee_id: task.default_assignee_id,
        is_active: task.is_active,
      });
    });
  }

  function handleAssigneeChange(assigneeId: string) {
    startTransition(async () => {
      await updateTask(task.id, {
        title: task.title,
        description: task.description,
        zone_id: task.zone_id,
        default_assignee_id: assigneeId === "none" ? null : assigneeId,
        is_active: task.is_active,
      });
    });
  }

  return (
    <li
      className={`rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900 ${
        isPending ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-zinc-900 dark:text-zinc-50">{task.title}</p>
          <p className="mt-0.5 text-xs text-zinc-400 dark:text-zinc-500">
            {describeRecurrence(task)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => startTransition(() => deleteTask(task.id))}
          className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-950"
          title="Удалить"
        >
          Удалить
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select
          value={task.zone_id ?? "none"}
          onChange={(e) => handleZoneChange(e.target.value)}
          className={selectClass}
        >
          <option value="none">Без зоны</option>
          {zones.map((zone) => (
            <option key={zone.id} value={zone.id}>
              {zone.name}
            </option>
          ))}
        </select>

        <select
          value={task.default_assignee_id ?? "none"}
          onChange={(e) => handleAssigneeChange(e.target.value)}
          className={selectClass}
        >
          <option value="none">Не назначено</option>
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
