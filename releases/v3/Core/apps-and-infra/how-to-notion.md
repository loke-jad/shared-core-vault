---
id: "how-to-notion"
title: "How to Notion (Workspace, Databases, API & Hygiene)"
type: "note"
status: "staged"
created: "2026-12-28"
updated: "2026-12-28"
source: "how-to-notion.flow.json"
tags: ["playbook", "apps-and-infra"]
confidence: "medium"
reviewed_by: ""
---

# How to Notion (Workspace, Databases, API & Hygiene)

> Granular Notion operating playbook covering teamspace permissions, relational databases, formulas/rollups, operational dashboards, API integrations, webhooks, and backup/hygiene loops.

- **Flow ID:** `how-to-notion`
- **Total Steps/Nodes:** 28
- **Verified Primary Links:** 15
- **Flow Builder JSON:** `how-to-notion.flow.json` (`flow/2`)

## Flowchart

```mermaid
flowchart TD
  s1(["s1: New Notion workspace or team knowledge system initiated (or quarterly architecture overhaul sch"])
  s2["s2: Configure workspace-level security: restrict public page publishing, guest invites, and workspa"]
  s3["s3: Partition the workspace into Teamspaces (Default, Open, Closed, Private) mapped to departments "]
  s4["s4: Set explicit page-level and database-level sharing groups (Can edit content vs Can edit structu"]
  s5{"s5: Does a permission audit with a test member and test guest confirm zero unintended access to pri"}
  s6["s6: Document the Teamspace & Role matrix on a locked Workspace Governance hub page"]
  s7["s7: Revoke overly broad Everyone/Member inheritance, tighten database property access rules, and re"]
  s8[/"s8: Go back to sharing and permission verification (up to 3 rounds before locking workspace)"/]
  s9["s9: Create canonical source-of-truth databases inside a dedicated locked Data Hub page (e.g., Proje"]
  s10[["s10: Build relational schema, computed logic, and reusable templates in parallel"]]
  s11["s11: Link core databases with two-way Relation properties and add Rollups to aggregate completion ra"]
  s12["s12: Write Formula 2.0 properties for SLA status badges, overdue flags, and cross-relation summaries"]
  s13["s13: Create default Database Templates with pre-structured page bodies, checklists, and self-referen"]
  s14["s14: Build role-based operational dashboards using Linked Views of source databases with saved filte"]
  s15[["s15: Wire native database automations alongside Notion API integrations and webhooks"]]
  s16["s16: Configure native Notion Database Automations and Buttons for status transitions, auto-stamping "]
  s17["s17: Register an Internal Integration, scope minimum capabilities (Read/Update/Insert), store the se"]
  s18["s18: Subscribe to Notion Webhook events, verify the HMAC-SHA256 `X-Notion-Signature` header on every"]
  s19{"s19: Do API integration calls, webhook signature verifications, and native automations execute clean"}
  s20["s20: Record integration token rotation dates and webhook endpoint health alerts in the Governance hu"]
  s21["s21: Confirm the target database has the Integration added under Connections, add exponential backof"]
  s22[/"s22: Go back to integration and webhook verification (up to 3 rounds before disabling failing automa"/]
  s23["s23: Run a scheduled workspace export (Markdown & CSV with subpages + files) or automated API JSON b"]
  s24{"s24: Is the monthly hygiene review complete (orphaned pages archived, stale relations pruned, backup"}
  s25["s25: Log the verified backup checksum and date, and schedule the next 30-day workspace hygiene pass"]
  s26["s26: Move stale drafts to an Archive database, delete duplicate views, and re-run the workspace expo"]
  s27[/"s27: Go back to backup and hygiene verification (up to 2 rounds before escalating to workspace admin"/]
  s28(["s28: Notion workspace structured, permission-locked, automated via API/webhooks, and continuously ba"])
  s1 --> s2
  s2 --> s3
  s3 --> s4
  s4 --> s5
  s5 -->|"Verified"| s6
  s6 --> s9
  s5 -->|"Leak found (tighten)"| s7
  s7 --> s8
  s9 --> s10
  s10 -->|"Relations & Rollups"| s11
  s11 --> s14
  s10 -->|"Formulas"| s12
  s12 --> s14
  s10 -->|"Database Templates"| s13
  s13 --> s14
  s14 --> s15
  s15 -->|"Native Automations"| s16
  s16 --> s19
  s15 -->|"Internal Integration"| s17
  s17 --> s19
  s15 -->|"Webhooks"| s18
  s18 --> s19
  s19 -->|"Pass"| s20
  s20 --> s23
  s19 -->|"Fail (debug & retry)"| s21
  s21 --> s22
  s23 --> s24
  s24 -->|"Clean & backed up"| s25
  s25 --> s28
  s24 -->|"Clutter or broken export"| s26
  s26 --> s27
  s8 -.->|loop| s4
  s22 -.->|loop| s15
  s27 -.->|loop| s23
```

## Granular Step-by-Step Playbook

