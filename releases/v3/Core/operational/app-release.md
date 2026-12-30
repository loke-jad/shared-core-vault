---
id: "app-release"
title: "Releasing an App (End-to-End Playbook)"
type: "note"
status: "staged"
created: "2026-12-28"
updated: "2026-12-28"
source: "app-release.flow.json"
tags: ["playbook", "operational"]
confidence: "medium"
reviewed_by: ""
---

# Releasing an App (End-to-End Playbook)

## Flowchart

```mermaid
flowchart TD
  n0["s1: Release candidate requested on main branch for target version (SemVer 2.0.0: https://se..."]
  n1["s2: Cut release branch, freeze scope, lock dependency hashes, and generate changelog + migr..."]
  n2["s3: Run pre-flight build, supply-chain security, and telemetry checks in parallel"]
  n3["s4: Produce reproducible builds, CycloneDX/SPDX SBOM, and SLSA provenance attestations (htt..."]
  n4["s5: Run SAST/DAST, secret scan, and OWASP MAS checks; verify zero critical CVEs (https://ch..."]
  n5["s6: Upload debug symbols/dSYMs/source maps and verify Sentry Release Health + crash/ANR bea..."]
  n6{"s7: Do all pre-flight builds, SBOM, security scans, and symbol uploads pass?"}
  n7["s8: Tag verified release candidate and archive immutable build artifacts with SHA-256 check..."]
  n8["s9: Patch failing tests, vulnerable dependencies, or missing symbols on the release branch"]
  n9["s10: Go back to pre-flight checks (up to 3 rounds before aborting release)"]
  n10["s11: Sign, notarize, and prepare platform compliance packages in parallel"]
  n11["s12: Code-sign with hardened runtime, notarize macOS binaries, and update PrivacyInfo.xcpriv..."]
  n12["s13: Sign AAB with Play App Signing, verify Play Integrity API, and update Data Safety decla..."]
  n13["s14: Sign desktop auto-update manifests (Electron/Sparkle) and stage immutable CDN/PWA bundl..."]
  n14["s15: Deploy to Internal #amp; Beta tracks (TestFlight + Play Closed Testing + Staging web) and r..."]
  n15["s16: Wait 24 hours to soak beta builds across real devices and OS versions"]
  n16{"s17: Does beta soak hit #gt;=99.5% crash-free sessions with zero P0/P1 blockers?"}
  n17["s18: Submit store binaries with demo credentials, release notes, and review checklist (https..."]
  n18["s19: Triage beta crashes/ANRs, cherry-pick fix, and increment build number"]
  n19["s20: Go back to pre-flight checks for new RC build (up to 3 rounds)"]
  n20{"s21: Did Apple App Review and Google Play review approve the release?"}
  n21["s22: Start staged rollout: Apple 7-day Phased Release (1%-#gt;100%) and Google Play 5%-#gt;20%-#gt;50..."]
  n22["s23: Address reviewer citation (metadata, privacy label, or binary fix) and appeal or resubm..."]
  n23["s24: Go back to beta #amp; store submission after fix (up to 2 rounds)"]
  n24["s25: Wait 24 hours at each rollout ring while monitoring Android Vitals, Sentry Release Heal..."]
  n25{"s26: Are crash rate #lt;1.09%, ANR #lt;0.47%, and error budget healthy at current rollout ring?"}
  n26["s27: Promote rollout to 100%, publish release notes, and archive live metrics snapshot (http..."]
  n27["s28: Halt staged rollout, flip server kill-switches, cut hotfix, and request Apple Expedited..."]
  n28["s29: Go back to pre-flight checks for hotfix build (up to 2 rounds)"]
  n29["s30: Run blameless post-release retro: log review friction, crash diffs, and update release..."]
  n30["s31: Release complete at 100% with post-release learnings captured"]
  n0 --> n1
  n1 --> n2
  n2 --> n6
  n6 --> n10
  n10 --> n14
  n14 --> n15
  n15 --> n16
  n16 --> n20
  n20 --> n24
  n24 --> n25
  n25 --> n29
  n29 --> n30
  n2 -->|"Build & SBOM"| n3
  n2 -->|"Security & Privacy"| n4
  n2 -->|"Telemetry & Perf"| n5
  n6 -->|"Pass"| n7
  n6 -->|"Fail (fix & retry)"| n8
  n8 --> n9
  n10 -->|"Apple iOS / macOS"| n11
  n10 -->|"Google Play Android"| n12
  n10 -->|"Web / Desktop"| n13
  n16 -->|"Yes - submit"| n17
  n16 -->|"No - fix regression"| n18
  n18 --> n19
  n20 -->|"Approved"| n21
  n20 -->|"Rejected"| n22
  n22 --> n23
  n25 -->|"Healthy - advance to 100%"| n26
  n25 -->|"Degraded - halt & hotfix"| n27
  n27 --> n28
  n9 -.-> n2
  n19 -.-> n2
  n23 -.-> n14
  n28 -.-> n2
```

