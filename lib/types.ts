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

type ProfileRef = { display_name: string | null; email: string } | null;

// Shape returned when we join related rows for display.
export type TodoWithRelations = Todo & {
  owner: ProfileRef;
  assignee: ProfileRef;
  category: { id: string; name: string; color: string } | null;
};
