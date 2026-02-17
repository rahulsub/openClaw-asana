# /asana-plan — Plan Sprints or Milestones

## When to Use
Use this skill when the user wants to plan work in Asana — creating tasks from a plan, setting up a sprint, breaking down a feature into subtasks, or organizing a milestone with dependencies.

## Instructions

1. **Understand the plan** — Ask the user what they want to plan. This could be:
   - A sprint with specific goals
   - A feature broken into tasks
   - A milestone with dependent workstreams
   - A project kickoff with initial task setup

2. **Choose the target** — Identify which workspace and project to create tasks in. Create a new project if needed with `asana_create_project`.

3. **Create sections** — Set up sections for organizing the work:
   - For sprints: "Backlog", "In Progress", "Review", "Done"
   - For features: "Design", "Implementation", "Testing", "Deployment"
   - Or whatever structure the user prefers
   - Use `asana_create_section`

4. **Create tasks** — For each item in the plan:
   - Create the task with `asana_create_task` including name, description, assignee, and due date
   - Create subtasks for complex items with `asana_create_subtask`
   - Add to the appropriate section with `asana_add_task_to_section`

5. **Set dependencies** — Use `asana_set_dependencies` to establish task ordering. For example, "Deploy" depends on "Testing" which depends on "Implementation".

6. **Apply tags** — If the user has labeling conventions (e.g., priority tags, type tags), apply them with `asana_modify_tag`.

7. **Present summary** — Show the user what was created:
   - Total tasks and subtasks created
   - Section breakdown
   - Dependency chain
   - Timeline (earliest start → latest due date)

## MCP Tools Used
- `asana_list_workspaces` — Find workspace
- `asana_create_project` — Create new project (if needed)
- `asana_create_section` — Set up project sections
- `asana_create_task` — Create tasks
- `asana_create_subtask` — Break down complex tasks
- `asana_add_task_to_section` — Organize tasks into sections
- `asana_set_dependencies` — Link task dependencies
- `asana_modify_tag` — Apply tags
- `asana_update_task` — Adjust task details
