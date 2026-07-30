"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { TrackerKind, Visibility } from "@/lib/types";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function parseKind(input: unknown): TrackerKind {
  return String(input) === "text" ? "text" : "checkbox";
}

function parseVisibility(input: unknown): Visibility {
  return String(input) === "shared" ? "shared" : "private";
}

// ----------------------------------------------------------------------------
// Trackers
// ----------------------------------------------------------------------------

export async function addTracker(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const kind = parseKind(formData.get("kind"));
  const visibility = parseVisibility(formData.get("visibility"));
  if (!title) return { error: "Название обязательно." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Нужно войти." };

  const { error } = await supabase.from("trackers").insert({
    title,
    kind,
    visibility,
    owner_id: user.id,
  });

  if (error) return { error: error.message };

  revalidatePath("/tracker");
  return { error: null };
}

export async function setTrackerVisibility(id: string, visibility: Visibility) {
  const supabase = await createClient();
  await supabase
    .from("trackers")
    .update({ visibility: parseVisibility(visibility) })
    .eq("id", id);
  revalidatePath("/tracker");
}

export async function deleteTracker(id: string) {
  const supabase = await createClient();
  await supabase.from("trackers").delete().eq("id", id);
  revalidatePath("/tracker");
}

// ----------------------------------------------------------------------------
// Entries
// ----------------------------------------------------------------------------

export async function toggleCheckboxEntry(trackerId: string, isDone: boolean) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const today = todayISO();

  const { data: existing } = await supabase
    .from("tracker_entries")
    .select("id")
    .eq("tracker_id", trackerId)
    .eq("entry_date", today)
    .is("text_value", null)
    .maybeSingle();

  if (existing) {
    if (isDone) {
      await supabase
        .from("tracker_entries")
        .update({ is_done: true })
        .eq("id", existing.id);
    } else {
      await supabase.from("tracker_entries").delete().eq("id", existing.id);
    }
  } else if (isDone) {
    await supabase.from("tracker_entries").insert({
      tracker_id: trackerId,
      owner_id: user.id,
      entry_date: today,
      text_value: null,
      is_done: true,
    });
  }

  revalidatePath("/tracker");
}

export async function addTextEntry(trackerId: string, text: string) {
  const value = text.trim();
  if (!value) return { error: "Текст обязателен." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Нужно войти." };

  const { error } = await supabase.from("tracker_entries").insert({
    tracker_id: trackerId,
    owner_id: user.id,
    entry_date: todayISO(),
    text_value: value,
    is_done: false,
  });

  if (error) return { error: error.message };

  revalidatePath("/tracker");
  return { error: null };
}

export async function deleteEntry(id: string) {
  const supabase = await createClient();
  await supabase.from("tracker_entries").delete().eq("id", id);
  revalidatePath("/tracker");
}
