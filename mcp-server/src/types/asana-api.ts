import { z } from "zod";

// ── Core primitives ──────────────────────────────────────────────────

export const AsanaGid = z.string().min(1).describe("Asana global ID");

export const AsanaResource = z.object({
  gid: AsanaGid,
  resource_type: z.string(),
  name: z.string().optional(),
});
export type AsanaResource = z.infer<typeof AsanaResource>;

// ── User ─────────────────────────────────────────────────────────────

export const AsanaUser = z.object({
  gid: AsanaGid,
  resource_type: z.literal("user"),
  name: z.string(),
  email: z.string().email().optional(),
  photo: z
    .object({
      image_21x21: z.string().optional(),
      image_27x27: z.string().optional(),
      image_36x36: z.string().optional(),
      image_60x60: z.string().optional(),
      image_128x128: z.string().optional(),
    })
    .optional()
    .nullable(),
  workspaces: z.array(AsanaResource).optional(),
});
export type AsanaUser = z.infer<typeof AsanaUser>;

// ── Workspace ────────────────────────────────────────────────────────

export const AsanaWorkspace = z.object({
  gid: AsanaGid,
  resource_type: z.literal("workspace"),
  name: z.string(),
  is_organization: z.boolean().optional(),
  email_domains: z.array(z.string()).optional(),
});
export type AsanaWorkspace = z.infer<typeof AsanaWorkspace>;

// ── Project ──────────────────────────────────────────────────────────

export const AsanaProject = z.object({
  gid: AsanaGid,
  resource_type: z.literal("project"),
  name: z.string(),
  notes: z.string().optional(),
  archived: z.boolean().optional(),
  color: z.string().optional().nullable(),
  created_at: z.string().optional(),
  modified_at: z.string().optional(),
  due_date: z.string().optional().nullable(),
  due_on: z.string().optional().nullable(),
  start_on: z.string().optional().nullable(),
  current_status: z.unknown().optional().nullable(),
  workspace: AsanaResource.optional(),
  team: AsanaResource.optional().nullable(),
  layout: z.enum(["list", "board", "timeline", "calendar"]).optional(),
  default_view: z.string().optional(),
  members: z.array(AsanaResource).optional(),
  owner: AsanaResource.optional().nullable(),
  public: z.boolean().optional(),
});
export type AsanaProject = z.infer<typeof AsanaProject>;

// ── Section ──────────────────────────────────────────────────────────

export const AsanaSection = z.object({
  gid: AsanaGid,
  resource_type: z.literal("section"),
  name: z.string(),
  created_at: z.string().optional(),
  project: AsanaResource.optional(),
});
export type AsanaSection = z.infer<typeof AsanaSection>;

// ── Task ─────────────────────────────────────────────────────────────

export const AsanaTask = z.object({
  gid: AsanaGid,
  resource_type: z.literal("task"),
  name: z.string(),
  notes: z.string().optional(),
  completed: z.boolean().optional(),
  completed_at: z.string().optional().nullable(),
  created_at: z.string().optional(),
  modified_at: z.string().optional(),
  due_on: z.string().optional().nullable(),
  due_at: z.string().optional().nullable(),
  start_on: z.string().optional().nullable(),
  start_at: z.string().optional().nullable(),
  assignee: AsanaResource.optional().nullable(),
  assignee_status: z.string().optional(),
  parent: AsanaResource.optional().nullable(),
  projects: z.array(AsanaResource).optional(),
  memberships: z
    .array(
      z.object({
        project: AsanaResource,
        section: AsanaResource.optional(),
      })
    )
    .optional(),
  tags: z.array(AsanaResource).optional(),
  dependencies: z.array(AsanaResource).optional(),
  dependents: z.array(AsanaResource).optional(),
  workspace: AsanaResource.optional(),
  num_subtasks: z.number().optional(),
  permalink_url: z.string().optional(),
  custom_fields: z.array(z.unknown()).optional(),
});
export type AsanaTask = z.infer<typeof AsanaTask>;

// ── Story (comment / activity) ───────────────────────────────────────

export const AsanaStory = z.object({
  gid: AsanaGid,
  resource_type: z.literal("story"),
  text: z.string().optional(),
  html_text: z.string().optional(),
  type: z.enum(["comment", "system"]).optional(),
  created_at: z.string().optional(),
  created_by: AsanaResource.optional().nullable(),
  resource_subtype: z.string().optional(),
  target: AsanaResource.optional(),
});
export type AsanaStory = z.infer<typeof AsanaStory>;

// ── Tag ──────────────────────────────────────────────────────────────

export const AsanaTag = z.object({
  gid: AsanaGid,
  resource_type: z.literal("tag"),
  name: z.string(),
  color: z.string().optional().nullable(),
  notes: z.string().optional(),
  workspace: AsanaResource.optional(),
});
export type AsanaTag = z.infer<typeof AsanaTag>;

// ── Pagination ───────────────────────────────────────────────────────

export const AsanaPageInfo = z.object({
  next_page: z
    .object({
      offset: z.string(),
      path: z.string(),
      uri: z.string(),
    })
    .optional()
    .nullable(),
});

export const asanaPagedResponse = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    data: z.array(itemSchema),
    next_page: z
      .object({
        offset: z.string(),
        path: z.string(),
        uri: z.string(),
      })
      .optional()
      .nullable(),
  });

export const asanaSingleResponse = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    data: itemSchema,
  });

// ── Token types ──────────────────────────────────────────────────────

export const AsanaTokens = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_at: z.number(),
  client_id: z.string(),
  token_type: z.string().optional(),
});
export type AsanaTokens = z.infer<typeof AsanaTokens>;
