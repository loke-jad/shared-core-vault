# Shared Core Vault

A modern web app around one shared, versioned, read-only **core** knowledge vault and a private, writable **per-user overlay**. Readers and their agents see one merged vault. Content stays plain Markdown, YAML frontmatter, and wikilinks so anyone can export an Obsidian-ready ZIP.

The v1 core is the twelve how-to playbooks from the original prototype, with personal infrastructure references removed from the Obsidian guide. Release v2 keeps those playbooks and adds the heutagogy v2 loop, its domain manuals, and the PTE optimization flows. Release v3 adds the December 29 design, language, code, and song flows, the abstraction engine, and the `new-flows-dec29-all` bundle. Flow bundles stay downloadable. Every core note is still marked `staged` until an operator promotes it. Flow Builder is served at `/flow-builder`.

## Run locally

```sh
npm install
npm test
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Locally the app uses PGlite (`.pglite/`) and a simulated signed-in viewer named Dev Viewer. That viewer is invented for development; a published app uses Grok Bot sign-in.

```sh
npm run build
npm start
```

## What you get

- Browse the merged vault with rendered Markdown, wikilinks, backlinks, tags, and Flow Builder diagrams
- Search core + your notes (keyword or hybrid ranking)
- Create, edit, and delete personal notes; annotate core notes; flagged annotations after a core change
- Export your vault as an Obsidian ZIP
- Per-user settings: theme, default view, digest, hidden collections, tokens, agent permissions, webhooks, export, overlay deletion
- Admin control panel: server settings, release list/diff/publish/rollback, annotation impact, users, audit log, health, content review, housekeeping
- Versioned REST API at `/api/v1` with OpenAPI at `/api/openapi.json` and a docs page at `/docs`
- MCP endpoint at `/api/mcp`
- Flow runner at `/runs`: start a `flow/2` or a named flow inside a `flow-set/1`, watch the current node, approve risky tools, and answer human checkpoints. The default model is an offline mock. OpenAI calls use `https://api.openai.com/v1`; the key stays in `RUNNER_API_KEY` and is sent only to that address. Each run can set its own step, token, and time budget. The default is generous enough for the heutagogy closed loop. Using up a budget pauses the run for review.

## Auth

Human login uses Grok Bot sign-in on a private or team published app. The first signed-in reader, or a team admin, becomes the vault admin. API and MCP clients use app-issued scoped tokens (`read`, `write`, `write-staging`, `admin`). Overlay rows are always filtered by the authenticated user.

## API sketch

```
GET  /api/v1/vault
GET  /api/v1/notes/:id
GET  /api/v1/search?q=supabase
POST /api/v1/personal          {"title":"…","body":"…"}
POST /api/v1/annotations       {"target":"app-release","body":"…"}
GET  /api/v1/export
POST /api/mcp                  JSON-RPC
POST /api/v1/runs              {"note_id":"how-to-gcp","goal":"…","max_steps":800}
GET  /api/v1/runs/:id
POST /api/v1/runs/:id/approve  {"approve":true}
POST /api/v1/runs/:id/answer   {"answer":"done","done":true}
```

Errors look like `{ "error": { "code", "message", "request_id" } }`. Lists accept `limit` and `offset`.

## MCP

```sh
curl -s http://127.0.0.1:3000/api/mcp \
  -H "Authorization: Bearer $TOKEN" \
  -H "content-type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Agent writes go to staging. A human promotes them from Inbox.

## Cut a new core release

1. Copy the current release folder to the next version, for example `releases/v3/`.
2. Add or edit notes and Flow Builder JSON. Keep playbook `id`s stable so annotations survive.
3. Rebuild hashes: `npm run rebuild-manifest -- v3`.
4. In the control panel, import/diff the new version, inspect annotation impact, then publish. Rollback is publishing the previous version again.

`scripts/build-release-v2.mjs` rebuilds v2 from v1 plus `flows/`. Companion markdown, BM25 manual cards, and audit files live under `flows/`. Design notes live in `docs/` and are not core entries. Core pages copied from those companions are scrubbed of personal names. `GET /api/v1/manuals/consult?domain_key=python&q=traceback` and the MCP tool `consult_manual` retrieve manual cards. Validate flows with `python3 tools/flow-builder/validate_flows.py releases/v2/_Attachments/flows/*.flow.json releases/v2/_Attachments/bundles/*.flow.json`.

`scripts/rebuild-manifest.mjs` rewrites SHA-256 hashes. Existing releases on disk should be treated as immutable; copy to a new version folder instead of editing v1 in place after readers have annotations.

## Architecture

- Next.js App Router UI and route handlers
- Postgres when `DATABASE_URL` is set (published), PGlite locally
- Core files live in `releases/` and are copied into the database on first boot, then served from the current published version
- Overlay tables are keyed by user id
- Identity comes from `cursor/identity.ts` (do not edit)

## Tests

`npm test` covers credential checks, core seeding and the personal-reference scrub, tenant isolation (notes, annotations, tokens, search, export), annotation survival across a release update, MCP staging governance, and the flow runner (decisions, parallel joins, bounded loops, pause and resume, approval gating, and lesson scoping).
