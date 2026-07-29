"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const HEX = /^#[0-9a-fA-F]{6}$/;

function normalizeColor(input: unknown): string {
  const value = String(input ?? "").trim();
  return HEX.test(value) ? value : "#6b7280";
}

export async function addCategory(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const color = normalizeColor(formData.get("color"));
  if (!name) return { error: "Name is required." };

  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({ name, color });

  if (error) {
    return {
      error:
        error.code === "23505"
          ? "A category with that name already exists."
          : error.message,
    };
  }

  revalidatePath("/settings");
  revalidatePath("/todos");
  return { error: null };
}

export async function updateCategory(
  id: string,
  values: { name: string; color: string },
) {
  const name = values.name.trim();
  const color = normalizeColor(values.color);
  if (!name) return { error: "Name is required." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update({ name, color })
    .eq("id", id);

  if (error) {
    return {
      error:
        error.code === "23505"
          ? "A category with that name already exists."
          : error.message,
    };
  }

  revalidatePath("/settings");
  revalidatePath("/todos");
  return { error: null };
}

export async function deleteCategory(id: string) {
  const supabase = await createClient();
  // Todos referencing this category have category_id set to null (see migration).
  await supabase.from("categories").delete().eq("id", id);
  revalidatePath("/settings");
  revalidatePath("/todos");
}
