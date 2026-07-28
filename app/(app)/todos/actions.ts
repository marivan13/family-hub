"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Visibility = "shared" | "private";

export async function addTodo(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const visibility = (String(formData.get("visibility")) === "shared"
    ? "shared"
    : "private") as Visibility;

  if (!title) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("todos").insert({
    title,
    visibility,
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
