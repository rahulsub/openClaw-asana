import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { asanaGet } from "../client/asana-client.js";
import { AsanaWorkspace, AsanaUser, asanaPagedResponse } from "../types/asana-api.js";
import { ListWorkspacesInput, GetWorkspaceUsersInput } from "../types/tool-inputs.js";

export function registerWorkspaceTools(server: McpServer): void {
  server.tool(
    "asana_list_workspaces",
    "List all Asana workspaces the authenticated user has access to",
    ListWorkspacesInput.shape,
    async () => {
      const response = await asanaGet<{ data: unknown[] }>("/workspaces", {
        opt_fields: "gid,name,is_organization",
      });

      const workspaces = response.data.map((w) => AsanaWorkspace.parse(w));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(workspaces, null, 2),
          },
        ],
      };
    }
  );

  server.tool(
    "asana_get_workspace_users",
    "List users in an Asana workspace",
    GetWorkspaceUsersInput.shape,
    async ({ workspace_gid }) => {
      const response = await asanaGet<{ data: unknown[] }>(
        `/workspaces/${workspace_gid}/users`,
        { opt_fields: "gid,name,email" }
      );

      const users = response.data.map((u) => AsanaUser.parse(u));

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(users, null, 2),
          },
        ],
      };
    }
  );
}
