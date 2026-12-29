---
id: "how-to-supabase"
title: "How to Supabase (Local Dev to Production)"
type: "note"
status: "staged"
created: "2026-12-28"
updated: "2026-12-28"
source: "how-to-supabase.flow.json"
tags: ["playbook", "apps-and-infra"]
confidence: "medium"
reviewed_by: ""
---

# How to Supabase (Local Dev to Production)

> End-to-end Supabase workflow covering CLI local dev, versioned Postgres migrations, RLS policy testing, Auth, Storage, Edge Functions, branching, and PITR rollback.

- **Flow ID:** `how-to-supabase`
- **Total Steps/Nodes:** 26
- **Verified Primary Links:** 16
- **Flow Builder JSON:** `how-to-supabase.flow.json` (`flow/2`)

## Flowchart

```mermaid
flowchart TD
  s1(["s1: New application backend or schema milestone initiated on Supabase with local Docker engine runn"])
  s2["s2: Install Supabase CLI, run `supabase init` in repo root, and start local Postgres, Auth, Storage"]
  s3["s3: Author declarative schema changes and generate a timestamped SQL migration with `supabase db di"]
  s4["s4: Write deterministic `supabase/seed.sql` test fixtures and run `supabase db reset` to verify cle"]
  s5["s5: Enable `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` on every public schema table and write expli"]
  s6["s6: Write pgTAP test suites verifying allowed and denied rows for `anon`, `authenticated`, and cros"]
  s7{"s7: Do all `supabase db reset` migrations and pgTAP RLS isolation tests pass with zero cross-tenant"}
  s8["s8: Commit verified SQL migrations, RLS policies, and pgTAP tests to Git and generate TypeScript DB"]
  s9["s9: Inspect failing SQL assertions or missing RLS predicates, patch the migration or policy, and ad"]
  s10[/"s10: Go back to `supabase db reset` and RLS testing (up to 3 rounds before redesigning schema)"/]
  s11[["s11: Configure Auth, Storage policies, and Edge Functions in parallel"]]
  s12["s12: Configure OAuth providers, strict Site URL and Redirect URL allowlists, asymmetric JWT signing "]
  s13["s13: Create private/public Storage buckets with file-size and MIME restrictions, and write `storage."]
  s14["s14: Scaffold Deno Edge Functions (`supabase functions new`), test locally with `supabase functions "]
  s15["s15: Open a pull request to spin up a Supabase Preview Branch (or push to a dedicated staging projec"]
  s16{"s16: Do Auth callbacks, Storage signed URLs, Edge Functions, and staging migrations pass all integra"}
  s17["s17: Complete the Going Into Prod checklist: enable SSL enforcement, verify connection pooler (Supav"]
  s18["s18: Fix broken redirect URLs, missing secrets, CORS headers, or failing Edge Function logic on the "]
  s19[/"s19: Go back to staging verification (up to 3 rounds before halting release)"/]
  s20["s20: Confirm Point-in-Time Recovery (PITR) or a fresh logical backup snapshot is active before touch"]
  s21["s21: Promote via CI/CD pipeline: run `supabase db push` against production, deploy Edge Functions (`"]
  s22{"s22: Are production error rates, slow-query latency, and auth/storage checks nominal after deploymen"}
  s23["s23: Tag the production release in Git, record migration version IDs, and monitor Postgres CPU, disk"]
  s24["s24: Pause writes if schema corrupted, apply a forward-fix revert migration or restore via PITR / ba"]
  s25[/"s25: Go back to staging verification with the fix (up to 2 attempts before incident freeze)"/]
  s26(["s26: Supabase backend deployed, RLS-verified, backed up with PITR, and monitored in production"])
  s1 --> s2
  s2 --> s3
  s3 --> s4
  s4 --> s5
  s5 --> s6
  s6 --> s7
  s7 -->|"Pass"| s8
  s8 --> s11
  s7 -->|"Fail (fix & retry)"| s9
  s9 --> s10
  s11 -->|"Auth & JWT"| s12
  s12 --> s15
  s11 -->|"Storage Buckets"| s13
  s13 --> s15
  s11 -->|"Edge Functions"| s14
  s14 --> s15
  s15 --> s16
  s16 -->|"Pass"| s17
  s17 --> s20
  s16 -->|"Fail (patch & retest)"| s18
  s18 --> s19
  s20 --> s21
  s21 --> s22
  s22 -->|"Healthy"| s23
  s23 --> s26
  s22 -->|"Degraded (rollback)"| s24
  s24 --> s25
  s10 -.->|loop| s4
  s19 -.->|loop| s15
  s25 -.->|loop| s15
