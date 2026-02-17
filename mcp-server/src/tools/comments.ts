import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { asanaGet, asanaPost } from "../client/asana-client.js";
import { AsanaStory } from "../types/asana-api.js";
import { ListStoriesInput, AddCommentInput } from "../types/tool-inputs.js";

export function registerCommentTools(server: McpServer): void {
  server.tool(
    "asana_list_stories",
    "List comments and activity history on an Asana task",
    ListStoriesInput.shape,
    async ({ task_gid }) => {
      const response = await asanaGet<{ data: unknown[] }>(
        `/tasks/${task_gid}/stories`,
        { opt_fields: "gid,text,type,created_at,created_by,created_by.name,resource_subtype" }
      );
      const stories = response.data.map((s) => AsanaStory.parse(s));

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(stories, null, 2) },
        ],
      };
    }
  );

  server.tool(
    "asana_add_comment",
    "Add a comment to an Asana task",
    AddCommentInput.shape,
    async ({ task_gid, text }) => {
      const response = await asanaPost<{ data: unknown }>(
        `/tasks/${task_gid}/stories`,
        { text }
      );
      const story = AsanaStory.parse(response.data);

      return {
        content: [
          { type: "text" as const, text: JSON.stringify(story, null, 2) },
        ],
      };
    }
  );
}
