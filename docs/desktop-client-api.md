# Desktop client API

This markdown file is the authoritative desktop-client contract. `/api/openapi.json` is a summary only.

The web app signs in only with Grok Bot. Desktop clients send `Authorization: Bearer <token>` to `/api/v1` and `/api/mcp`.

On a deployed app, Grok Bot sign-in or a Bearer token is required. On a local server, when `CURSOR_APP_ID` is empty, unauthenticated `/api/v1` calls are accepted as the simulated Dev Viewer. That local shortcut is not available on the published app.

## Auth

- Create, list, and revoke tokens in user settings, or `GET/POST /api/v1/tokens` and `DELETE /api/v1/tokens/{id}` from a signed-in session.
- Tokens are stored as SHA-256 hashes. The raw token is shown once.
- Optional `expires_at` is an ISO timestamp. Expired tokens return `401 token_expired`.
- Revoked or unknown tokens return `401 invalid_token`.
- Token requests on `/api/v1` are rate-limited to 60 per minute per token. Session requests are limited to 120 per minute. `/api/mcp` is limited to 60 per minute. A `429` response includes `Retry-After` in seconds and `error.details.retry_after`.
- Every accepted token request is written to the audit log as `token.use`.
- A token cannot mint another token:
  - without legacy `write` (or `admin`): `403 insufficient_scope`
  - with `write`: `403 forbidden` and message `Create tokens from a signed-in session`

### Scopes

| Scope | Allows |
| --- | --- |
| `read:core` | Vault index, core notes, flow JSON, releases, manifests, archives |
| `read:overlay` | Personal notes and annotations, overlay sync pull |
| `write:overlay` | Create, update, and delete personal notes and annotations; overlay sync push |
| `run:flows` | Start, stream, answer, approve, and read runs |
| `write-staging` | Agent proposals into the Inbox |
| `read` / `write` | Legacy aliases. `read` implies core and overlay read. `write` implies overlay write and `run:flows`. |
| `admin` | Admin routes |

`GET /api/v1/me` uses the legacy `read` check. Any token with at least one stored scope passes that check. The response returns the stored scopes, not the expanded aliases:

```json
{ "id": "…", "name": "…", "email": "…", "role": "user", "status": "active", "scopes": ["run:flows"], "kind": "token" }
```

Missing scope on other routes: `403 insufficient_scope`.

## Errors

```json
{ "error": { "code": "insufficient_scope", "message": "…", "details": null, "request_id": "…" } }
```

`details` is present and is `null` when there is no extra payload. Rate-limit errors set `details.retry_after`.

| HTTP | code | Meaning |
| --- | --- | --- |
| 400 | `invalid_request` / `invalid_json` | Bad payload. An unknown `start_node` is `invalid_request`. |
| 401 | `unauthorized` / `invalid_token` / `token_expired` | No session or bad token |
| 403 | `insufficient_scope` / `forbidden` | Authenticated but not allowed |
| 404 | `not_found` | Missing note, run, release, or flow. An unknown `note_id` on `POST /runs` is `not_found`. |
| 409 | `paused` / `not_waiting` / `finished` | Run state conflict |
| 429 | `rate_limited` / `quota_exceeded` | Slow down or quota hit. `Retry-After` is set. |

## Releases and bulk download

`GET /api/v1/releases` lists every release directory on disk, including versions that are not imported yet:

```json
{ "items": [{ "version": "v1", "imported": true, "imported_at": "…" }, { "version": "v3", "imported": true, "imported_at": "…" }] }
```

`scripts/client_demo.py` uses the last item in that list.

`GET /api/v1/releases/{version}/manifest`:

```json
{
  "version": "v3",
  "etag": "\"<sha256>\"",
  "notes": [{ "id": "app-release", "title": "…", "path": "Core/…", "flow": "_Attachments/flows/….flow.json", "hash": "…", "flow_hash": "…", "version": "v3" }],
  "files": [{ "path": "Home.md", "hash": "…" }]
}
```

Manifest `ETag` is the quoted SHA-256 of `JSON.stringify(manifest.files)`.

`GET /api/v1/releases/{version}/archive` and `GET /api/v1/releases/{version}/zip` return the same zip of every core note, attachment, and flow file, plus `manifest.json`. Archive `ETag` is the quoted SHA-256 of the zip bytes.

`If-None-Match` must equal the quoted `ETag` exactly, including the quotes. An unquoted value does not match and the server returns `200`.

