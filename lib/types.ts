export type Visibility = "shared" | "private";

export type Priority = "low" | "medium" | "high";

export const PRIORITIES: Priority[] = ["low", "medium", "high"];

export type Category = {
  id: string;
  name: string;
  color: string;
  created_at: string;
};

export type Todo = {
  id: string;
  owner_id: string;
  title: string;
  is_done: boolean;
  visibility: Visibility;
  category_id: string | null;
  priority: Priority;
  assignee_id: string | null;
  created_at: string;
  updated_at: string;
};

// A family member, as needed for the assignee picker.
export type Member = {
  id: string;
  display_name: string | null;
  email: string;
};

export type ProfileRef = { display_name: string | null; email: string } | null;

// Shape returned when we join related rows for display.
export type TodoWithRelations = Todo & {
  owner: ProfileRef;
  assignee: ProfileRef;
  category: { id: string; name: string; color: string } | null;
};

// ----------------------------------------------------------------------------
// Cleaning section
// ----------------------------------------------------------------------------

export type CleaningTier = "daily" | "weekly" | "general";

export const CLEANING_TIERS: CleaningTier[] = ["daily", "weekly", "general"];

export type IntervalUnit = "day" | "week" | "month";

export type CleaningZone = {
  id: string;
  name: string;
  sort_order: number;
  created_at: string;
};

export type CleaningTaskTemplate = {
  id: string;
  title: string;
  description: string | null;
  tier: CleaningTier;
  suggested_interval_unit: IntervalUnit | null;
  suggested_interval_value: number | null;
  suggested_weekdays: number[] | null;
  is_custom: boolean;
  created_at: string;
};

// A recurring task in the family's active cleaning plan. Recurrence is either
// `weekdays` (fixed days of the week, ISO numbering 1=Mon..7=Sun) or an
// `interval_unit` + `interval_value` pair — never both.
export type CleaningTask = {
  id: string;
  title: string;
  description: string | null;
  zone_id: string | null;
  tier: CleaningTier;
  weekdays: number[] | null;
  interval_unit: IntervalUnit | null;
  interval_value: number | null;
  default_assignee_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type CleaningTaskWithRelations = CleaningTask & {
  zone: { id: string; name: string } | null;
  default_assignee: ProfileRef;
};

// One calendar instance of a recurring task — what actually gets checked off.
export type CleaningOccurrence = {
  id: string;
  task_id: string;
  due_date: string;
  assignee_id: string | null;
  is_done: boolean;
  completed_at: string | null;
  completed_by: string | null;
  created_at: string;
};

export type CleaningOccurrenceWithRelations = CleaningOccurrence & {
  task: { id: string; title: string; tier: CleaningTier; zone_id: string | null } | null;
  assignee: ProfileRef;
  completed_by_profile: ProfileRef;
};

// ----------------------------------------------------------------------------
// Tracker section
// ----------------------------------------------------------------------------

export type TrackerKind = "checkbox" | "text";

export const TRACKER_KINDS: TrackerKind[] = ["checkbox", "text"];

export type Tracker = {
  id: string;
  owner_id: string;
  title: string;
  kind: TrackerKind;
  visibility: Visibility;
  created_at: string;
  updated_at: string;
};

export type TrackerWithRelations = Tracker & {
  owner: ProfileRef;
};

export type TrackerEntry = {
  id: string;
  tracker_id: string;
  owner_id: string;
  entry_date: string;
  text_value: string | null;
  is_done: boolean;
  created_at: string;
};

export type TrackerEntryWithRelations = TrackerEntry & {
  tracker: {
    id: string;
    title: string;
    kind: TrackerKind;
    visibility: Visibility;
    owner_id: string;
  } | null;
  owner: ProfileRef;
};
