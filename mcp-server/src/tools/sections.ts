import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { asanaGet, asanaPost } from "../client/asana-client.js";
import { AsanaSection } from "../types/asana-api.js";
import {
  ListSectionsInput,
  CreateSectionInput,
  AddTaskToSectionInput,
} from "../types/tool-inputs.js";

export function registerSectionTools(server: McpServer): void {
  server.tool(
    "asana_list_sections",
    "List all sections in an Asana project",
    ListSectionsInput.shape,
    async ({ project_gid }) => {
      const response = await asanaGet<{ data: unknown[] }>(
        `/projects/${project_gid}/sections`,
        { opt_fields: "gid,name,created_at" }
      );
      const sections = response.data.map((s) => AsanaSection.parse(s));

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(sections, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_create_section",
    "Create a new section in an Asana project",
    CreateSectionInput.shape,
    async ({ project_gid, name }) => {
      const response = await asanaPost<{ data: unknown }>(
        `/projects/${project_gid}/sections`,
        { name }
      );
      const section = AsanaSection.parse(response.data);

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(section, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_add_task_to_section",
    "Add or move a task to a specific section in an Asana project",
    AddTaskToSectionInput.shape,
    async ({ section_gid, task_gid }) => {
      await asanaPost(`/sections/${section_gid}/addTask`, {
        task: task_gid,
      });

      return {
        content: [
          {
            type: "text" as const,
            text: `Task ${task_gid} added to section ${section_gid}`,
          },
        ],
      };
    }
  );
}