## Overlay sync

`GET /api/v1/sync/overlay` returns the caller's live rows and a version vector.

Note rows include `id`, `user_id`, `title`, `body`, `folder`, `tags`, `status`, `source`, `version`, `created_at`, `updated_at`.

Annotation rows include `id`, `user_id`, `target`, `body`, `base_hash`, `base_version`, `status`, `source`, `version`, `created_at`, `updated_at`, `review`.

```json
{
  "notes": [{
    "id": "…",
    "user_id": "…",
    "title": "…",
    "body": "…",
    "folder": "Personal",
    "tags": [],
    "status": "published",
    "source": "human",
    "version": 2,
    "created_at": "…",
    "updated_at": "…"
  }],
  "annotations": [{
    "id": "…",
    "user_id": "…",
    "target": "app-release",
    "body": "…",
    "base_hash": "…",
    "base_version": "v3",
    "status": "published",
    "source": "human",
    "version": 1,
    "created_at": "…",
    "updated_at": "…",
    "review": "unchanged"
  }],
  "vector": { "notes": { "…": 2 }, "annotations": { "…": 1 } }
}
```

Two different fields are both named like versions:

- On an annotation **row**, `base_version` is the core release string, such as `"v3"`. `base_hash` is the core note hash at annotation time.
- On a sync **push**, `base_version` is the overlay item's integer `version`.

`POST /api/v1/sync/overlay`:

```json
{
  "notes": [{ "id": "optional", "title": "…", "body": "…", "folder": "Personal", "tags": [], "base_version": 2 }],
  "annotations": [{ "id": "optional", "target": "app-release", "body": "…", "base_version": 1 }]
}
```

Algorithm:

1. Pull the snapshot and keep `vector`.
2. For each local change to an existing item, send integer `base_version` equal to the last pulled `version`.
3. If `base_version` is omitted, the server treats it as `0`, which conflicts with any existing item.
4. If the server `version` still matches, the server writes and increments `version`.
5. If the server `version` is different, the item is returned in `conflicts` and is **not** overwritten. Conflict `kind` is `note` or `annotation`.
6. A note with an unknown `id` is created at version 1. An annotation with an unknown `id` is a conflict with `reason: "missing_on_server"` and is not created.
7. Items that omit `id` are created at version 1. Annotations created this way store empty `base_hash` and empty `base_version`.
8. The response includes the fresh snapshot, `applied: { notes: [ids], annotations: [ids] }`, and `conflicts`.

Deletes are not part of sync. A person deletes from the signed-in app. Agents still write only to `/api/v1/staging` or MCP staging tools. MCP offers no delete tools. A human reviews Inbox items.

## Runner

- `POST /api/v1/runs` `{ note_id, flow_name?, start_node?, goal, context?, choices?, max_steps?, max_tokens?, max_ms? }`
  - omitted `start_node` starts at the flow's start node
  - unknown `start_node` → `400 invalid_request`
  - unknown `note_id` → `404 not_found`
- `GET /api/v1/runs/{id}`
- `GET /api/v1/runs/{id}/events` Server-Sent Events. Each `event: progress` payload is `{ id, status, steps, current, pending }`. The transcript is not included. The stream closes when status is `completed`, `failed`, `cancelled`, `waiting_human`, `waiting_approval`, or `paused`.
- `POST /api/v1/runs/{id}/answer` `{ answer, done }`
- `POST /api/v1/runs/{id}/approve` `{ approve }`
- `GET /api/v1/runs/{id}/transcript` → `{ id, status, transcript }`
- `GET /api/v1/runs/{id}/report` → `{ id, status, report, report_note_id }`

The same operations are on MCP as `start_flow_run`, `get_flow_run`, `answer_flow_run`, `approve_flow_run`, `resume_flow_run`, and `cancel_flow_run`.

## Local models

The server runner key is sent only to `https://api.openai.com/v1` by default. An admin manages the server allow-list of extra OpenAI-compatible base URLs. Matching is exact scheme + host + port. A local URL can be marked keyless. Redirects that leave the allow-list are rejected. Key use is audited as `runner.key_use` without writing the key.

A desktop client keeps its own separate allow-list for any model calls it makes itself. The server list does not configure the desktop client.

## MCP

`POST /api/mcp` JSON-RPC 2.0. Same Bearer token. Agent creates go to staging.
