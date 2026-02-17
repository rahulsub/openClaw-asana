#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { registerWorkspaceTools } from "./tools/workspaces.js";
import { registerProjectTools } from "./tools/projects.js";
import { registerSectionTools } from "./tools/sections.js";
import { registerTaskTools } from "./tools/tasks.js";
import { registerCommentTools } from "./tools/comments.js";
import { registerUserTools } from "./tools/users.js";
import { registerTagTools } from "./tools/tags.js";
import { registerSearchTools } from "./tools/search.js";

const server = new McpServer({
  name: "asana",
  version: "1.0.0",
});

// Register all tool groups
registerWorkspaceTools(server);
registerProjectTools(server);
registerSectionTools(server);
registerTaskTools(server);
registerCommentTools(server);
registerUserTools(server);
registerTagTools(server);
registerSearchTools(server);

// Start on stdio transport
const transport = new StdioServerTransport();
await server.connect(transport);
