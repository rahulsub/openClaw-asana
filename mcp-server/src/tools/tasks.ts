import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { asanaGet, asanaPost, asanaPut } from "../client/asana-client.js";
import { AsanaTask } from "../types/asana-api.js";
import {
  ListTasksInput,
  GetTaskInput,
  CreateTaskInput,
  UpdateTaskInput,
  CompleteTaskInput,
  CreateSubtaskInput,
  SetDependenciesInput,
} from "../types/tool-inputs.js";

const TASK_FIELDS =
  "gid,name,notes,completed,completed_at,created_at,modified_at,due_on,due_at,start_on,assignee,assignee.name,parent,projects,projects.name,memberships,memberships.project.name,memberships.section.name,tags,tags.name,dependencies,dependents,num_subtasks,permalink_url";

export function registerTaskTools(server: McpServer): void {
  server.tool(
    "asana_list_tasks",
    "List tasks filtered by project, section, or assignee. At least one filter is required.",
    ListTasksInput.shape,
    async ({ project_gid, section_gid, assignee_gid, workspace_gid, completed_since }) => {
      let path: string;
      const query: Record<string, string | undefined> = {
        opt_fields: TASK_FIELDS,
      };

      if (section_gid) {
        path = `/sections/${section_gid}/tasks`;
      } else if (project_gid) {
        path = `/projects/${project_gid}/tasks`;
      } else if (assignee_gid && workspace_gid) {
        path = "/tasks";
        query.assignee = assignee_gid;
        query.workspace = workspace_gid;
      } else {
        return {
          content: [
            {
              type: "text" as const,
              text: "Error: Provide project_gid, section_gid, or both assignee_gid and workspace_gid.",
            },
          ],
          isError: true,
        };
      }

      if (completed_since) query.completed_since = completed_since;

      const response = await asanaGet<{ data: unknown[] }>(path, query);
      const tasks = response.data.map((t) => AsanaTask.parse(t));

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(tasks, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_get_task",
    "Get full details of a specific Asana task including notes, assignee, subtasks, and dependencies",
    GetTaskInput.shape,
    async ({ task_gid }) => {
      const response = await asanaGet<{ data: unknown }>(
        `/tasks/${task_gid}`,
        { opt_fields: TASK_FIELDS }
      );
      const task = AsanaTask.parse(response.data);

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(task, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_create_task",
    "Create a new task in an Asana workspace. Can be added to projects and assigned to users.",
    CreateTaskInput.shape,
    async ({ workspace_gid, name, notes, assignee, due_on, projects, tags, parent }) => {
      const body: Record<string, unknown> = {
        workspace: workspace_gid,
        name,
      };
      if (notes !== undefined) body.notes = notes;
      if (assignee !== undefined) body.assignee = assignee;
      if (due_on !== undefined) body.due_on = due_on;
      if (projects !== undefined) body.projects = projects;
      if (tags !== undefined) body.tags = tags;
      if (parent !== undefined) body.parent = parent;

      const response = await asanaPost<{ data: unknown }>("/tasks", body);
      const task = AsanaTask.parse(response.data);

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(task, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_update_task",
    "Update fields on an existing Asana task (name, notes, assignee, due date, completion status)",
    UpdateTaskInput.shape,
    async ({ task_gid, name, notes, assignee, due_on, completed }) => {
      const body: Record<string, unknown> = {};
      if (name !== undefined) body.name = name;
      if (notes !== undefined) body.notes = notes;
      if (assignee !== undefined) body.assignee = assignee;
      if (due_on !== undefined) body.due_on = due_on;
      if (completed !== undefined) body.completed = completed;

      const response = await asanaPut<{ data: unknown }>(
        `/tasks/${task_gid}`,
        body
      );
      const task = AsanaTask.parse(response.data);

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(task, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_complete_task",
    "Mark an Asana task as complete or reopen it",
    CompleteTaskInput.shape,
    async ({ task_gid, completed }) => {
      const response = await asanaPut<{ data: unknown }>(
        `/tasks/${task_gid}`,
        { completed }
      );
      const task = AsanaTask.parse(response.data);

      return {
        content: [
          {
            type: "text" as const,
            text: `Task ${task.name} ${completed ? "completed" : "reopened"}.\n${JSON.stringify(task, null, 2)}`,
          },
        ],
      };
    }
  );

  server.tool(
    "asana_create_subtask",
    "Create a subtask under a parent Asana task",
    CreateSubtaskInput.shape,
    async ({ parent_task_gid, name, notes, assignee, due_on }) => {
      const body: Record<string, unknown> = { name };
      if (notes !== undefined) body.notes = notes;
      if (assignee !== undefined) body.assignee = assignee;
      if (due_on !== undefined) body.due_on = due_on;

      const response = await asanaPost<{ data: unknown }>(
        `/tasks/${parent_task_gid}/subtasks`,
        body
      );
      const task = AsanaTask.parse(response.data);

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(task, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_set_dependencies",
    "Set which tasks a given Asana task depends on (must complete first)",
    SetDependenciesInput.shape,
    async ({ task_gid, dependencies }) => {
      await asanaPost(`/tasks/${task_gid}/addDependencies`, {
        dependencies,
      });

      return {
        content: [
          {
            type: "text" as const,
            text: `Dependencies set on task ${task_gid}: ${dependencies.join(", ")}`,
          },
        ],
      };
    }
  );
}
