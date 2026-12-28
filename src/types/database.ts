export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type TaskStatus = "todo" | "in_progress" | "in_review" | "done";
export type TaskPriority = "low" | "normal" | "high";

type OwnedRow = {
  id: string;
  user_id: string;
  created_at: string;
};

export type Task = OwnedRow & {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  updated_at: string;
  status_changed_at: string;
};

export type TeamMember = OwnedRow & {
  name: string;
  avatar_color: string;
};

export type Label = OwnedRow & {
  name: string;
  color: string;
};

export type TaskAssignee = {
  user_id: string;
  task_id: string;
  member_id: string;
  assigned_at: string;
};

export type TaskLabel = {
  user_id: string;
  task_id: string;
  label_id: string;
  created_at: string;
};

export type Comment = OwnedRow & {
  task_id: string;
  body: string;
};

export type ActivityEvent = "created" | "status_changed" | "task_updated"
  | "assignee_added" | "assignee_removed" | "label_added" | "label_removed";

export type TaskActivity = OwnedRow & {
  task_id: string;
  event_type: ActivityEvent;
  change_data: Json;
};

type Table<Row, Insert, Update, Relationships extends object[] = []> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: Relationships;
};

type OwnedTaskRelationship<Name extends string> = {
  foreignKeyName: Name;
  columns: ["user_id", "task_id"];
  isOneToOne: false;
  referencedRelation: "tasks";
  referencedColumns: ["user_id", "id"];
};

export type Database = {
  public: {
    Tables: {
      tasks: Table<
        Task,
        Pick<Task, "title"> & Partial<Pick<Task, "id" | "description" | "status" | "priority" | "due_date">>,
        Partial<Pick<Task, "title" | "description" | "status" | "priority" | "due_date">>
      >;
      team_members: Table<
        TeamMember,
        Pick<TeamMember, "name"> & Partial<Pick<TeamMember, "id" | "avatar_color">>,
        Partial<Pick<TeamMember, "name" | "avatar_color">>
      >;
      labels: Table<
        Label,
        Pick<Label, "name"> & Partial<Pick<Label, "id" | "color">>,
        Partial<Pick<Label, "name" | "color">>
      >;
      task_assignees: Table<
        TaskAssignee,
        Pick<TaskAssignee, "task_id" | "member_id">,
        Record<string, never>,
        [
          OwnedTaskRelationship<"task_assignees_task_owner_fkey">,
          {
            foreignKeyName: "task_assignees_member_owner_fkey";
            columns: ["user_id", "member_id"];
            isOneToOne: false;
            referencedRelation: "team_members";
            referencedColumns: ["user_id", "id"];
          },
        ]
      >;
      task_labels: Table<
        TaskLabel,
        Pick<TaskLabel, "task_id" | "label_id">,
        Record<string, never>,
        [
          OwnedTaskRelationship<"task_labels_task_owner_fkey">,
          {
            foreignKeyName: "task_labels_label_owner_fkey";
            columns: ["user_id", "label_id"];
            isOneToOne: false;
            referencedRelation: "labels";
            referencedColumns: ["user_id", "id"];
          },
        ]
      >;
      comments: Table<
        Comment,
        Pick<Comment, "task_id" | "body">,
        Record<string, never>,
        [OwnedTaskRelationship<"comments_task_owner_fkey">]
      >;
      task_activity: Table<
        TaskActivity,
        Record<string, never>,
        Record<string, never>,
        [OwnedTaskRelationship<"task_activity_task_owner_fkey">]
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
