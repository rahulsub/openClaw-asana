# /asana-standup — Generate Standup Summary

## When to Use
Use this skill when the user wants a standup report summarizing what was done, what's in progress, and what's blocked. Perfect for daily standups, weekly status updates, or manager check-ins.

## Instructions

1. **Determine the time range** — Default to the last 24 hours. The user may request a different range (e.g., "since Friday" for Monday standups).

2. **Fetch completed tasks** — Use `asana_list_tasks` with `completed_since` set to the start of the reporting period. Filter to tasks assigned to the current user.

3. **Fetch in-progress tasks** — Use `asana_list_tasks` with `completed_since: "now"` (incomplete only) and `assignee_gid: "me"`.

4. **Check for blockers** — For in-progress tasks, use `asana_get_task` to check for:
   - Incomplete dependencies (blocking tasks)
   - Recent comments asking for input (via `asana_list_stories`)

5. **Format the standup report**:

```
## Standup — [Date]

### Done (since [start])
- [Task name] ([project name])
- ...

### In Progress
- [Task name] — due [date] ([project name])
- ...

### Blocked
- [Task name] — waiting on [dependency/person] ([project name])
- ...

### Summary
[1-2 sentence summary of focus areas and any help needed]
```

6. **Optionally post** — If the user requests, post the summary as a comment on a project or task using `asana_add_comment`.

## MCP Tools Used
- `asana_list_workspaces` — Find workspace
- `asana_list_tasks` — Fetch completed and in-progress tasks
- `asana_get_task` — Get dependency and detail info
- `asana_list_stories` — Check for blocking comments
- `asana_add_comment` — Post standup summary (optional)
