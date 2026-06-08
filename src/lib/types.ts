export type TRoleName = "admin" | "project_manager" | "team_member";

export interface IRole {
  _id: string;
  name: TRoleName;
  description?: string;
  permissions: {
    project: { create: boolean; read: boolean; update: boolean; delete: boolean };
    task: {
      create: boolean;
      read: boolean;
      update: boolean;
      delete: boolean;
      assign: boolean;
      status_change: boolean;
    };
    team: { add_member: boolean; view_members: boolean };
    dashboard: { view: boolean };
    activity_log: { view: boolean };
  };
}

export interface IUser {
  _id: string;
  user_name: string;
  user_email: string;
  roleId: string | IRole;
  user_status?: "active" | "in-active";
  createdAt?: string;
  updatedAt?: string;
}

export interface IProject {
  _id: string;
  project_name: string;
  project_description?: string;
  project_deadline: string;
  project_status: "active" | "completed" | "on_hold";
  user_id: string | IUser;
  members?: (string | IUser)[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ITask {
  _id: string;
  task_title: string;
  task_description: string;
  project_id: string | { _id: string; project_name: string };
  user_id: string | IUser;
  assignedMembers: (string | IUser)[];
  task_dueDate: string;
  task_priority: "high" | "medium" | "low";
  task_status: "todo" | "in_progress" | "completed";
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  pagination?: { total: number; page: number; limit: number; totalPages: number };
}

export interface Paginated<T> {
  data: T[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}