```

## Granular Step-by-Step Playbook

| Step | Phase | Type | Action & Details | Decision / Failure Path | Primary Sources |
|---|---|---|---|---|---|
| `s1` | Bootstrap | trigger | New application backend or schema milestone initiated on Supabase with local Docker engine running | — | [Local Dev Overview](https://supabase.com/docs/guides/local-development/overview) |
| `s2` | Bootstrap | step | Install Supabase CLI, run `supabase init` in repo root, and start local Postgres, Auth, Storage, and Studio via `supabase start` | If Docker ports conflict, adjust `supabase/config.toml` ports and restart | [CLI Getting Started](https://supabase.com/docs/guides/local-development/cli/getting-started) |
| `s3` | Schema & Migrations | step | Author declarative schema changes and generate a timestamped SQL migration with `supabase db diff -f <name>` or `supabase migration new` | — | [Database Migrations](https://supabase.com/docs/guides/deployment/database-migrations) |
| `s4` | Schema & Migrations | step | Write deterministic `supabase/seed.sql` test fixtures and run `supabase db reset` to verify clean replay from migration 0001 | Migration syntax or constraint failure halts reset until fixed | [Local Dev Overview](https://supabase.com/docs/guides/local-development/overview) |
| `s5` | Security (RLS) | step | Enable `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` on every public schema table and write explicit SELECT, INSERT, UPDATE, and DELETE policies using `auth.uid()` and JWT claims | Tables without RLS expose rows to the public `anon` key | [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) |
| `s6` | Security (RLS) | step | Write pgTAP test suites verifying allowed and denied rows for `anon`, `authenticated`, and cross-tenant users, then execute `supabase test db` | — | [Testing RLS](https://supabase.com/docs/guides/database/postgres/testing-row-level-security) |
| `s7` | Security (RLS) | decision | Do all `supabase db reset` migrations and pgTAP RLS isolation tests pass with zero cross-tenant leaks? | — | — |
| `s8` | Security (RLS) | step | Commit verified SQL migrations, RLS policies, and pgTAP tests to Git and generate TypeScript DB types via `supabase gen types` | — | — |
| `s9` | Security (RLS) | step | Inspect failing SQL assertions or missing RLS predicates, patch the migration or policy, and add a regression test | — | — |
| `s10` | Security (RLS) | goto | Go back to `supabase db reset` and RLS testing (up to 3 rounds before redesigning schema) | Loops back to `s4` | — |
| `s11` | Core Services | parallel | Configure Auth, Storage policies, and Edge Functions in parallel | — | — |
| `s12` | Core Services | step | Configure OAuth providers, strict Site URL and Redirect URL allowlists, asymmetric JWT signing keys, and custom email templates | — | [Auth Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)<br>[JWT Signing Keys](https://supabase.com/docs/guides/auth/signing-keys)<br>[Custom Email Templates](https://supabase.com/docs/guides/local-development/customizing-email-templates) |
| `s13` | Core Services | step | Create private/public Storage buckets with file-size and MIME restrictions, and write `storage.objects` RLS policies scoped to `auth.uid()` prefixes | — | [Storage Access Control](https://supabase.com/docs/guides/storage/security/access-control) |
| `s14` | Core Services | step | Scaffold Deno Edge Functions (`supabase functions new`), test locally with `supabase functions serve`, and bind runtime secrets via `supabase secrets set` | — | [Edge Functions Dev](https://supabase.com/docs/guides/functions/development-environment)<br>[Edge Functions Secrets](https://supabase.com/docs/guides/functions/secrets) |
| `s15` | Staging & Branching | step | Open a pull request to spin up a Supabase Preview Branch (or push to a dedicated staging project via `supabase link && supabase db push`) and run end-to-end integration tests | — | [Supabase Branching](https://supabase.com/docs/guides/deployment/branching) |
| `s16` | Staging & Branching | decision | Do Auth callbacks, Storage signed URLs, Edge Functions, and staging migrations pass all integration checks? | — | — |
| `s17` | Staging & Branching | step | Complete the Going Into Prod checklist: enable SSL enforcement, verify connection pooler (Supavisor), review Security Advisor, and confirm spend caps | — | [Going Into Prod](https://supabase.com/docs/guides/deployment/going-into-prod) |
| `s18` | Staging & Branching | step | Fix broken redirect URLs, missing secrets, CORS headers, or failing Edge Function logic on the feature branch | — | — |
| `s19` | Staging & Branching | goto | Go back to staging verification (up to 3 rounds before halting release) | Loops back to `s15` | — |
| `s20` | Backups & Production | step | Confirm Point-in-Time Recovery (PITR) or a fresh logical backup snapshot is active before touching the production database | — | [Database Backups](https://supabase.com/docs/guides/platform/backups)<br>[Point-in-Time Recovery](https://supabase.com/docs/guides/platform/manage-your-usage/point-in-time-recovery) |
| `s21` | Backups & Production | step | Promote via CI/CD pipeline: run `supabase db push` against production, deploy Edge Functions (`supabase functions deploy`), and verify live health probes | — | [Database Migrations](https://supabase.com/docs/guides/deployment/database-migrations) |
| `s22` | Rollback Gate | decision | Are production error rates, slow-query latency, and auth/storage checks nominal after deployment? | — | — |
| `s23` | Rollback Gate | step | Tag the production release in Git, record migration version IDs, and monitor Postgres CPU, disk IO, and auth logs for 24 hours | — | — |
| `s24` | Rollback Gate | step | Pause writes if schema corrupted, apply a forward-fix revert migration or restore via PITR / backup snapshot, and redeploy prior Edge Function commit | — | [Backup & Restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) |
| `s25` | Rollback Gate | goto | Go back to staging verification with the fix (up to 2 attempts before incident freeze) | Loops back to `s15` | — |
| `s26` | Complete | end | Supabase backend deployed, RLS-verified, backed up with PITR, and monitored in production | — | — |

---

## Related playbooks

- [[Core/apps-and-infra/how-to-gcp|How to GCP (Hierarchy, IAM, VPC, Workloads & Ops)]]
- [[Core/operational/app-release|Releasing an App (End-to-End Playbook)]]

[[Home|Back to all playbooks]]

Flow Builder source: `_Attachments/flows/how-to-supabase.flow.json`
