# Desktop client API

This is the contract for a desktop client such as Hearth. The web app still signs in only with Grok Bot. Desktop clients use a personal access token as `Authorization: Bearer <token>` on `/api/v1` and `/api/mcp`.

## Auth

- Create, list, and revoke tokens in user settings, or `POST/GET /api/v1/tokens` and `DELETE /api/v1/tokens/{id}` from a signed-in session.
- Tokens are stored as SHA-256 hashes. The raw token is shown once.
- Optional `expires_at` is an ISO timestamp. Expired tokens return `401 token_expired`.
- Revoked tokens return `401 invalid_token`.
- Token requests are rate-limited to 60 per minute per token and written to the audit log as `token.use`.
- A token cannot mint another token.

### Scopes

| Scope | Allows |
| --- | --- |
| `read:core` | Vault index, core notes, flow JSON, releases, manifests, archives |
| `read:overlay` | Personal notes and annotations |
| `write:overlay` | Create and update personal notes and annotations, overlay sync push |
| `run:flows` | Start, stream, answer, approve, and read runs |
| `write-staging` | Agent proposals into the Inbox |
| `read` / `write` | Legacy aliases. `read` implies core and overlay read. `write` implies overlay write and `run:flows`. |
| `admin` | Admin routes |

Missing scope: `403 insufficient_scope`.

## Errors

```json
{ "error": { "code": "insufficient_scope", "message": "…", "request_id": "…" } }
```

| HTTP | code | Meaning |
| --- | --- | --- |
| 400 | `invalid_request` / `invalid_json` | Bad payload |
| 401 | `unauthorized` / `invalid_token` / `token_expired` | No session or bad token |
| 403 | `insufficient_scope` / `forbidden` | Authenticated but not allowed |
| 404 | `not_found` | Missing note, run, or release |
| 409 | `paused` / `not_waiting` / `finished` | Run state conflict |
| 429 | `rate_limited` / `quota_exceeded` | Slow down or quota hit |

## Releases and bulk download

- `GET /api/v1/releases` → `{ items: [{ version, imported, imported_at }] }`
- `GET /api/v1/releases/{version}/manifest` → `{ version, etag, notes: [{ id, title, path, flow, hash, flow_hash, version }], files: [{ path, hash }] }`
- `GET /api/v1/releases/{version}/archive` → zip of every core note, attachment, and flow file, plus `manifest.json`

Both manifest and archive send `ETag`. Repeat with `If-None-Match` to get `304` when unchanged.

## Overlay sync

`GET /api/v1/sync/overlay` returns the caller's notes, annotations, and a version vector:

```json
{
  "notes": [{ "id": "…", "title": "…", "body": "…", "version": 2, "updated_at": "…" }],
  "annotations": [{ "id": "…", "target": "app-release", "body": "…", "version": 1 }],
  "vector": { "notes": { "…": 2 }, "annotations": { "…": 1 } }
}
```

`POST /api/v1/sync/overlay` body:

```json
{
  "notes": [{ "id": "optional", "title": "…", "body": "…", "base_version": 2 }],
  "annotations": [{ "id": "optional", "target": "app-release", "body": "…", "base_version": 1 }]
}
```

Algorithm:

1. Pull the snapshot and keep the version vector.
2. For each local change, send `base_version` equal to the last pulled version.
3. If the server version still matches, the server writes and increments `version`.
4. If the server version is different, the item is returned in `conflicts` and is **not** overwritten.
5. New items omit `id` or send an unknown `id`; the server creates them at version 1.
6. The response includes the fresh snapshot, `applied`, and `conflicts`.

Deletes are not part of sync. A person deletes from the signed-in app. Agents still write only to `/api/v1/staging` or MCP staging tools. MCP offers no delete tools. A human reviews Inbox items.

## Runner

- `POST /api/v1/runs` `{ note_id, flow_name?, start_node?, goal, context?, choices?, max_steps?, max_tokens?, max_ms? }`
- `GET /api/v1/runs/{id}`
- `GET /api/v1/runs/{id}/events` Server-Sent Events, `event: progress`
- `POST /api/v1/runs/{id}/answer` `{ answer, done }`
- `POST /api/v1/runs/{id}/approve` `{ approve }`
- `GET /api/v1/runs/{id}/transcript`
- `GET /api/v1/runs/{id}/report`

The same operations are on MCP as `start_flow_run`, `get_flow_run`, `answer_flow_run`, `approve_flow_run`, `resume_flow_run`, and `cancel_flow_run`.

## Local models

The runner key is sent only to `https://api.openai.com/v1` by default. An admin can add extra OpenAI-compatible base URLs. Matching is exact scheme + host + port. A local URL can be marked keyless. Redirects that leave the allow-list are rejected. Key use is audited as `runner.key_use` without writing the key.

## MCP

`POST /api/mcp` JSON-RPC 2.0. Same Bearer token. Agent creates go to staging.
