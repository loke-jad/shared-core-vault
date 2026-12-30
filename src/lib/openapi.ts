export const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "Shared Core Vault API",
    version: "1.0.0",
    description:
      "Summary of the versioned REST API. The authoritative desktop-client contract is docs/desktop-client-api.md. Authenticate with a Grok Bot session (browser) or a scoped personal access token.",
  },
  servers: [{ url: "/api/v1" }],
  components: {
    securitySchemes: {
      bearer: { type: "http", scheme: "bearer" },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              request_id: { type: "string" },
            },
          },
        },
      },
    },
  },
  security: [{ bearer: [] }],
  paths: {
    "/me": { get: { summary: "Current reader", responses: { "200": { description: "Profile" } } } },
    "/vault": { get: { summary: "Merged vault index", responses: { "200": { description: "Index" } } } },
    "/notes/{id}": { get: { summary: "Read a core note", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Note" } } } },
    "/notes/{id}/flow": { get: { summary: "Flow Builder JSON", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Flow" } } } },
    "/manuals/consult": { get: { summary: "BM25 manual lookup", parameters: [{ name: "domain_key", in: "query", required: true, schema: { type: "string" } }, { name: "q", in: "query", required: true, schema: { type: "string" } }], responses: { "200": { description: "Cards" } } } },
    "/bundles": { get: { summary: "List downloadable flow bundles", responses: { "200": { description: "Bundles" } } } },
    "/bundles/{name}": { get: { summary: "Download a flow bundle", parameters: [{ name: "name", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Flow set" } } } },
    "/search": { get: { summary: "Search core and overlay", parameters: [{ name: "q", in: "query", schema: { type: "string" } }], responses: { "200": { description: "Hits" } } } },
    "/personal": {
      get: { summary: "List personal notes", responses: { "200": { description: "Notes" } } },
      post: { summary: "Create a personal note", responses: { "200": { description: "Created" } } },
    },
    "/personal/{id}": {
      get: { summary: "Read a personal note", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Note" } } },
      patch: { summary: "Update a personal note", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Updated" } } },
      delete: { summary: "Delete a personal note", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Deleted" } } },
    },
    "/annotations": {
      get: { summary: "List annotations", responses: { "200": { description: "Annotations" } } },
      post: { summary: "Create an annotation", responses: { "200": { description: "Created" } } },
    },
    "/annotations/{id}": {
      patch: { summary: "Update an annotation", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Updated" } } },
      delete: { summary: "Delete an annotation", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Deleted" } } },
    },
    "/export": { get: { summary: "Download an Obsidian-ready ZIP", responses: { "200": { description: "ZIP" } } } },
    "/prefs": {
      get: { summary: "Read preferences", responses: { "200": { description: "Prefs" } } },
      put: { summary: "Update preferences", responses: { "200": { description: "Prefs" } } },
    },
    "/tokens": {
      get: { summary: "List API tokens", responses: { "200": { description: "Tokens" } } },
      post: { summary: "Create a scoped token", responses: { "200": { description: "Token (shown once)" } } },
    },
    "/tokens/{id}": { delete: { summary: "Revoke a token", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Revoked" } } } },
    "/staging": {
      get: { summary: "List staging inbox", responses: { "200": { description: "Items" } } },
      post: { summary: "Create a staging item", responses: { "200": { description: "Created" } } },
    },
    "/webhooks": {
      get: { summary: "List webhooks", responses: { "200": { description: "Webhooks" } } },
      post: { summary: "Register a webhook", responses: { "200": { description: "Created" } } },
    },
    "/admin/settings": {
      get: { summary: "Server settings", responses: { "200": { description: "Settings" } } },
      put: { summary: "Update server settings", responses: { "200": { description: "Settings" } } },
    },
    "/admin/users": { get: { summary: "List users", responses: { "200": { description: "Users" } } } },
    "/admin/releases": { get: { summary: "List core releases", responses: { "200": { description: "Releases" } } } },
    "/admin/audit": { get: { summary: "Audit log", responses: { "200": { description: "Events" } } } },
    "/admin/health": { get: { summary: "Health", responses: { "200": { description: "Status" } } } },
    "/admin/housekeeping": { post: { summary: "Run housekeeping", responses: { "200": { description: "Report" } } } },
    "/runs": {
      get: { summary: "List your flow runs", responses: { "200": { description: "Runs" } } },
      post: { summary: "Start a flow run. Optional max_steps, max_tokens, and max_ms set this run's budget. Using up the budget pauses the run for review.", responses: { "200": { description: "Run" } } },
    },
    "/runs/{id}": { get: { summary: "Inspect a flow run", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Run" } } } },
    "/runs/{id}/pause": { post: { summary: "Pause a flow run", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Run" } } } },
    "/runs/{id}/resume": { post: { summary: "Resume a flow run. Optional max_steps, max_tokens, and max_ms raise this run's budget before it continues.", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Run" } } } },
    "/runs/{id}/cancel": { post: { summary: "Cancel a flow run", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Run" } } } },
    "/runs/{id}/approve": { post: { summary: "Approve or deny a risky runner tool", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Run" } } } },
    "/runs/{id}/answer": { post: { summary: "Answer a human checkpoint", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Run" } } } },
    "/lessons": {
      get: { summary: "List your flow lessons", responses: { "200": { description: "Lessons" } } },
      post: { summary: "Save a lesson for one flow", responses: { "200": { description: "Lesson" } } },
    },
    "/admin/runner": {
      get: { summary: "Runner settings and usage", responses: { "200": { description: "Runner" } } },
      put: { summary: "Update runner settings", responses: { "200": { description: "Runner" } } },
    },
    "/admin/review": { get: { summary: "Content review queue", responses: { "200": { description: "Queue" } } } },
    "/releases": { get: { summary: "List core releases", responses: { "200": { description: "Releases" } } } },
    "/releases/{version}/manifest": {
      get: {
        summary: "Release manifest with note ids, paths, hashes, and version",
        parameters: [{ name: "version", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Manifest" }, "304": { description: "Not modified" } },
      },
    },
    "/releases/{version}/archive": {
      get: {
        summary: "Download a release zip of core notes, attachments, and flow files",
        parameters: [{ name: "version", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "ZIP" }, "304": { description: "Not modified" } },
      },
    },
    "/releases/{version}/zip": {
      get: {
        summary: "Alias of /releases/{version}/archive",
        parameters: [{ name: "version", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "ZIP" }, "304": { description: "Not modified" } },
      },
    },
    "/sync/overlay": {
      get: { summary: "Read the caller's overlay and version vector", responses: { "200": { description: "Overlay" } } },
      post: { summary: "Push overlay changes. Conflicts are reported and not overwritten.", responses: { "200": { description: "Sync result" } } },
    },
    "/runs/{id}/events": { get: { summary: "Server-sent run progress", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "SSE" } } } },
    "/runs/{id}/transcript": { get: { summary: "Run transcript", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Transcript" } } } },
    "/runs/{id}/report": { get: { summary: "Run report", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Report" } } } },
    "/runs/{id}/tick": { post: { summary: "Continue a running flow", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Run" } } } },
    "/staging/{id}/review": { post: { summary: "Promote, revise, or reject a staging item", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Review" } } } },
    "/health": { get: { summary: "Public health", responses: { "200": { description: "Status" } } } },
  },
} as const;
