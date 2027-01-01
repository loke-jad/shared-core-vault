---
id: "obsidian-agentic-second-brain"
title: "Obsidian Agentic Second Brain (Setup to Daily Agent Loop)"
type: "note"
status: "staged"
created: "2026-12-28"
updated: "2026-12-28"
source: "obsidian-agentic-second-brain.flow.json"
tags: ["playbook", "knowledge"]
confidence: "medium"
reviewed_by: ""
---

# Obsidian Agentic Second Brain: Research Report and Implementation Blueprint

*Researched December 27, 2026 (PT) as a general implementation blueprint. Every link below was checked with `curl -L` on that date and returned HTTP 200. Repository activity dates are the latest commit on each default branch, read from GitHub's commit feed.*

## Summary

Obsidian in late 2026 is a much better base for an agent-operated second brain than the 2022–2023 advice suggests:

- **Bases is native.** It is a core plugin (August 2025, Obsidian 1.9) with table, list, cards, kanban (1.14) and map views, formulas, grouping and a plugin API for new view types (1.10). For new dashboards it replaces most Dataview use.
- **There is an official Obsidian CLI** (requires the 1.12 installer, 1.12.7+). It drives the running desktop app and can search, read, create from templates, append to daily notes, set properties, diff history and run `base:query`.
- **Obsidian Headless (open beta)** is a standalone command-line client for Obsidian Sync. It needs Node.js 22+ and a Sync subscription, and it is built for servers, CI and agents.
- **Obsidian published official agent skills** in November 2026 (`obsidianmd/obsidian-skills`): obsidian-markdown, obsidian-bases, json-canvas, obsidian-cli, obsidian-headless, defuddle and knap. An official **MCP** connection is listed as *Active* on the roadmap but is not released yet.
- **The MCP landscape changed.** *MCP Tools for Obsidian* (`jacksteamdev/obsidian-mcp-tools`) is **archived**. **Local REST API** now ships a **built-in MCP server**. Headless, file-level servers such as **MCPVault** and local hybrid search such as **qmd** cover servers that never run the GUI.
- **Mobile capture improved.** 1.16 (December 2026) added a native phone interface, and Quick Capture and Voice Capture are on iOS and Android.

**Recommended stack for a mixed set of devices (desktops, phones, and servers):** a Git-backed canonical vault with a private remote on a server you control; **Self-hosted LiveSync** (CouchDB on that server, end-to-end encrypted) for desktop and phone, with the **LiveSync CLI** on servers; **MCPVault + qmd** as the headless agent interface; an `AGENTS.md` contract plus the official Obsidian skills; and an agent-staging → review → promote loop. Local REST API's MCP server is an optional bridge on an always-on desktop.

---

## 1. Obsidian core in 2025–2026

