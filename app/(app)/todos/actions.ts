"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Priority, Visibility } from "@/lib/types";

const PRIORITIES: Priority[] = ["low", "medium", "high"];

function parsePriority(input: unknown): Priority {
  const value = String(input);
  return (PRIORITIES as string[]).includes(value)
    ? (value as Priority)
    : "medium";
}

// Treat empty string / "none" as "no selection" (null).
function parseId(input: unknown): string | null {
  const value = String(input ?? "").trim();
  return value === "" || value === "none" ? null : value;
}

export async function addTodo(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const visibility = (String(formData.get("visibility")) === "shared"
    ? "shared"
    : "private") as Visibility;
  const priority = parsePriority(formData.get("priority"));
  const category_id = parseId(formData.get("category_id"));
  const assignee_id = parseId(formData.get("assignee_id"));

  if (!title) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("todos").insert({
    title,
    visibility,
    priority,
    category_id,
    assignee_id,
    owner_id: user.id,
  });

  revalidatePath("/todos");
}

export async function toggleTodo(id: string, isDone: boolean) {
  const supabase = await createClient();
  await supabase.from("todos").update({ is_done: isDone }).eq("id", id);
  revalidatePath("/todos");
}

export async function deleteTodo(id: string) {
  const supabase = await createClient();
  await supabase.from("todos").delete().eq("id", id);
  revalidatePath("/todos");
}

export async function setVisibility(id: string, visibility: Visibility) {
  const supabase = await createClient();
  await supabase.from("todos").update({ visibility }).eq("id", id);
  revalidatePath("/todos");
}

export async function setPriority(id: string, priority: Priority) {
  const supabase = await createClient();
  await supabase
    .from("todos")
    .update({ priority: parsePriority(priority) })
    .eq("id", id);
  revalidatePath("/todos");
}

export async function setCategory(id: string, categoryId: string | null) {
  const supabase = await createClient();
  await supabase
    .from("todos")
    .update({ category_id: parseId(categoryId) })
    .eq("id", id);
  revalidatePath("/todos");
}

export async function setAssignee(id: string, assigneeId: string | null) {
  const supabase = await createClient();
  await supabase
    .from("todos")
    .update({ assignee_id: parseId(assigneeId) })
    .eq("id", id);
  revalidatePath("/todos");
}
