import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { asanaGet } from "../client/asana-client.js";
import { AsanaUser } from "../types/asana-api.js";
import { AuthStatusInput } from "../types/tool-inputs.js";

export function registerUserTools(server: McpServer): void {
  server.tool(
    "asana_auth_status",
    "Check Asana authentication status and get the current user's info and workspaces",
    AuthStatusInput.shape,
    async () => {
      try {
        const response = await asanaGet<{ data: unknown }>("/users/me", {
          opt_fields: "gid,name,email,workspaces,workspaces.name",
        });
        const user = AsanaUser.parse(response.data);

        return {
          content: [
            {
              type: "text" as const,
              text: `Authenticated as: ${user.name} (${user.email})\n\nWorkspaces:\n${
                user.workspaces
                  ?.map((w) => `  - ${w.name} (${w.gid})`)
                  .join("\n") ?? "  None"
              }\n\nFull details:\n${JSON.stringify(user, null, 2)}`,
            },
          ],
        };
      } catch (err) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Not authenticated. Run the Asana installer to set up authentication.\nError: ${err instanceof Error ? err.message : String(err)}`,
            },
          ],
          isError: true,
        };
      }
    }
  );
}
