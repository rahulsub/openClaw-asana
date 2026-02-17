# Asana Plugin for Claude Code

## Architecture

This is an MCP (Model Context Protocol) server that provides Asana integration for Claude Code agents. It uses OAuth 2.0 with PKCE for authentication and communicates via stdio transport.

### Directory Layout

- `mcp-server/` — The MCP server (TypeScript, runs as a subprocess)
  - `src/auth/` — OAuth 2.0 PKCE flow, token storage (keychain + encrypted fallback), auto-refresh
  - `src/client/` — HTTP client with rate limiting (150 RPM), retry, error sanitization
  - `src/tools/` — 22 MCP tools organized by Asana resource type
  - `src/types/` — Zod schemas for API responses and tool inputs
- `src/bin/install.ts` — Interactive installer (OAuth flow + MCP registration)
- `.claude/skills/` — Three workflow skills (triage, standup, plan)

### Key Design Decisions

- **No Asana SDK** — Uses `fetch` directly for full control over auth headers and response validation
- **Zod validation** — All API responses and tool inputs validated with Zod schemas
- **Token security** — macOS Keychain primary, AES-256-GCM encrypted file fallback
- **Error sanitization** — Bearer tokens stripped from all error messages

### Building

```bash
cd mcp-server && npm install && npm run build
```

### Running

The server is started automatically by Claude Code via stdio transport. Manual start:

```bash
node mcp-server/dist/index.js
```

### Tools Available

| Category | Tools |
|----------|-------|
| Workspaces | `asana_list_workspaces`, `asana_get_workspace_users` |
| Projects | `asana_list_projects`, `asana_get_project`, `asana_create_project`, `asana_update_project` |
| Sections | `asana_list_sections`, `asana_create_section`, `asana_add_task_to_section` |
| Tasks | `asana_list_tasks`, `asana_get_task`, `asana_create_task`, `asana_update_task`, `asana_complete_task`, `asana_create_subtask`, `asana_set_dependencies` |
| Comments | `asana_list_stories`, `asana_add_comment` |
| Users | `asana_auth_status` |
| Tags | `asana_list_tags`, `asana_modify_tag` |
| Search | `asana_search` |
