export type Todo = {
  content: string;
  status: "pending" | "in_progress" | "completed";
  id: string;
};
