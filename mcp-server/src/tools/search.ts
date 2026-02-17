import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { asanaGet } from "../client/asana-client.js";
import { AsanaTask } from "../types/asana-api.js";
import { SearchInput } from "../types/tool-inputs.js";

export function registerSearchTools(server: McpServer): void {
  server.tool(
    "asana_search",
    "Search for tasks in an Asana workspace by text, assignee, project, completion status, or due date",
    SearchInput.shape,
    async ({
      workspace_gid,
      text,
      assignee,
      projects,
      completed,
      due_on_before,
      due_on_after,
      sort_by,
    }) => {
      const query: Record<string, string | boolean | undefined> = {
        text,
        opt_fields:
          "gid,name,completed,due_on,assignee,assignee.name,projects,projects.name,permalink_url",
      };

      if (assignee) query["assignee.any"] = assignee;
      if (projects?.length) query["projects.any"] = projects.join(",");
      if (completed !== undefined) query.completed = completed;
      if (due_on_before) query["due_on.before"] = due_on_before;
      if (due_on_after) query["due_on.after"] = due_on_after;
      if (sort_by) query.sort_by = sort_by;

      const response = await asanaGet<{ data: unknown[] }>(
        `/workspaces/${workspace_gid}/tasks/search`,
        query
      );
      const tasks = response.data.map((t) => AsanaTask.parse(t));

      return {
        content: [
          {
            type: "text" as const,
            text: `Found ${tasks.length} task(s):\n${JSON.stringify(tasks, null, 2)}`,
          },
        ],
      };
    }
  );
}
