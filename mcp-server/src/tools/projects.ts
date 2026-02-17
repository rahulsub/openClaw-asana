import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { asanaGet, asanaPost, asanaPut } from "../client/asana-client.js";
import { AsanaProject } from "../types/asana-api.js";
import {
  ListProjectsInput,
  GetProjectInput,
  CreateProjectInput,
  UpdateProjectInput,
} from "../types/tool-inputs.js";

const PROJECT_FIELDS =
  "gid,name,notes,archived,color,created_at,modified_at,due_on,start_on,layout,owner,team,workspace,public";

export function registerProjectTools(server: McpServer): void {
  server.tool(
    "asana_list_projects",
    "List projects in an Asana workspace, optionally filtered by team",
    ListProjectsInput.shape,
    async ({ workspace_gid, team_gid, archived }) => {
      const query: Record<string, string | boolean | undefined> = {
        workspace: workspace_gid,
        opt_fields: PROJECT_FIELDS,
      };
      if (team_gid) query.team = team_gid;
      if (archived !== undefined) query.archived = archived;

      const response = await asanaGet<{ data: unknown[] }>("/projects", query);
      const projects = response.data.map((p) => AsanaProject.parse(p));

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(projects, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_get_project",
    "Get detailed information about a specific Asana project",
    GetProjectInput.shape,
    async ({ project_gid }) => {
      const response = await asanaGet<{ data: unknown }>(
        `/projects/${project_gid}`,
        { opt_fields: PROJECT_FIELDS }
      );
      const project = AsanaProject.parse(response.data);

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(project, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_create_project",
    "Create a new project in an Asana workspace",
    CreateProjectInput.shape,
    async ({ workspace_gid, name, notes, team_gid, layout, color, public: isPublic }) => {
      const body: Record<string, unknown> = {
        workspace: workspace_gid,
        name,
      };
      if (notes !== undefined) body.notes = notes;
      if (team_gid !== undefined) body.team = team_gid;
      if (layout !== undefined) body.layout = layout;
      if (color !== undefined) body.color = color;
      if (isPublic !== undefined) body.public = isPublic;

      const response = await asanaPost<{ data: unknown }>("/projects", body);
      const project = AsanaProject.parse(response.data);

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(project, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_update_project",
    "Update an existing Asana project's name, notes, archived status, or color",
    UpdateProjectInput.shape,
    async ({ project_gid, name, notes, archived, color }) => {
      const body: Record<string, unknown> = {};
      if (name !== undefined) body.name = name;
      if (notes !== undefined) body.notes = notes;
      if (archived !== undefined) body.archived = archived;
      if (color !== undefined) body.color = color;

      const response = await asanaPut<{ data: unknown }>(
        `/projects/${project_gid}`,
        body
      );
      const project = AsanaProject.parse(response.data);

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(project, null, 2) },
        ],
      };
    }
  );
}
