---
id: "cross-surface-adaptation"
title: "Adapting an App Between Different Surfaces"
type: "note"
status: "staged"
created: "2026-12-28"
updated: "2026-12-28"
source: "cross-surface-adaptation.flow.json"
tags: ["playbook", "operational"]
confidence: "medium"
reviewed_by: ""
---

# Adapting an App Between Different Surfaces

## Flowchart

```mermaid
flowchart TD
  n0["s1: Expansion to a new client surface requested (Web, iOS, Android, Desktop, CLI, or Extens..."]
  n1["s2: Audit Jobs-to-be-Done per surface: classify flows as Core-Parity, Surface-Native, or De..."]
  n2["s3: Define architecture boundary: extract platform-agnostic domain logic, schema, and sync..."]
  n3{"s4: Are domain contracts, API versioning, and offline conflict rules cleanly separated from..."}
  n4["s5: Freeze shared state schema, typed API/SDK contracts, and golden cross-surface test fixt..."]
  n5["s6: Extract business rules, validation, and local cache adapters out of view components int..."]
  n6["s7: Go back to architecture boundary check (up to 3 rounds)"]
  n7["s8: Adapt layout, navigation, and input ergonomics per target surface in parallel"]
  n8["s9: Map responsive breakpoints #amp; canonical layouts: bottom tabs (mobile), nav rail (tablet)..."]
  n9["s10: Implement native inputs: #gt;=44pt touch targets #amp; swipe gestures on mobile; hover, right-..."]
  n10["s11: Align semantic tokens (spacing, typography, dark/light, dynamic type) with Apple HIG #amp;..."]
  n11["s12: Wire native platform capabilities, deep linking, and offline resilience in parallel"]
  n12["s13: Configure Apple Universal Links (AASA), Android App Links (assetlinks.json), and canoni..."]
  n13["s14: Implement local-first queue, Service Worker caching (PWA), background sync, and gracefu..."]
  n14["s15: Wire progressive permission prompts, Push API/APNs/FCM, Web App Manifest, and native Sh..."]
  n15["s16: Run accessibility #amp; inclusion parity audit: WCAG 2.2 AA contrast, focus order, VoiceOve..."]
  n16{"s17: Does every core user journey pass WCAG 2.2 AA and native screen-reader/keyboard navigat..."}
  n17["s18: Lock accessibility regression tests into CI across all target surfaces"]
  n18["s19: Fix missing ARIA/accessibility labels, focus traps, touch-target sizes, or gesture-only..."]
  n19["s20: Go back to accessibility parity audit (up to 3 rounds)"]
  n20["s21: Execute cross-surface QA matrix: real devices, viewports, offline-#gt;online sync, deep-li..."]
  n21{"s22: Does cross-surface state stay consistent with zero link breakage or layout overflow?"}
  n22["s23: Sign off surface readiness with compatibility matrix (min OS, browser, API schema version)"]
  n23["s24: Resolve AASA/assetlinks caching, schema skew, or responsive layout defects (https://m3...."]
  n24["s25: Go back to cross-surface QA matrix (up to 3 rounds)"]
  n25["s26: Coordinate multi-surface release: deploy backward-compatible backend first, then store..."]
  n26["s27: Wait 48 hours to compare per-surface crash rates, task completion, and handoff funnels"]
  n27{"s28: Are per-surface engagement, performance, and sync error rates within target bounds?"}
  n28["s29: Graduate new surface to GA and add it to the shared CI/CD and design-system governance..."]
  n29["s30: Gate degraded surface feature via remote flag, patch surface-specific bug, and re-verif..."]
  n30["s31: Go back to cross-surface QA matrix for targeted fix (up to 2 rounds)"]
  n31["s32: Multi-surface adaptation live with unified core and native UX parity"]
  n0 --> n1
  n1 --> n2
  n2 --> n3
  n3 --> n7
  n7 --> n11
  n11 --> n15
  n15 --> n16
  n16 --> n20
  n20 --> n21
  n21 --> n25
  n25 --> n26
  n26 --> n27
  n27 --> n31
  n3 -->|"Clean separation"| n4
  n3 -->|"Coupled - refactor core"| n5
  n5 --> n6
  n7 -->|"Layout & Navigation"| n8
  n7 -->|"Input Modalities"| n9
  n7 -->|"Design System Tokens"| n10
  n11 -->|"Deep & Universal Links"| n12
  n11 -->|"Offline & Sync"| n13
  n11 -->|"Notifications & Share"| n14
  n16 -->|"Passes parity"| n17
  n16 -->|"Accessibility gaps found"| n18
  n18 --> n19
  n21 -->|"Consistent"| n22
  n21 -->|"Sync or link regressions"| n23
  n23 --> n24
  n27 -->|"Healthy across surfaces"| n28
  n27 -->|"Surface-specific anomaly"| n29
  n29 --> n30
  n6 -.-> n2
  n19 -.-> n15
  n24 -.-> n20
  n30 -.-> n20
```