| Step | Phase | Type | Action & Details | Decision / Failure Path | Primary Sources |
|---|---|---|---|---|---|
| `s1` | Architecture | trigger | New Notion workspace or team knowledge system initiated (or quarterly architecture overhaul scheduled) | — | [Workspace Settings](https://www.notion.com/help/workspace-settings) |
| `s2` | Architecture | step | Configure workspace-level security: restrict public page publishing, guest invites, and workspace export permissions to admins | — | [Workspace Settings](https://www.notion.com/help/workspace-settings) |
| `s3` | Architecture | step | Partition the workspace into Teamspaces (Default, Open, Closed, Private) mapped to departments or workstreams and assign Teamspace Owners | — | [Manage Teamspaces](https://www.notion.com/help/manage-teamspaces) |
| `s4` | Permissions | step | Set explicit page-level and database-level sharing groups (Can edit content vs Can edit structure), and restrict external guests to specific pages only | — | [Sharing & Permissions](https://www.notion.com/help/sharing-and-permissions)<br>[Database Property Access](https://www.notion.com/help/database-property-access) |
| `s5` | Permissions | decision | Does a permission audit with a test member and test guest confirm zero unintended access to private teamspaces or sensitive properties? | — | — |
| `s6` | Permissions | step | Document the Teamspace & Role matrix on a locked Workspace Governance hub page | — | — |
| `s7` | Permissions | step | Revoke overly broad Everyone/Member inheritance, tighten database property access rules, and remove stale guest invites | — | — |
| `s8` | Permissions | goto | Go back to sharing and permission verification (up to 3 rounds before locking workspace) | Loops back to `s4` | — |
| `s9` | Relational Databases | step | Create canonical source-of-truth databases inside a dedicated locked Data Hub page (e.g., Projects, Tasks, People, Documents) with strict property naming conventions | — | [Views, Filters & Sorts](https://www.notion.com/help/views-filters-and-sorts) |
| `s10` | Relational Databases | parallel | Build relational schema, computed logic, and reusable templates in parallel | — | — |
| `s11` | Relational Databases | step | Link core databases with two-way Relation properties and add Rollups to aggregate completion rates, owners, and due dates without duplicating data | — | [Relations & Rollups](https://www.notion.com/help/guides/using-relation-and-rollup-properties) |
| `s12` | Relational Databases | step | Write Formula 2.0 properties for SLA status badges, overdue flags, and cross-relation summaries using `map()`, `filter()`, and `let()` | — | [Notion Formulas](https://www.notion.com/help/formulas) |
| `s13` | Relational Databases | step | Create default Database Templates with pre-structured page bodies, checklists, and self-referencing filtered linked views | — | [Database Templates](https://www.notion.com/help/guides/using-database-templates) |
| `s14` | Dashboards | step | Build role-based operational dashboards using Linked Views of source databases with saved filters (`Me`, `Active`, `Blocked`), groupings, and locked views | — | [Views, Filters & Sorts](https://www.notion.com/help/views-filters-and-sorts) |
| `s15` | Automation & API | parallel | Wire native database automations alongside Notion API integrations and webhooks | — | — |
| `s16` | Automation & API | step | Configure native Notion Database Automations and Buttons for status transitions, auto-stamping timestamps, and Slack notifications | — | [Database Automations](https://www.notion.com/help/guides/create-streamlined-project-management-workflow-using-database-automations) |
| `s17` | Automation & API | step | Register an Internal Integration, scope minimum capabilities (Read/Update/Insert), store the secret token in a vault, and explicitly share target databases via Connections | — | [Create Integration](https://developers.notion.com/docs/create-a-notion-integration)<br>[Internal Integrations](https://developers.notion.com/guides/get-started/internal-integrations)<br>[API Authorization](https://developers.notion.com/docs/authorization) |
| `s18` | Automation & API | step | Subscribe to Notion Webhook events, verify the HMAC-SHA256 `X-Notion-Signature` header on every delivery, and enqueue idempotent workers for 3 req/s API rate limits | — | [Webhooks Reference](https://developers.notion.com/reference/webhooks)<br>[Webhook Event Delivery](https://developers.notion.com/reference/webhooks-events-delivery) |
| `s19` | Automation & API | decision | Do API integration calls, webhook signature verifications, and native automations execute cleanly with zero 401/403/429 errors? | — | — |
| `s20` | Automation & API | step | Record integration token rotation dates and webhook endpoint health alerts in the Governance hub | — | — |
| `s21` | Automation & API | step | Confirm the target database has the Integration added under Connections, add exponential backoff on HTTP 429, and re-verify webhook signing secret | — | — |
| `s22` | Automation & API | goto | Go back to integration and webhook verification (up to 3 rounds before disabling failing automation) | Loops back to `s15` | — |
| `s23` | Backup & Hygiene | step | Run a scheduled workspace export (Markdown & CSV with subpages + files) or automated API JSON backup to off-platform encrypted storage (S3/Drive/Git) | — | [Back Up Your Data](https://www.notion.com/help/back-up-your-data) |
| `s24` | Backup & Hygiene | decision | Is the monthly hygiene review complete (orphaned pages archived, stale relations pruned, backup archive verified)? | — | — |
| `s25` | Backup & Hygiene | step | Log the verified backup checksum and date, and schedule the next 30-day workspace hygiene pass | — | — |
| `s26` | Backup & Hygiene | step | Move stale drafts to an Archive database, delete duplicate views, and re-run the workspace export until the archive unpacks cleanly | — | — |
| `s27` | Backup & Hygiene | goto | Go back to backup and hygiene verification (up to 2 rounds before escalating to workspace admin) | Loops back to `s23` | — |
| `s28` | Complete | end | Notion workspace structured, permission-locked, automated via API/webhooks, and continuously backed up | — | — |

---

## Related playbooks

- [[Core/knowledge/obsidian-agentic-second-brain|Obsidian Agentic Second Brain (Setup to Daily Agent Loop)]]

[[Home|Back to all playbooks]]

Flow Builder source: `_Attachments/flows/how-to-notion.flow.json`
