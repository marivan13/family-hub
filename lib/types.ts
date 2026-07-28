export type Visibility = "shared" | "private";

export type Todo = {
  id: string;
  owner_id: string;
  title: string;
  is_done: boolean;
  visibility: Visibility;
  created_at: string;
  updated_at: string;
};

// Shape returned when we join the owner's profile for display.
export type TodoWithOwner = Todo & {
  owner: { display_name: string | null; email: string } | null;
};