## Steps

| Step | Type | Action | Next |
|---|---|---|---|
| `s1` | trigger | Expansion to a new client surface requested (Web, iOS, Android, Desktop, CLI, or Extension) [starts_by: manual] | s2 |
| `s2` | step | Audit Jobs-to-be-Done per surface: classify flows as Core-Parity, Surface-Native, or Deliberately-Omitted (avoid blind 1:1 port) | s3 |
| `s3` | step | Define architecture boundary: extract platform-agnostic domain logic, schema, and sync engine into shared core; keep UI shell native | s4 |
| `s4` | decision | Are domain contracts, API versioning, and offline conflict rules cleanly separated from UI? [branches: ["Clean separation", "Coupled - refactor core"]] | s8, s5 (Clean separation), s6 (Coupled - refactor core) |
| `s5` | step | Freeze shared state schema, typed API/SDK contracts, and golden cross-surface test fixtures [parent: s4; branch: 0] | - |
| `s6` | step | Extract business rules, validation, and local cache adapters out of view components into shared package [parent: s4; branch: 1] | s7 |
| `s7` | goto | Go back to architecture boundary check (up to 3 rounds) [parent: s4; branch: 1; goto: s3] | s3 (loop) |
| `s8` | parallel | Adapt layout, navigation, and input ergonomics per target surface in parallel [branches: ["Layout & Navigation", "Input Modalities", "Design System Tokens"]; join: all] | s12, s9 (Layout & Navigation), s10 (Input Modalities), s11 (Design System Tokens) |
| `s9` | step | Map responsive breakpoints & canonical layouts: bottom tabs (mobile), nav rail (tablet), split/multi-window (desktop) (https://m3.material.io/foundations/layout/canonical-layouts \| https://developer.apple.com/design/human-interface-guidelines/windows) [parent: s8; branch: 0] | - |
| `s10` | step | Implement native inputs: >=44pt touch targets & swipe gestures on mobile; hover, right-click, and full keyboard shortcuts on desktop (https://developer.apple.com/design/human-interface-guidelines/inputs \| https://developer.apple.com/design/human-interface-guidelines/keyboards) [parent: s8; branch: 1] | - |
| `s11` | step | Align semantic tokens (spacing, typography, dark/light, dynamic type) with Apple HIG & Material 3 (https://developer.apple.com/design/human-interface-guidelines/layout \| https://m3.material.io/foundations/layout/applying-layout) [parent: s8; branch: 2] | - |
| `s12` | parallel | Wire native platform capabilities, deep linking, and offline resilience in parallel [branches: ["Deep & Universal Links", "Offline & Sync", "Notifications & Share"]; join: all] | s16, s13 (Deep & Universal Links), s14 (Offline & Sync), s15 (Notifications & Share) |
| `s13` | step | Configure Apple Universal Links (AASA), Android App Links (assetlinks.json), and canonical web fallback URLs (https://developer.apple.com/ios/universal-links/ \| https://developer.android.com/training/app-links/about) [parent: s12; branch: 0] | - |
| `s14` | step | Implement local-first queue, Service Worker caching (PWA), background sync, and graceful degraded states (https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API \| https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation) [parent: s12; branch: 1] | - |
| `s15` | step | Wire progressive permission prompts, Push API/APNs/FCM, Web App Manifest, and native Share Sheets (https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest \| https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Share_data_between_apps \| https://developer.mozilla.org/en-US/docs/Web/API/Push_API) [parent: s12; branch: 2] | - |
| `s16` | step | Run accessibility & inclusion parity audit: WCAG 2.2 AA contrast, focus order, VoiceOver/TalkBack, reduced motion, and 200% text scaling (https://www.w3.org/TR/WCAG22/ \| https://developer.apple.com/design/human-interface-guidelines/accessibility) | s17 |
| `s17` | decision | Does every core user journey pass WCAG 2.2 AA and native screen-reader/keyboard navigation? [branches: ["Passes parity", "Accessibility gaps found"]] | s21, s18 (Passes parity), s19 (Accessibility gaps found) |
| `s18` | step | Lock accessibility regression tests into CI across all target surfaces [parent: s17; branch: 0] | - |
| `s19` | step | Fix missing ARIA/accessibility labels, focus traps, touch-target sizes, or gesture-only actions (https://developer.apple.com/design/human-interface-guidelines/gestures) [parent: s17; branch: 1] | s20 |
| `s20` | goto | Go back to accessibility parity audit (up to 3 rounds) [parent: s17; branch: 1; goto: s16] | s16 (loop) |
| `s21` | step | Execute cross-surface QA matrix: real devices, viewports, offline->online sync, deep-link handoffs, and state continuity across surfaces (https://developer.apple.com/documentation/technotes/tn3155-debugging-universal-links) | s22 |
| `s22` | decision | Does cross-surface state stay consistent with zero link breakage or layout overflow? [branches: ["Consistent", "Sync or link regressions"]] | s26, s23 (Consistent), s24 (Sync or link regressions) |
| `s23` | step | Sign off surface readiness with compatibility matrix (min OS, browser, API schema version) [parent: s22; branch: 0] | - |
| `s24` | step | Resolve AASA/assetlinks caching, schema skew, or responsive layout defects (https://m3.material.io/components/navigation-rail/guidelines) [parent: s22; branch: 1] | s25 |
| `s25` | goto | Go back to cross-surface QA matrix (up to 3 rounds) [parent: s22; branch: 1; goto: s21] | s21 (loop) |
| `s26` | step | Coordinate multi-surface release: deploy backward-compatible backend first, then store binaries, then feature-flag activation across surfaces | s27 |
| `s27` | wait | Wait 48 hours to compare per-surface crash rates, task completion, and handoff funnels [wait: {"amount": 48, "unit": "hours"}] | s28 |
| `s28` | decision | Are per-surface engagement, performance, and sync error rates within target bounds? [branches: ["Healthy across surfaces", "Surface-specific anomaly"]] | s32, s29 (Healthy across surfaces), s30 (Surface-specific anomaly) |
| `s29` | step | Graduate new surface to GA and add it to the shared CI/CD and design-system governance cadence [parent: s28; branch: 0] | - |
| `s30` | step | Gate degraded surface feature via remote flag, patch surface-specific bug, and re-verify handoffs [parent: s28; branch: 1] | s31 |
| `s31` | goto | Go back to cross-surface QA matrix for targeted fix (up to 2 rounds) [parent: s28; branch: 1; goto: s21] | s21 (loop) |
| `s32` | end | Multi-surface adaptation live with unified core and native UX parity | - |

---

## Related playbooks

- [[Core/operational/app-release|Releasing an App (End-to-End Playbook)]]
- [[Core/operational/marketing-campaign|Running a Successful Marketing Campaign]]

[[Home|Back to all playbooks]]

Flow Builder source: `_Attachments/flows/cross-surface-adaptation.flow.json`
