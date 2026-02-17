# Asana Plugin for Claude Code

A secure, first-class Asana integration for the Claude Code (clawd) plugin ecosystem. Provides full CRUD access to Asana workspaces, projects, tasks, comments, and more via 22 MCP tools, with OAuth 2.0 PKCE authentication and OS-level credential storage.

## Features

- **22 MCP tools** covering workspaces, projects, sections, tasks, comments, tags, users, and search
- **OAuth 2.0 + PKCE** authentication (no client secret required)
- **Secure token storage** via macOS Keychain (with AES-256-GCM encrypted file fallback)
- **Automatic token refresh** with transparent re-authentication
- **Rate limiting** (150 req/min token bucket) with automatic retry on 429
- **Error sanitization** — tokens are never exposed in error messages
- **3 workflow skills**: triage, standup, and sprint planning

## Quick Start

### 1. Create an Asana App

1. Go to [https://app.asana.com/0/my-apps](https://app.asana.com/0/my-apps)
2. Click **Create New App**
3. Set the **Redirect URI** to `http://localhost:9876/callback`
4. Copy the **Client ID**

### 2. Install Dependencies

```bash
# Install MCP server dependencies
cd mcp-server
npm install

# Build the server
npm run build
```

### 3. Run the Installer

```bash
cd ..
npx ts-node src/bin/install.ts
```

The installer will:
1. Ask for your Asana Client ID
2. Open your browser for OAuth authorization
3. Store tokens securely in your OS keychain
4. Register the MCP server in Claude Code settings

### 4. Verify

In Claude Code, use the `asana_auth_status` tool to verify authentication:
```
> asana_auth_status
Authenticated as: Your Name (you@example.com)
Workspaces:
  - My Workspace (123456789)
```

## Available Tools

| Tool | Description |
|------|-------------|
| `asana_list_workspaces` | List all accessible workspaces |
| `asana_get_workspace_users` | List users in a workspace |
| `asana_list_projects` | List projects (with team filter) |
| `asana_get_project` | Get project details |
| `asana_create_project` | Create a new project |
| `asana_update_project` | Update project fields |
| `asana_list_sections` | List sections in a project |
| `asana_create_section` | Create a project section |
| `asana_add_task_to_section` | Move/add task to a section |
| `asana_list_tasks` | List tasks by project, section, or assignee |
| `asana_get_task` | Get full task details |
| `asana_create_task` | Create a new task |
| `asana_update_task` | Update task fields |
| `asana_complete_task` | Mark task complete/incomplete |
| `asana_create_subtask` | Create a subtask |
| `asana_set_dependencies` | Set task dependencies |
| `asana_list_stories` | List comments/activity on a task |
| `asana_add_comment` | Add a comment to a task |
| `asana_list_tags` | List tags in a workspace |
| `asana_modify_tag` | Add/remove a tag on a task |
| `asana_search` | Search tasks with filters |
| `asana_auth_status` | Check auth status and current user |

## Skills

### `/asana-triage`
Review and triage incoming tasks. Categorizes tasks by urgency, assigns due dates, moves to sections, and adds comments.

### `/asana-standup`
Generate a standup summary with completed tasks, in-progress work, and blockers.

### `/asana-plan`
Plan sprints or milestones by creating tasks, subtasks, sections, and dependencies from a description.

## Security

| Layer | Protection |
|-------|-----------|
| Authentication | OAuth 2.0 + PKCE (no client secret stored) |
| Token storage | macOS Keychain (hardware-backed on Apple Silicon) |
| Fallback storage | AES-256-GCM with machine-derived key |
| File permissions | Config files `chmod 0600` |
| Error handling | Bearer tokens stripped from all error messages |
| Token lifecycle | Automatic refresh; short-lived access tokens |
| CSRF protection | State parameter validated in OAuth callback |
| Input validation | Zod schemas on all tool inputs |
| Rate limiting | Client-side 150 RPM token bucket |
| Transport | Local stdio only — tokens never transit a network |

## Development

```bash
# Build the MCP server
cd mcp-server
npm run build

# Run in development mode
npm run dev
```

## License

MIT