## Steps

| Step | Type | Action | Next |
|---|---|---|---|
| `s1` | trigger | Release candidate requested on main branch for target version (SemVer 2.0.0: https://semver.org/) [starts_by: manual] | s2 |
| `s2` | step | Cut release branch, freeze scope, lock dependency hashes, and generate changelog + migration notes (https://semver.org/) | s3 |
| `s3` | parallel | Run pre-flight build, supply-chain security, and telemetry checks in parallel [branches: ["Build & SBOM", "Security & Privacy", "Telemetry & Perf"]; join: all] | s7, s4 (Build & SBOM), s5 (Security & Privacy), s6 (Telemetry & Perf) |
| `s4` | step | Produce reproducible builds, CycloneDX/SPDX SBOM, and SLSA provenance attestations (https://slsa.dev/spec/v1.0/ \| https://owasp.org/blog/2025/02/24/advisory-on-implementation-of-software-bill-of-materials-for-vulnerability-management.html) [parent: s3; branch: 0] | - |
| `s5` | step | Run SAST/DAST, secret scan, and OWASP MAS checks; verify zero critical CVEs (https://cheatsheetseries.owasp.org/cheatsheets/Mobile_Application_Security_Cheat_Sheet.html) [parent: s3; branch: 1] | - |
| `s6` | step | Upload debug symbols/dSYMs/source maps and verify Sentry Release Health + crash/ANR beacons (https://docs.sentry.io/product/releases/health/) [parent: s3; branch: 2] | - |
| `s7` | decision | Do all pre-flight builds, SBOM, security scans, and symbol uploads pass? [branches: ["Pass", "Fail (fix & retry)"]] | s11, s8 (Pass), s9 (Fail (fix & retry)) |
| `s8` | step | Tag verified release candidate and archive immutable build artifacts with SHA-256 checksums [parent: s7; branch: 0] | - |
| `s9` | step | Patch failing tests, vulnerable dependencies, or missing symbols on the release branch [parent: s7; branch: 1] | s10 |
| `s10` | goto | Go back to pre-flight checks (up to 3 rounds before aborting release) [parent: s7; branch: 1; goto: s3] | s3 (loop) |
| `s11` | parallel | Sign, notarize, and prepare platform compliance packages in parallel [branches: ["Apple iOS / macOS", "Google Play Android", "Web / Desktop"]; join: all] | s15, s12 (Apple iOS / macOS), s13 (Google Play Android), s14 (Web / Desktop) |
| `s12` | step | Code-sign with hardened runtime, notarize macOS binaries, and update PrivacyInfo.xcprivacy + App Privacy labels (https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution \| https://developer.apple.com/documentation/bundleresources/privacy-manifest-files) [parent: s11; branch: 0] | - |
| `s13` | step | Sign AAB with Play App Signing, verify Play Integrity API, and update Data Safety declarations (https://developer.android.com/privacy-and-security/declare-data-use \| https://developer.android.com/google/play/integrity/overview) [parent: s11; branch: 1] | - |
| `s14` | step | Sign desktop auto-update manifests (Electron/Sparkle) and stage immutable CDN/PWA bundles with rollback pointers (https://www.electronjs.org/docs/latest/tutorial/updates) [parent: s11; branch: 2] | - |
| `s15` | step | Deploy to Internal & Beta tracks (TestFlight + Play Closed Testing + Staging web) and run smoke tests (https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/ \| https://developer.android.com/distribute/best-practices/launch/test-tracks) | s16 |
| `s16` | wait | Wait 24 hours to soak beta builds across real devices and OS versions [wait: {"amount": 24, "unit": "hours"}] | s17 |
| `s17` | decision | Does beta soak hit >=99.5% crash-free sessions with zero P0/P1 blockers? [branches: ["Yes - submit", "No - fix regression"]] | s21, s18 (Yes - submit), s19 (No - fix regression) |
| `s18` | step | Submit store binaries with demo credentials, release notes, and review checklist (https://developer.apple.com/app-store/review/guidelines/ \| https://developer.android.com/distribute/console) [parent: s17; branch: 0] | - |
| `s19` | step | Triage beta crashes/ANRs, cherry-pick fix, and increment build number [parent: s17; branch: 1] | s20 |
| `s20` | goto | Go back to pre-flight checks for new RC build (up to 3 rounds) [parent: s17; branch: 1; goto: s3] | s3 (loop) |
| `s21` | decision | Did Apple App Review and Google Play review approve the release? [branches: ["Approved", "Rejected"]] | s25, s22 (Approved), s23 (Rejected) |
| `s22` | step | Start staged rollout: Apple 7-day Phased Release (1%->100%) and Google Play 5%->20%->50%->100% (https://developer.apple.com/help/app-store-connect/update-your-app/release-a-version-update-in-phases/) [parent: s21; branch: 0] | - |
| `s23` | step | Address reviewer citation (metadata, privacy label, or binary fix) and appeal or resubmit (https://developer.apple.com/app-store/user-privacy-and-data-use/) [parent: s21; branch: 1] | s24 |
| `s24` | goto | Go back to beta & store submission after fix (up to 2 rounds) [parent: s21; branch: 1; goto: s15] | s15 (loop) |
| `s25` | wait | Wait 24 hours at each rollout ring while monitoring Android Vitals, Sentry Release Health, and SRE error budget [wait: {"amount": 24, "unit": "hours"}] | s26 |
| `s26` | decision | Are crash rate <1.09%, ANR <0.47%, and error budget healthy at current rollout ring? [branches: ["Healthy - advance to 100%", "Degraded - halt & hotfix"]] | s30, s27 (Healthy - advance to 100%), s28 (Degraded - halt & hotfix) |
| `s27` | step | Promote rollout to 100%, publish release notes, and archive live metrics snapshot (https://developer.android.com/google/play/vitals/crash \| https://sre.google/workbook/error-budget-policy/) [parent: s26; branch: 0] | - |
| `s28` | step | Halt staged rollout, flip server kill-switches, cut hotfix, and request Apple Expedited Review if critical (https://developer.apple.com/help/app-review/after-submitting-for-review/request-expedited-review/) [parent: s26; branch: 1] | s29 |
| `s29` | goto | Go back to pre-flight checks for hotfix build (up to 2 rounds) [parent: s26; branch: 1; goto: s3] | s3 (loop) |
| `s30` | step | Run blameless post-release retro: log review friction, crash diffs, and update release checklist (https://sre.google/sre-book/postmortem-culture/) | s31 |
| `s31` | end | Release complete at 100% with post-release learnings captured | - |

---

## Related playbooks

- [[Core/apps-and-infra/how-to-gcp|How to GCP (Hierarchy, IAM, VPC, Workloads & Ops)]]
- [[Core/apps-and-infra/how-to-supabase|How to Supabase (Local Dev to Production)]]
- [[Core/operational/marketing-campaign|Running a Successful Marketing Campaign]]
- [[Core/operational/cross-surface-adaptation|Adapting an App Between Different Surfaces]]

[[Home|Back to all playbooks]]

Flow Builder source: `_Attachments/flows/app-release.flow.json`
