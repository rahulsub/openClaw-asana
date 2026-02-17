import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { asanaGet, asanaPost } from "../client/asana-client.js";
import { AsanaTag } from "../types/asana-api.js";
import { ListTagsInput, ModifyTagInput } from "../types/tool-inputs.js";

export function registerTagTools(server: McpServer): void {
  server.tool(
    "asana_list_tags",
    "List all tags in an Asana workspace",
    ListTagsInput.shape,
    async ({ workspace_gid }) => {
      const response = await asanaGet<{ data: unknown[] }>(
        `/workspaces/${workspace_gid}/tags`,
        { opt_fields: "gid,name,color,notes" }
      );
      const tags = response.data.map((t) => AsanaTag.parse(t));

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(tags, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_modify_tag",
    "Add or remove a tag on an Asana task",
    ModifyTagInput.shape,
    async ({ task_gid, tag_gid, action }) => {
      const endpoint =
        action === "add"
          ? `/tasks/${task_gid}/addTag`
          : `/tasks/${task_gid}/removeTag`;

      await asanaPost(endpoint, { tag: tag_gid });

      return {
        content: [
          {
            type: "text" as const,
            text: `Tag ${tag_gid} ${action === "add" ? "added to" : "removed from"} task ${task_gid}`,
          },
        ],
      };
    }
  );
}
