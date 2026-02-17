import { z } from "zod";

// ── Workspaces ───────────────────────────────────────────────────────

export const ListWorkspacesInput = z.object({});

export const GetWorkspaceUsersInput = z.object({
  workspace_gid: z.string().describe("Workspace GID"),
});

// ── Projects ─────────────────────────────────────────────────────────

export const ListProjectsInput = z.object({
  workspace_gid: z.string().describe("Workspace GID"),
  team_gid: z.string().optional().describe("Filter by team GID"),
  archived: z.boolean().optional().describe("Filter by archived status"),
});

export const GetProjectInput = z.object({
  project_gid: z.string().describe("Project GID"),
});

export const CreateProjectInput = z.object({
  workspace_gid: z.string().describe("Workspace GID"),
  name: z.string().describe("Project name"),
  notes: z.string().optional().describe("Project description"),
  team_gid: z.string().optional().describe("Team GID"),
  layout: z
    .enum(["list", "board", "timeline", "calendar"])
    .optional()
    .describe("Project layout"),
  color: z.string().optional().describe("Project color"),
  public: z.boolean().optional().describe("Whether project is public"),
});

export const UpdateProjectInput = z.object({
  project_gid: z.string().describe("Project GID"),
  name: z.string().optional().describe("New project name"),
  notes: z.string().optional().describe("New project description"),
  archived: z.boolean().optional().describe("Archive/unarchive project"),
  color: z.string().optional().nullable().describe("New project color"),
});

// ── Sections ─────────────────────────────────────────────────────────

export const ListSectionsInput = z.object({
  project_gid: z.string().describe("Project GID"),
});

export const CreateSectionInput = z.object({
  project_gid: z.string().describe("Project GID"),
  name: z.string().describe("Section name"),
});

export const AddTaskToSectionInput = z.object({
  section_gid: z.string().describe("Section GID"),
  task_gid: z.string().describe("Task GID to add to section"),
});

// ── Tasks ────────────────────────────────────────────────────────────

export const ListTasksInput = z.object({
  project_gid: z.string().optional().describe("Filter by project GID"),
  section_gid: z.string().optional().describe("Filter by section GID"),
  assignee_gid: z
    .string()
    .optional()
    .describe("Filter by assignee GID (use 'me' for current user)"),
  workspace_gid: z
    .string()
    .optional()
    .describe("Workspace GID (required when filtering by assignee)"),
  completed_since: z
    .string()
    .optional()
    .describe("ISO 8601 date — only tasks completed since this date (or 'now' for incomplete only)"),
});

export const GetTaskInput = z.object({
  task_gid: z.string().describe("Task GID"),
});

export const CreateTaskInput = z.object({
  workspace_gid: z.string().describe("Workspace GID"),
  name: z.string().describe("Task name"),
  notes: z.string().optional().describe("Task description (supports rich text)"),
  assignee: z
    .string()
    .optional()
    .describe("Assignee GID or email (use 'me' for current user)"),
  due_on: z.string().optional().describe("Due date (YYYY-MM-DD)"),
  projects: z.array(z.string()).optional().describe("Project GIDs to add task to"),
  tags: z.array(z.string()).optional().describe("Tag GIDs to apply"),
  parent: z.string().optional().describe("Parent task GID (makes this a subtask)"),
});

export const UpdateTaskInput = z.object({
  task_gid: z.string().describe("Task GID"),
  name: z.string().optional().describe("New task name"),
  notes: z.string().optional().describe("New task description"),
  assignee: z.string().optional().nullable().describe("New assignee GID or email"),
  due_on: z.string().optional().nullable().describe("New due date (YYYY-MM-DD)"),
  completed: z.boolean().optional().describe("Mark complete/incomplete"),
});

export const CompleteTaskInput = z.object({
  task_gid: z.string().describe("Task GID"),
  completed: z.boolean().describe("true to complete, false to reopen"),
});

export const CreateSubtaskInput = z.object({
  parent_task_gid: z.string().describe("Parent task GID"),
  name: z.string().describe("Subtask name"),
  notes: z.string().optional().describe("Subtask description"),
  assignee: z.string().optional().describe("Assignee GID or email"),
  due_on: z.string().optional().describe("Due date (YYYY-MM-DD)"),
});

export const SetDependenciesInput = z.object({
  task_gid: z.string().describe("Task GID"),
  dependencies: z
    .array(z.string())
    .describe("Array of task GIDs this task depends on"),
});

// ── Comments / Stories ───────────────────────────────────────────────

export const ListStoriesInput = z.object({
  task_gid: z.string().describe("Task GID"),
});

export const AddCommentInput = z.object({
  task_gid: z.string().describe("Task GID"),
  text: z.string().describe("Comment text (plain text)"),
});

// ── Tags ─────────────────────────────────────────────────────────────

export const ListTagsInput = z.object({
  workspace_gid: z.string().describe("Workspace GID"),
});

export const ModifyTagInput = z.object({
  task_gid: z.string().describe("Task GID"),
  tag_gid: z.string().describe("Tag GID"),
  action: z.enum(["add", "remove"]).describe("Whether to add or remove the tag"),
});

// ── Search ───────────────────────────────────────────────────────────

export const SearchInput = z.object({
  workspace_gid: z.string().describe("Workspace GID"),
  text: z.string().describe("Search query text"),
  assignee: z.string().optional().describe("Filter by assignee GID"),
  projects: z.array(z.string()).optional().describe("Filter by project GIDs"),
  completed: z.boolean().optional().describe("Filter by completion status"),
  due_on_before: z.string().optional().describe("Due before date (YYYY-MM-DD)"),
  due_on_after: z.string().optional().describe("Due after date (YYYY-MM-DD)"),
  sort_by: z
    .enum(["relevance", "due_date", "created_at", "modified_at", "likes"])
    .optional()
    .describe("Sort results by field"),
});

// ── Auth ─────────────────────────────────────────────────────────────

export const AuthStatusInput = z.object({});
