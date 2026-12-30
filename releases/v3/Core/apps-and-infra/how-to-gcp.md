---
id: "how-to-gcp"
title: "How to GCP (Hierarchy, IAM, VPC, Workloads & Ops)"
type: "note"
status: "staged"
created: "2026-12-28"
updated: "2026-12-28"
source: "how-to-gcp.flow.json"
tags: ["playbook", "apps-and-infra"]
confidence: "medium"
reviewed_by: ""
---

# How to GCP (Hierarchy, IAM, VPC, Workloads & Ops)

> Production Google Cloud Platform playbook covering Org/Folder/Project hierarchy, billing guardrails, Workload Identity Federation, VPC/NAT, Cloud Run/SQL/Secrets, observability, and cost/quota triage.

- **Flow ID:** `how-to-gcp`
- **Total Steps/Nodes:** 23
- **Verified Primary Links:** 18
- **Flow Builder JSON:** `how-to-gcp.flow.json` (`flow/2`)

## Flowchart

```mermaid
flowchart TD
  s1(["s1: New Google Cloud workload or environment requested (dev, staging, or production)"])
  s2["s2: Create Resource Hierarchy (Organization -> Folders by environment/team -> isolated Projects) an"]
  s3["s3: Attach Cloud Billing account and immediately create Budget Alerts at 50%, 80%, and 100% spend r"]
  s4["s4: Assign least-privilege IAM roles to Google Groups (never primitive Owner/Editor roles on humans"]
  s5["s5: Configure Workload Identity Federation (OIDC from GitHub Actions/external IdPs) and disable ser"]
  s6{"s6: Are billing budgets active, zero static service-account JSON keys present, and IAM bindings lea"}
  s7["s7: Lock baseline IAM and Org Policy constraints in Infrastructure as Code (Terraform/OpenTofu)"]
  s8["s8: Revoke over-broad IAM bindings, delete any downloaded JSON keys, and finish configuring budget "]
  s9[/"s9: Go back to billing and IAM verification (up to 3 rounds before halting provisioning)"/]
  s10["s10: Provision a custom-mode VPC with regional subnets, Private Google Access, deny-by-default ingre"]
  s11[["s11: Provision secrets, data stores, and compute services in parallel"]]
  s12["s12: Store all API keys, DB credentials, and certificates in Secret Manager with per-secret IAM bind"]
  s13["s13: Create Cloud SQL instance on private VPC IP with automated backups/PITR, and GCS buckets with U"]
  s14["s14: Deploy containerized service to Cloud Run (or hardened GCE) with dedicated Service Account, Dir"]
  s15["s15: Configure structured JSON logs to Cloud Logging, uptime checks and SLO alert policies in Cloud "]
  s16["s16: Roll out new Cloud Run revision with 10% canary traffic split and inspect latency, 5xx error ra"]
  s17{"s17: Are error rates, latency SLOs, API quotas, and hourly spend within defined thresholds?"}
  s18["s18: Shift 100% of traffic to the verified revision and archive the deployment SHA and Terraform sta"]
  s19["s19: Inspect Cloud Quotas console for exhausted regional CPU, IP, or API rate limits, throttle concu"]
  s20[/"s20: Go back to canary verification after quota adjustment (up to 3 rounds before shifting regions)"/]
  s21["s21: Immediately route 100% traffic back to the previous stable Cloud Run revision, cap max-instance"]
  s22[/"s22: Go back to workload configuration after root-cause patch (up to 2 rounds before freezing deploy"/]
  s23(["s23: GCP workload live in production with least-privilege IAM, private networking, Secret Manager, a"])
  s1 --> s2
  s2 --> s3
  s3 --> s4
  s4 --> s5
  s5 --> s6
  s6 -->|"Compliant"| s7
  s7 --> s10
  s6 -->|"Gap found (remediate)"| s8
  s8 --> s9
  s10 --> s11
  s11 -->|"Secret Manager"| s12
  s12 --> s15
  s11 -->|"Cloud SQL & GCS"| s13
  s13 --> s15
  s11 -->|"Cloud Run / GCE"| s14
  s14 --> s15
  s15 --> s16
  s16 --> s17
  s17 -->|"Nominal (promote 100%)"| s18
  s18 --> s23
  s17 -->|"Quota hit"| s19
  s19 --> s20
  s17 -->|"Error or cost spike (rollback)"| s21
  s21 --> s22
  s9 -.->|loop| s3
  s20 -.->|loop| s16
  s22 -.->|loop| s14
```

## Granular Step-by-Step Playbook

