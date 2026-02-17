# /asana-triage — Review and Triage Incoming Tasks

## When to Use
Use this skill when the user wants to review, prioritize, and organize incoming Asana tasks. This is ideal for daily task review, inbox zero workflows, or when a project has accumulated unorganized tasks.

## Instructions

1. **Identify the scope** — Ask which workspace and project to triage (or use the user's default). If the user says "my tasks", use `assignee_gid: "me"`.

2. **Fetch tasks** — Use `asana_list_tasks` to get incomplete tasks in the target project or assigned to the user. Use `completed_since: "now"` to filter to only incomplete tasks.

3. **Categorize tasks** — Review each task and categorize by:
   - **Urgent + Important**: Needs immediate action
   - **Important, not urgent**: Schedule for this week
   - **Quick wins**: Can be done in < 15 minutes
   - **Delegate/Reassign**: Better suited for someone else
   - **Needs clarification**: Missing info, vague scope

4. **Present the triage summary** — Show the user a clear breakdown by category with task names, current assignees, and due dates.

5. **Take action** (with user approval) — For each category:
   - Set/update due dates with `asana_update_task`
   - Assign or reassign tasks with `asana_update_task`
   - Move tasks to appropriate sections with `asana_add_task_to_section`
   - Add clarifying comments with `asana_add_comment`
   - Mark quick wins as complete after doing them with `asana_complete_task`

## MCP Tools Used
- `asana_list_workspaces` — Find workspace
- `asana_list_projects` — Find project
- `asana_list_sections` — Get available sections
- `asana_list_tasks` — Fetch tasks to triage
- `asana_get_task` — Get task details
- `asana_update_task` — Set due dates, assignees
- `asana_add_task_to_section` — Organize into sections
- `asana_add_comment` — Add notes or questions
- `asana_complete_task` — Mark tasks done