| Capability | Current state (Dec 2026) | Why it matters for agents | Source |
|---|---|---|---|
| Markdown, wikilinks, embeds, callouts | Obsidian Flavored Markdown; plain files on disk | Agents can read and write with ordinary file tools; no database export needed | [OFM](https://obsidian.md/help/obsidian-flavored-markdown), [links](https://obsidian.md/help/links), [callouts](https://obsidian.md/help/callouts) |
| Properties (YAML frontmatter) | Typed properties editor since 1.4 (2023); 1.16 adds a date/time picker, date format settings and tag renaming across the vault | The schema layer agents and Bases both read | [Properties](https://obsidian.md/help/properties) |
| Canvas | Core plugin; open JSON Canvas format | Agents can generate maps; official json-canvas skill exists | [Canvas](https://obsidian.md/help/plugins/canvas), [JSON Canvas](https://jsoncanvas.org/) |
| **Bases** | Core plugin since 1.9 (Aug 2025). Views: table, list, cards, kanban, map. Formulas, filters, group by. Saved as `.base` or embedded in notes | Declarative, human-readable queries that agents can write and the CLI can run (`base:query format=json`) | [Bases](https://obsidian.md/help/bases), [syntax](https://obsidian.md/help/bases/syntax), [views](https://obsidian.md/help/bases/views), [formulas](https://obsidian.md/help/bases/formulas) |
| Default template for new notes | 1.16 (Dec 2026) | Every new note, human or agent-created through the UI, starts with the schema | [Changelog](https://obsidian.md/changelog) |
| **Web Clipper** | Official, open-source browser extension (2024). Templates, variables, filters, logic, and an Interpreter that extracts page data from natural-language prompts | Structured capture straight into `00_Inbox/clips` with schema fields filled | [Clipper](https://obsidian.md/help/web-clipper), [templates](https://obsidian.md/help/web-clipper/templates), [variables](https://obsidian.md/help/web-clipper/variables), [repo](https://github.com/obsidianmd/obsidian-clipper) |
| **Obsidian CLI** | Official; needs the 1.12 installer (1.12.7+). **Requires the Obsidian app to be running** (the first command launches it). Commands include `search`, `read`, `create … template=`, `daily:append`, `property:set`, `tasks`, `diff`, `base:query` | Great on desktops; not for headless servers | [CLI](https://obsidian.md/help/cli) |
| **Obsidian Headless** | Open beta; `npm install -g obsidian-headless`; Node.js 22+. Sync and Publish from the command line; `ob sync --continuous`; pull-only and mirror-remote modes. Needs an Obsidian Sync subscription | Lets servers and agents join an Obsidian Sync vault without the GUI | [Headless](https://obsidian.md/help/headless), [Headless Sync](https://obsidian.md/help/sync/headless), [repo](https://github.com/obsidianmd/obsidian-headless) |
| Obsidian URI | `obsidian://open`, `new`, `daily`, `search`, and `capture` (mobile only) | Deep links from other apps and shortcuts | [URI](https://obsidian.md/help/uri) |
| Mobile capture | 1.15: iOS Voice Capture. 1.16: native phone UI, Android Quick Capture widget and Voice Capture (Android 13+) | Low-friction inbox capture on the phone | [Roadmap](https://obsidian.md/roadmap) |
| Official agent skills | November 2026; Agent Skills spec; listed for Claude, ChatGPT/Codex, Cursor, Grok Bot and others | Teach agents Obsidian Markdown, Bases, Canvas, CLI and Headless conventions | [obsidian-skills](https://github.com/obsidianmd/obsidian-skills) |
| Official MCP | Roadmap status: **Active**, not yet released | Watch; today use Local REST API's MCP or headless servers | [Roadmap](https://obsidian.md/roadmap) |

### Bases vs Dataview vs Datacore

| | Bases (core) | Dataview | Datacore |
|---|---|---|---|
| Status | Native, actively developed through 1.16 | Mature; last release 0.5.68 (April 7, 2025) | Self-described "work-in-progress" successor to Dataview; active in 2026 |
| Query style | Declarative YAML in `.base` files, UI filters, formulas | DQL plus JavaScript (`dataviewjs`) | React-based JS views, editable tables, section/block queries |
| Agent friendliness | High: plain YAML, official skill, CLI `base:query` | Medium: query language embedded in notes | Lower: code views |
| Recommendation | Default for all new views | Keep only for legacy queries Bases can't express | Don't build on it until it stabilizes |

Sources: [Bases](https://obsidian.md/help/bases), [Dataview](https://github.com/blacksmithgu/obsidian-dataview), [Datacore](https://github.com/blacksmithgu/datacore), [Datacore docs](https://blacksmithgu.github.io/datacore/).

---

## 2. Plugin matrix

| Plugin | Category | Status | Last commit seen | Notes | Link |
|---|---|---|---|---|---|
| Bases | Core/Structure | Native | core | Database views over Properties | [docs](https://obsidian.md/help/bases) |
| Canvas | Core/Structure | Native | core | JSON Canvas | [docs](https://obsidian.md/help/plugins/canvas) |
| Daily notes / Templates | Core/Structure | Native | core | Daily notes can serve as the append-only agent log | [Daily notes](https://obsidian.md/help/plugins/daily-notes), [Templates](https://obsidian.md/help/plugins/templates) |
| Dataview | Core/Structure | Optional (legacy) | 2025-04-08 | Superseded by Bases for new dashboards | [repo](https://github.com/blacksmithgu/obsidian-dataview) |
| Datacore | Core/Structure | Optional (WIP) | 2026-06-22 | Work in progress | [repo](https://github.com/blacksmithgu/datacore) |
| Templater | Core/Structure | Essential | 2026-12-23 | Dynamic templates; usable by agents through the desktop bridge | [repo](https://github.com/SilentVoid13/Templater), [docs](https://silentvoid13.github.io/Templater/) |
| QuickAdd | Capture | Essential | 2026-12-27 | Capture macros and choices | [repo](https://github.com/chhoumann/quickadd) |
| Tasks | Core/Structure | Optional | 2026-12-27 | Task queries with dates and recurrence | [repo](https://github.com/obsidian-tasks-group/obsidian-tasks), [docs](https://publish.obsidian.md/tasks/) |
| Periodic Notes | Core/Structure | Optional (stale) | 2024-08-23 | Weekly/monthly notes; core Daily notes covers the daily log | [repo](https://github.com/liamcain/obsidian-periodic-notes) |
| Omnisearch | Core/Structure | Essential | 2026-12-26 | Ranked full-text search for humans | [repo](https://github.com/scambier/obsidian-omnisearch) |
| Linter | Core/Structure | Essential | 2026-12-25 | Normalizes YAML and formatting, which keeps agent diffs clean | [repo](https://github.com/platers/obsidian-linter) |
| Metadata Menu | Core/Structure | Optional | 2026-02-11 | Field types and fileClasses | [repo](https://github.com/mdelobelle/metadatamenu) |
| Excalidraw | Core/Structure | Optional | 2026-12-27 | Hand-drawn diagrams | [repo](https://github.com/zsviczian/obsidian-excalidraw-plugin) |
| Obsidian Web Clipper | Capture | Native (official extension) | 2026-11-29 | Templates and Interpreter | [repo](https://github.com/obsidianmd/obsidian-clipper) |
| Karakeep Sync (formerly Hoarder) | Capture | Optional | 2026-12-25 | Pulls self-hosted Karakeep bookmarks into the vault | [repo](https://github.com/jhofker/obsidian-hoarder), [Karakeep](https://docs.karakeep.com/) |
| Wallabag | Capture | Optional | n/a | Self-hosted read-it-later | [site](https://wallabag.org/) |
| Readwise Official | Capture | Optional | n/a | Hosted highlight export; not self-hosted | [docs](https://docs.readwise.io/highlights/docs/exporting-highlights/obsidian) |
| Zotero Integration | Capture | Optional | 2026-03-06 | Now under community-archive | [repo](https://github.com/community-archive/obsidian-zotero-integration) |
| Whisper | Capture | Optional | n/a | Voice-to-note transcription plugin | [listing](https://community.obsidian.md/plugins/whisper) |
| Obsidian Git | Sync | Essential | 2026-12-22 | Auto commit/pull/push, diff and conflict views; README calls mobile support "highly unstable" | [repo](https://github.com/Vinzent03/obsidian-git), [docs](https://publish.obsidian.md/git-doc) |
| Self-hosted LiveSync | Sync | Essential (self-hosted path) | 2026-12-24 | CouchDB or S3-compatible storage, E2EE, conflict merging, headless CLI | [repo](https://github.com/vrtmrz/obsidian-livesync) |
| Local REST API with MCP | AI/MCP | Optional (desktop bridge) | 2026-11-27 | REST plus built-in MCP at `/mcp/`; conditional writes with ETags | [repo](https://github.com/coddingtonbear/obsidian-local-rest-api), [API docs](https://coddingtonbear.github.io/obsidian-local-rest-api/) |
| Smart Connections | AI/MCP | Optional | 2026-12-26 | v4 local embeddings for related notes; advanced features moved to Pro plugins; README does not mention MCP | [repo](https://github.com/brianpetro/obsidian-smart-connections) |
| Smart Connections MCP (third party) | AI/MCP | Optional | 2026-08-21 | MCP over Smart Connections embeddings | [repo](https://github.com/msdanyg/smart-connections-mcp) |
| Copilot for Obsidian | AI/MCP | Optional | 2026-12-23 | V4 runs OpenCode, Claude Code and Codex inside Obsidian | [repo](https://github.com/logancyang/obsidian-copilot) |
| Claudian | AI/MCP | Optional | 2026-12-27 | Embeds Claude Code, Codex and other agents in the vault | [repo](https://github.com/YishenTu/claudian), [site](https://claudian.xyz/en/) |
| MCP Tools for Obsidian | AI/MCP | Superseded (archived) | 2026-05-13 | README announces the project is archived | [repo](https://github.com/jacksteamdev/obsidian-mcp-tools) |
| mcp-obsidian (MarkusPfundstein) | AI/MCP | Optional (legacy bridge) | 2026-08-31 | External MCP server over Local REST API; Local REST API now has MCP built in | [repo](https://github.com/MarkusPfundstein/mcp-obsidian) |
| MCPVault (formerly bitbonsai/mcp-obsidian) | AI/MCP | Essential (headless) | 2026-12-22 | File-level MCP, no GUI; `--read-only`, `--disable-tools`, `--exclude` | [repo](https://github.com/bitbonsai/mcpvault), [site](https://mcpvault.org/) |
| qmd | AI/MCP | Essential (retrieval) | 2026-12-19 | Local BM25 + vector + reranker; MCP server | [repo](https://github.com/tobi/qmd) |

---

## 3. Sync across desktop, phone and headless servers

| | Obsidian Sync | Self-hosted LiveSync | Git (obsidian-git + server timers) | Syncthing | Hybrid (Git + LiveSync or Sync) |
|---|---|---|---|---|---|
| Hosting | Obsidian's servers (paid) | Your CouchDB or S3-compatible store, e.g. a VPS you control | Any Git remote, e.g. private Gitea/Forgejo on a VPS you control | Peer-to-peer | Your servers |
| Desktop | Yes | Yes | Yes | Yes | Yes |
| Phone | Yes, officially supported | Yes (community plugin; Obsidian lists LiveSync among community workarounds for iOS) | iOS via Working Copy (manual commit/push); Android possible but plugin README says mobile is "highly unstable" | Android: official app discontinued after Dec 2024, community fork continues; iOS not officially supported | Phone uses LiveSync or Sync, not Git |
| Headless server | Obsidian Headless (open beta, Sync subscription) | LiveSync CLI (Node.js 22.22+) | Native `git` via cron/systemd | Native daemon | Yes |
| Encryption | E2EE by default (AES-256), or standard encryption | Optional E2EE | Depends on transport and remote; encrypt at rest yourself | TLS between devices | Same as parts |
| Conflicts | Version history (1 month Standard, 12 months Plus) | Revision history; auto-merges simple conflicts | Full diffs, merges, `git revert` | Keeps `*.sync-conflict-*` copies | Git history catches anything sync merges badly |
| Agent audit / rollback | Limited | Limited | Best | Weak | Best |
| Fit for a personal vault | Easy, but hosted and paid | Strong sovereign fit | Strong for history, weak for phones | Not recommended as primary | **Recommended** |

Notes:
- LiveSync's README says it is not compatible with Obsidian Sync and warns against running it alongside another sync solution, including iCloud and Obsidian Sync.
- Headless Sync docs: don't use desktop Sync and Headless Sync on the same device.
- Obsidian's sync guide says to avoid syncing one vault with multiple services.
- Syncthing writes conflict copies named `<filename>.sync-conflict-<date>-<time>-<modifiedBy>.<ext>`, and those copies propagate to every device.

Sources: [Sync](https://obsidian.md/help/sync), [plans](https://obsidian.md/help/sync/plans), [security](https://obsidian.md/help/sync/security), [version history](https://obsidian.md/help/sync/version-history), [sync options incl. mobile](https://obsidian.md/help/sync-notes), [LiveSync](https://github.com/vrtmrz/obsidian-livesync), [LiveSync server setup](https://github.com/vrtmrz/obsidian-livesync/blob/main/docs/setup_own_server.md), [LiveSync CLI](https://github.com/vrtmrz/obsidian-livesync/blob/main/src/apps/cli/README.md), [Obsidian Git](https://github.com/Vinzent03/obsidian-git), [Syncthing conflicts](https://docs.syncthing.net/users/syncing.html), [Syncthing Android discontinued](https://forum.syncthing.net/t/discontinuing-syncthing-android/23002), [Syncthing-Fork](https://github.com/researchxxl/syncthing-android).

**Hybrid design:** LiveSync (or Sync) moves bytes between devices in near real time. Git is the audit log: desktop commits through obsidian-git, and one always-on server runs a timer that commits whatever arrived, pushes to the private remote, and flags conflict copies. Agents commit their own changes with a message naming the agent. Only one machine should run the automatic server-side commit, to avoid commit races.

---

## 4. Agentic interaction patterns

| Pattern | Needs GUI? | Strengths | Weaknesses | Typical use |
|---|---|---|---|---|
| 1. Direct filesystem + CLI tools + Git | No | Simplest, fastest, works on any Linux server; Git gives diffs and revert; official obsidian-markdown/bases skills teach correct syntax | No Obsidian semantics (link resolution, Bases evaluation) unless you add the CLI on a desktop | **Base layer everywhere** |
| 2. Local REST API + MCP (built-in), or mcp-obsidian | Yes, desktop app running | Live metadata, active file, command palette, conditional writes (ETag / If-Match) | Tied to one running desktop; localhost TLS certificate trust | Optional bridge on an always-on home desktop |
| 3. Headless vault MCP + hybrid search (MCPVault + qmd) | No | Safe, scoped file operations; token-efficient retrieval over thousands of notes; read-only and tool-restriction flags | Search index must be refreshed; no live app state | **Agent interface on headless servers** |
| 4. In-vault harness (`AGENTS.md` + skills) | No | Every agent learns boundaries, schema and write zones on arrival; official skills add format knowledge | Only as good as enforcement (pair with Git review and restricted MCP tools) | **Always on, combined with 1 and 3** |

Pattern notes:
- **Local REST API** README: "Several third-party MCP servers for Obsidian exist, but they are no longer necessary — this plugin ships a built-in MCP server." Endpoint `https://127.0.0.1:27124/mcp/`, bearer API key. Conditional writes return 412 instead of overwriting a change the writer never saw.
- **MCPVault** works directly with vault files, restricts operations to the vault root, and preserves formatting of unchanged frontmatter. `--read-only` exposes only read tools; `--disable-tools delete_note,move_note,move_file` keeps writes but blocks deletes and moves. The README notes that disabling `delete_note` does not stop `write_note` from overwriting content, so Git history is still the real safety net.
- **qmd** combines BM25, vector search and LLM re-ranking locally. Its MCP tools are `query`, `get`, `multi_get`, `status` and `metadata`.
- **Official CLI** requires the app to be running, so treat it as a desktop tool. **Obsidian Headless** is a sync client, not an editor.

Sources: [Local REST API](https://github.com/coddingtonbear/obsidian-local-rest-api), [mcp-obsidian](https://github.com/MarkusPfundstein/mcp-obsidian), [MCP Tools (archived)](https://github.com/jacksteamdev/obsidian-mcp-tools), [MCPVault](https://github.com/bitbonsai/mcpvault), [qmd](https://github.com/tobi/qmd), [Smart Connections MCP](https://github.com/msdanyg/smart-connections-mcp), [MCP](https://modelcontextprotocol.io/), [AGENTS.md](https://agents.md/), [obsidian-skills](https://github.com/obsidianmd/obsidian-skills).

---

## 5. Agent-safe vault schema and governance

### Folder layout

The names `02_Areas/KB` and `04_Archives` follow a common PARA-style layout.

```
vault/
├── AGENTS.md                  # agent contract (read first)
├── 00_Inbox/
│   ├── agent-staging/         # ONLY place agents create canonical-candidate notes
│   ├── clips/                 # Web Clipper, Karakeep
│   └── voice/                 # Voice Capture / Whisper transcripts
├── 01_Projects/
├── 02_Areas/
│   └── KB/                    # canonical knowledge base (human-promoted)
├── 03_Resources/
├── 04_Archives/
│   └── rejected/              # declined agent drafts + reason
├── 05_Daily/                  # daily notes; agents may APPEND to agent-log section
├── _Templates/
├── _Index/                    # MOCs / maps of content
└── _Attachments/
```

### Frontmatter template

```yaml
---
id: kb-2026-12-27-livesync-couchdb
type: note            # note | clip | project | area | moc | daily | agent-log
status: staged        # inbox | staged | canonical | archived | rejected
created: 2026-12-27
updated: 2026-12-27
source: "https://github.com/vrtmrz/obsidian-livesync"
tags: [obsidian, sync]
confidence: medium    # low | medium | high
reviewed_by: ""       # set on promotion
agent: "worker-1"
---
```

### AGENTS.md vault contract (snippet)

```markdown
# AGENTS.md: Vault contract

Read this before any write. Format help: official Obsidian skills (obsidian-markdown, obsidian-bases).

## Write zones
- CREATE notes only in 00_Inbox/agent-staging/.
- APPEND only under "## Agent log" in 05_Daily/YYYY-MM-DD.md.
- NEVER edit 02_Areas/KB, 01_Projects, _Index or .obsidian directly. Propose changes as a staged note that links the target.
- NEVER delete or rename notes. Propose it in the staged note.

## Every new note
- Include the full frontmatter schema: id, type, status: staged, created, updated, source, tags, confidence, reviewed_by: "".
- Cite a source for every factual claim. Set confidence honestly.
- Link related notes with [[wikilinks]]; check for an existing note (qmd query) before creating a duplicate.
- Keep notes atomic: one idea per note.

## Retrieval
- Search first (qmd / MCPVault search_notes). Open _Index MOCs before opening folders.
- Read at most the top 5 hits in full.

## Git
- Commit only your own files: "<agent>: <verb> <id> (<source>)".
- On any conflict, stop, keep both versions, and report. Do not force-push.
```

### Human-in-the-loop promotion loop

1. Agents write to `00_Inbox/agent-staging/` or append to the daily agent log.
2. A Bases view lists staged notes with source, confidence and agent.
3. A human reviewer or a reviewer agent promotes (move to `02_Areas/KB` or `01_Projects`, `status: canonical`, `reviewed_by`), returns for revision (max 3 rounds), or rejects to `04_Archives/rejected/`.
4. Every step is a Git commit, so any bad promotion is one `git revert` away.

### Context-window hygiene

- Keep `_Index/` MOCs as the entry points; agents read maps, not folders.
- Atomic notes with consistent Properties make Bases and qmd filters precise.
- Use hybrid search (qmd) and return paths plus snippets, then open only the few notes that matter.

---

## 6. Implementation roadmap

| Phase | Work | Done when |
|---|---|---|
| Day 1: local vault + schema | Create folders, Properties schema, templates, default template for new notes, `AGENTS.md`, Bases review view; `git init` | A staged note shows up in the review Base |
| Day 2: self-hosted sync + phone | CouchDB on a server you control, with TLS; LiveSync on desktop and phone with E2EE; private Git remote on that server; nightly backup | Phone edit appears on desktop; Git log shows it |
| Day 3: headless MCP + hybrid search | LiveSync CLI on headless workers; MCPVault with restricted tools; qmd index + `qmd mcp`; install official Obsidian skills | A server agent finds and stages a note without the GUI |
| Day 4: capture + review loops | Web Clipper templates to `00_Inbox/clips`; mobile Quick/Voice Capture; server commit timer; conflict check; weekly hygiene | Daily loop runs: capture → stage → review → promote, with conflicts resolved |

---

## 7. Flow

The companion Flow Builder file `obsidian-agentic-second-brain.flow.json` (flow/2, 37 nodes) walks the same path: vault architecture and schema → core and plugin stack → sync across desktop, phone and servers → headless MCP and hybrid search → capture, staging, promotion and conflict recovery loops.

---

## 8. Flowchart of the Flow Builder file

`obsidian-agentic-second-brain.flow.json` is a flow/2 file with 37 nodes. Import it in Flow Builder.

```mermaid
flowchart TD
  S1([Start: Obsidian agentic second brain]) --> S2[P1: Folder layout incl. 00_Inbox/agent-staging, 02_Areas/KB, 04_Archives]
  S2 --> S3[P1: YAML Properties schema + default template]
  S3 --> S4[P1: AGENTS.md vault contract]
  S4 --> S5[P1: Official Obsidian agent skills]
  S5 --> S6[P2: Core Bases, Canvas, Daily notes, Templates]
  S6 --> S7[P2: Templater, QuickAdd, Tasks, Omnisearch, Linter, Git]
  S7 --> S8{Legacy Dataview queries needed?}
  S8 -->|Yes| S9[Keep Dataview for legacy only]
  S8 -->|No| S10[Bases only + CLI base:query]
  S9 --> S11[P2: Web Clipper templates to 00_Inbox/clips]
  S10 --> S11
  S11 --> S12{Sync path?}
  S12 -->|Self-hosted| S13[P3: CouchDB on your server + LiveSync E2EE]
  S13 --> S14[P3: LiveSync CLI on headless workers]
  S12 -->|Official| S15[P3: Obsidian Sync E2EE]
  S15 --> S16[P3: Obsidian Headless on servers]
  S14 --> S17[P3: Git canonical history + private remote]
  S16 --> S17
  S17 --> S18[P3: Independent backups]
  S18 --> S19[P4: qmd hybrid search + qmd mcp]
  S19 --> S20[P4: MCPVault with restricted tools]
  S20 --> S21{Need desktop-only actions?}
  S21 -->|Yes| S22[Local REST API built-in MCP + ETag writes]
  S21 -->|No| S23[Files + Git + MCPVault + qmd; desktop CLI]
  S22 --> S24[P5: Capture loop - humans and agents]
  S23 --> S24
  S24 --> S25[P5: Agent session - read AGENTS.md, qmd, write staging]
  S25 --> S26[P5: Commit agent's own files]
  S26 --> S27{Conflict?}
  S27 -->|Conflict - max 2 retries| S28[Recovery: keep both, diff, merge, commit]
  S28 --> S27
  S27 -->|Clean| S30[Review queue Base: status = staged]
  S30 --> S31{Passes review?}
  S31 -->|Promote| S32[Move to KB/Projects, status canonical]
  S31 -->|Revise - max 3 rounds| S33[Reviewer comments, agent rewrites]
  S33 --> S25
  S31 -->|Reject| S35[Move to 04_Archives/rejected]
  S32 --> S36[Weekly hygiene]
  S35 --> S36
  S36 --> S24
```

## 9. Flow nodes

| # | Id | Type | Text |
|---|---|---|---|
| 1 | s1 | trigger | Start building an Obsidian agentic second brain: a plain-Markdown vault that you, your phone, and headless agents on desktops and servers can all read and write safely (https://obsidian.md/help/obsidian-flavored-markdown) |
| 2 | s2 | step | P1 Vault architecture: create the vault with 00_Inbox (agent-staging, clips, voice), 01_Projects, 02_Areas/KB, 03_Resources, 04_Archives, 05_Daily, _Templates, _Index and _Attachments; keep 02_Areas/KB and 04_Archives names consistent with the rest of the vault |
| 3 | s3 | step | P1 Schema: define YAML Properties for every note: id, type, status, created, updated, source, tags, confidence, reviewed_by; set a default template for new notes (Obsidian 1.16) so humans and agents start from the same schema (https://obsidian.md/help/properties) |
| 4 | s4 | step | P1 Agent contract: write AGENTS.md at the vault root with folder boundaries, write zones (agents write only to 00_Inbox/agent-staging and append to 05_Daily), linking rules, frontmatter schema and promotion rules (https://agents.md/) |
| 5 | s5 | step | P1 Install the official Obsidian agent skills (obsidian-markdown, obsidian-bases, json-canvas, obsidian-cli, obsidian-headless, defuddle, knap), released November 2026 (https://github.com/obsidianmd/obsidian-skills) |
| 6 | s6 | step | P2 Core stack: enable core Bases for database views (table, list, cards, kanban, map) saved as .base files, plus Canvas, Daily notes, Templates, Backlinks and File recovery (https://obsidian.md/help/bases) |
| 7 | s7 | step | P2 Community plugins, lean set: Templater and QuickAdd for capture templates, Tasks for task queries, Omnisearch for ranked search, Linter for frontmatter hygiene, Obsidian Git for history (https://github.com/SilentVoid13/Templater) |
| 8 | s8 | decision (Yes: keep Dataview for those / No: Bases only) | Do any existing notes or dashboards depend on Dataview queries that Bases cannot express (inline DQL, dataviewjs)? |
| 9 | s9 | step | Keep Dataview installed only for legacy queries; its last release is 0.5.68 (April 2025). Do not start new dashboards in Datacore, which is still work in progress (https://github.com/blacksmithgu/datacore) |
| 10 | s10 | step | Build all new indexes and dashboards as Bases views over the shared Properties, and query them from scripts with the CLI command base:query format=json (https://obsidian.md/help/bases/syntax) |
| 11 | s11 | step | P2 Capture: install the official Obsidian Web Clipper with templates that fill the schema (type: clip, source, status: inbox) and route clips into 00_Inbox/clips (https://obsidian.md/help/web-clipper/templates) |
| 12 | s12 | decision (Self-hosted LiveSync / Official Obsidian Sync) | Which sync path fits: fully self-hosted on a server you control, or official Obsidian Sync with its headless client? |
| 13 | s13 | step | P3 Run CouchDB on a server you control, behind TLS and set up Self-hosted LiveSync with end-to-end encryption on desktop and phone; never combine it with Obsidian Sync or iCloud on the same vault (https://github.com/vrtmrz/obsidian-livesync/blob/main/docs/setup_own_server.md) |
| 14 | s14 | step | P3 On headless workers, sync the vault headlessly with the Self-hosted LiveSync CLI (Node.js 22.22+), which supports the same encryption and conflict handling without Obsidian running (https://github.com/vrtmrz/obsidian-livesync/blob/main/src/apps/cli/README.md) |
| 15 | s15 | step | P3 Subscribe to Obsidian Sync with end-to-end encryption (default) and connect desktop and phone (https://obsidian.md/help/sync/security) |
| 16 | s16 | step | P3 On servers, install Obsidian Headless (open beta, Node.js 22+): ob login, ob sync-setup, then ob sync --continuous; use only one sync method per device (https://obsidian.md/help/sync/headless) |
| 17 | s17 | step | P3 Canonical history: make the vault a Git repo with a private remote on a server you control; obsidian-git auto-commits on desktop, and a cron or systemd timer commits server-side changes so every agent edit can be diffed and reverted (https://github.com/Vinzent03/obsidian-git) |
| 18 | s18 | step | P3 Back up independently of sync: nightly Git push plus an off-site snapshot, because sync also propagates deletions (LiveSync docs note sync and backups serve different purposes) |
| 19 | s19 | step | P4 Retrieval: index the vault with qmd (local BM25 + vector search + LLM reranker) and expose it to agents through qmd mcp with query, get, multi_get and metadata tools (https://github.com/tobi/qmd) |
| 20 | s20 | step | P4 Headless vault access: run MCPVault on each server, pointed at the vault root; use --read-only for reader agents and --disable-tools delete_note,move_note,move_file for writer agents (https://github.com/bitbonsai/mcpvault) |
| 21 | s21 | decision (Yes: desktop bridge / No: headless only) | Does an agent need Obsidian-aware actions (active note, command palette, Templater, Bases queries) that only a running desktop app provides? |
| 22 | s22 | step | On an always-on desktop, enable Local REST API with its built-in MCP server at https://127.0.0.1:27124/mcp/ and use conditional writes (If-Match ETag) so agents never overwrite unseen edits (https://github.com/coddingtonbear/obsidian-local-rest-api) |
| 23 | s23 | step | Keep server agents on files + Git + MCPVault + qmd; on a desktop, the official Obsidian CLI can also run search, daily:append, property:set and base:query (https://obsidian.md/help/cli) |
| 24 | s24 | step | P5 Capture loop: humans capture via Web Clipper, mobile Quick Capture or Voice Capture; agents capture research into 00_Inbox/agent-staging with status: staged, confidence and source filled in |
| 25 | s25 | step | P5 Agent session: read AGENTS.md, search with qmd, open only the top hits and _Index MOCs, then write or append in the staging zone and record the change in the daily agent log |
| 26 | s26 | step | P5 Commit: stage only the agent's own files and commit with a message naming the agent, note id and source; push to the private remote |
| 27 | s27 | decision (Conflict / Clean) | Did Git or the sync engine report a conflict or conflict copy for any file the agent touched? |
| 28 | s28 | step | Recovery: stop writing, keep both versions, diff them, merge by hand or with the obsidian-git conflict view, commit the resolution; retry at most 2 times, then leave the file for human review (https://publish.obsidian.md/git-doc) |
| 29 | s29 | goto | Go back to the conflict check after resolving, up to 2 retries |
| 30 | s30 | step | P5 Review queue: a Bases view lists 00_Inbox/agent-staging where status = staged, showing source, confidence and agent |
| 31 | s31 | decision (Promote / Revise / Reject) | Does the staged note pass review: schema valid, sources cited, no duplicates, confidence acceptable to the reviewer? |
| 32 | s32 | step | Promote: move the note into 02_Areas/KB or 01_Projects, set status: canonical and reviewed_by, add links from the relevant _Index MOC, commit |
| 33 | s33 | step | Revise: reviewer leaves comments in the note, agent rewrites it in staging; limit to 3 revision rounds, then reject |
| 34 | s34 | goto | Go back to agent session for revision, max 3 rounds |
| 35 | s35 | step | Reject: move the note to 04_Archives/rejected with status: rejected and the reason, so agents can learn what was declined |
| 36 | s36 | step | Weekly hygiene: run Linter on frontmatter, fix broken links, refresh qmd embeddings, review Git history of agent commits, prune stale staging notes older than 30 days |
| 37 | s37 | goto | Go back to the capture loop for the next day of capture and agent sessions (ongoing daily loop) |

---

## Related playbooks

- [[Core/apps-and-infra/how-to-notion|How to Notion (Workspace, Databases, API & Hygiene)]]

[[Home|Back to all playbooks]]

Flow Builder source: `_Attachments/flows/obsidian-agentic-second-brain.flow.json`