| Step | Phase | Type | Action & Details | Decision / Failure Path | Primary Sources |
|---|---|---|---|---|---|
| `s1` | Foundation | trigger | New Google Cloud workload or environment requested (dev, staging, or production) | — | [Ownership Hierarchy](https://docs.cloud.google.com/docs/get-started/create-ownership-hierarchy) |
| `s2` | Foundation | step | Create Resource Hierarchy (Organization -> Folders by environment/team -> isolated Projects) and enable only required APIs per project | — | [Ownership Hierarchy](https://docs.cloud.google.com/docs/get-started/create-ownership-hierarchy) |
| `s3` | Billing Guardrails | step | Attach Cloud Billing account and immediately create Budget Alerts at 50%, 80%, and 100% spend routed to email and a Pub/Sub topic before provisioning compute | Unbounded billing without alerts risks runaway API or egress spend | [Cloud Billing Budgets](https://cloud.google.com/billing/docs/how-to/budgets) |
| `s4` | IAM & Auth | step | Assign least-privilege IAM roles to Google Groups (never primitive Owner/Editor roles on humans) and create dedicated per-workload Service Accounts | — | [Recommended IAM Groups](https://docs.cloud.google.com/docs/security/security-best-practices-catalog/recommended-iam-groups) |
| `s5` | IAM & Auth | step | Configure Workload Identity Federation (OIDC from GitHub Actions/external IdPs) and disable service account key creation via Org Policy to eliminate static JSON keys | — | [Workload Identity Federation](https://docs.cloud.google.com/iam/docs/workload-identity-federation) |
| `s6` | IAM & Auth | decision | Are billing budgets active, zero static service-account JSON keys present, and IAM bindings least-privilege? | — | — |
| `s7` | IAM & Auth | step | Lock baseline IAM and Org Policy constraints in Infrastructure as Code (Terraform/OpenTofu) | — | — |
| `s8` | IAM & Auth | step | Revoke over-broad IAM bindings, delete any downloaded JSON keys, and finish configuring budget alert recipients | — | — |
| `s9` | IAM & Auth | goto | Go back to billing and IAM verification (up to 3 rounds before halting provisioning) | Loops back to `s3` | — |
| `s10` | Networking | step | Provision a custom-mode VPC with regional subnets, Private Google Access, deny-by-default ingress firewall rules, and Cloud NAT for private egress without public IPs | — | [VPC Overview](https://cloud.google.com/vpc/docs/vpc)<br>[Cloud NAT Overview](https://cloud.google.com/nat/docs/overview) |
| `s11` | Workloads & Data | parallel | Provision secrets, data stores, and compute services in parallel | — | — |
| `s12` | Workloads & Data | step | Store all API keys, DB credentials, and certificates in Secret Manager with per-secret IAM bindings and automatic rotation reminders | — | [Secret Manager Overview](https://docs.cloud.google.com/secret-manager/docs/overview)<br>[Secret Manager Best Practices](https://docs.cloud.google.com/secret-manager/docs/best-practices) |
| `s13` | Workloads & Data | step | Create Cloud SQL instance on private VPC IP with automated backups/PITR, and GCS buckets with Uniform Bucket-Level Access and Public Access Prevention | — | [Cloud SQL Docs](https://cloud.google.com/sql/docs)<br>[Cloud Storage Docs](https://cloud.google.com/storage/docs) |
| `s14` | Workloads & Data | step | Deploy containerized service to Cloud Run (or hardened GCE) with dedicated Service Account, Direct VPC Egress, min/max instance caps, and Secret Manager env mounts | — | [Cloud Run Security](https://docs.cloud.google.com/run/docs/securing/security)<br>[Cloud Run Networking](https://docs.cloud.google.com/run/docs/configuring/networking-best-practices) |
| `s15` | Observability | step | Configure structured JSON logs to Cloud Logging, uptime checks and SLO alert policies in Cloud Monitoring, and stack-trace grouping in Error Reporting | — | [Cloud Observability](https://cloud.google.com/products/observability)<br>[Cloud Logging](https://cloud.google.com/logging/docs)<br>[Cloud Monitoring](https://cloud.google.com/monitoring/docs)<br>[Error Reporting](https://cloud.google.com/error-reporting/docs) |
| `s16` | Release Verification | step | Roll out new Cloud Run revision with 10% canary traffic split and inspect latency, 5xx error rates, DB connection counts, and real-time billing burn | — | [Cloud Run Cost Optimization](https://docs.cloud.google.com/run/docs/tips/services-cost-optimization) |
| `s17` | Triage & Rollback Gate | decision | Are error rates, latency SLOs, API quotas, and hourly spend within defined thresholds? | — | — |
| `s18` | Triage & Rollback Gate | step | Shift 100% of traffic to the verified revision and archive the deployment SHA and Terraform state snapshot | — | — |
| `s19` | Triage & Rollback Gate | step | Inspect Cloud Quotas console for exhausted regional CPU, IP, or API rate limits, throttle concurrency, and submit a targeted quota increase request | — | [Cloud Quotas Overview](https://cloud.google.com/docs/quotas/overview) |
| `s20` | Triage & Rollback Gate | goto | Go back to canary verification after quota adjustment (up to 3 rounds before shifting regions) | Loops back to `s16` | — |
| `s21` | Triage & Rollback Gate | step | Immediately route 100% traffic back to the previous stable Cloud Run revision, cap max-instances or pause runaway jobs, and inspect Cloud Logging traces | — | — |
| `s22` | Triage & Rollback Gate | goto | Go back to workload configuration after root-cause patch (up to 2 rounds before freezing deploys) | Loops back to `s14` | — |
| `s23` | Complete | end | GCP workload live in production with least-privilege IAM, private networking, Secret Manager, and billing/SLO guardrails | — | — |

---

## Related playbooks

- [[Core/apps-and-infra/how-to-supabase|How to Supabase (Local Dev to Production)]]
- [[Core/operational/app-release|Releasing an App (End-to-End Playbook)]]

[[Home|Back to all playbooks]]

Flow Builder source: `_Attachments/flows/how-to-gcp.flow.json`
