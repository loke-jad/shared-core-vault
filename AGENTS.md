# AGENTS.md — Shared Core Vault contract

Read this before any write. The vault is plain Markdown + YAML frontmatter + wikilinks so a reader can export it and open it in Obsidian.

## Layers

- **Core** (`Core/`, `Home.md`, `_Attachments/flows/`, `_Attachments/bundles/`): shared, versioned, read-only. Operators publish immutable releases. Playbooks start as `status: staged`. Flow Builder JSON uses `flow/2` or `flow-set/1`.
- **Overlay** (`Personal/`): private notes and annotations for one reader. Annotations key on the stable playbook `id` and store the note hash, so they survive core upgrades and are flagged when the note changes or disappears.
- **Staging** (`00_Inbox` equivalent, API `/staging`, MCP staging tools): the only write zone for agents.

## Frontmatter schema

Every core note carries:

```yaml
id: app-release
title: "…"
type: note
status: staged   # staged | published
created: 2026-12-28
updated: 2026-12-28
source: app-release.flow.json
tags: [playbook, operational]
confidence: medium
reviewed_by: ""
```

Personal notes use `id`, `title`, `type: note`, `status`, `tags`. Annotations use `type: annotation`, `target`, `base_hash`, `base_version`, `review`.

## Write zones

- Humans may create, edit, and delete their own personal notes and annotations.
- Agents **must not** write core files, delete notes, or publish releases.
- Agent creates and annotation proposals go to staging. A human or reviewer promotes, returns for revision, or rejects.
- Core change proposals are staging items of kind `core_proposal`. They never mutate the published release.
- Tokens are scoped: `read`, `write`, `write-staging`, `admin`. Default agent tokens should be `read` or `read,write-staging`. Destructive tools are not offered over MCP.

## Retrieval

- Search first (`search_notes` / `GET /api/v1/search`).
- Manual lookup for the heutagogy loop is `consult_manual` / `GET /api/v1/manuals/consult`. It searches only the requested domain cards and returns at most two.
- To execute a flow, start a run with `POST /api/v1/runs` or MCP `start_flow_run`. Optional `max_steps`, `max_tokens`, and `max_ms` set that run's budget. Inspect with `get_flow_run`. Approve risky tools with `approve_flow_run`. Answer a human checkpoint with `answer_flow_run`. If a budget is used up, the run pauses for review; resume it, and raise the budget first if the loop still has useful work. Lessons stay scoped to the same user and the same flow key.
- Open `_Index` / Home before browsing folders.
- Read at most the top few hits in full.
- Wikilinks use `[[Core/group/slug|Title]]` or `[[id]]`.

## Housekeeping

Agents and operators may run reports without mutating the vault:

- frontmatter schema validation
- broken wikilink and orphan detection
- duplicate / near-duplicate detection
- stale-note detection
- tag normalization suggestions
- MOC regeneration (proposal only)

Reports appear in the admin Housekeeping panel.

## MCP

Endpoint: `POST /api/mcp`  
Auth: `Authorization: Bearer <token>`  
Protocol: JSON-RPC 2.0 (`initialize`, `tools/list`, `tools/call`).

## Audit

Every write is logged. Revert a reversible overlay action with `POST /api/v1/audit/{id}/revert`.
