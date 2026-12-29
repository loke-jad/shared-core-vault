---
id: "marketing-campaign"
title: "Running a Successful Marketing Campaign"
type: "note"
status: "staged"
created: "2026-12-28"
updated: "2026-12-28"
source: "marketing-campaign.flow.json"
tags: ["playbook", "operational"]
confidence: "medium"
reviewed_by: ""
---

# Running a Successful Marketing Campaign

## Flowchart

```mermaid
flowchart TD
  n0["s1: New product launch, major release, or growth campaign initiated"]
  n1["s2: Define target ICP, competitive alternatives, unique value, and single primary conversio..."]
  n2["s3: Draft positioning doc #amp; messaging hierarchy: 1-line hook, 3 proof pillars, and objectio..."]
  n3{"s4: Do #gt;=5 target ICP interviews validate the hook and value claim without confusion?"}
  n4["s5: Lock canonical messaging brief and channel-specific copy variants"]
  n5["s6: Rewrite value proposition using exact customer language and re-test with 3-5 prospects"]
  n6["s7: Go back to messaging hierarchy (up to 3 rounds)"]
  n7["s8: Build campaign infrastructure, proof assets, and distribution kits in parallel"]
  n8["s9: Standardize UTM taxonomy (source/medium/campaign/content) and instrument PostHog funnel..."]
  n9["s10: Ship conversion landing page with interactive demo, social proof, and Core Web Vitals g..."]
  n10["s11: Verify SPF/DKIM/DMARC email auth, warm sending domain, and assemble press/creator media..."]
  n11{"s12: Do end-to-end test clicks record clean UTMs, funnel events, and inbox delivery?"}
  n12["s13: Freeze campaign URLs, OG meta tags, and launch-day runbook with owner roster"]
  n13["s14: Debug dropped UTMs, redirect stripping, or DNS auth failures (https://posthog.com/docs/..."]
  n14["s15: Go back to infrastructure build and re-verify (up to 3 rounds)"]
  n15["s16: Seed pre-launch waitlist, beta champions, and partner/creator embargoes 7 days ahead (h..."]
  n16["s17: Execute sequenced launch-day wave across owned, community, and social channels"]
  n17["s18: Publish launch post, send segmented waitlist/newsletter emails, and activate in-app banner"]
  n18["s19: Post Show HN (substantive maker comment, no hype) and Product Hunt launch (https://news..."]
  n19["s20: Publish native short-video/thread demos, partner cross-posts, and small capped paid tes..."]
  n20["s21: Run live launch-day triage: reply to every technical comment within 15m, fix onboarding..."]
  n21["s22: Wait 48 hours to accumulate initial traffic, signup, and activation cohort signal"]
  n22{"s23: 48h Gate: Are landing conversion and Day-1 activation above baseline targets?"}
  n23["s24: Double down on top-converting channel/creative and publish follow-up customer proof (ht..."]
  n24["s25: Pause underperforming spend, inspect drop-off step (hero vs signup vs activation), and..."]
  n25["s26: Go back to 48h measurement window after landing/copy fix (up to 2 rounds)"]
  n26["s27: Wait 7 days to evaluate cohort retention, CAC payback, and channel quality"]
  n27{"s28: 7d/30d Gate: Does channel cohort meet retention #amp; unit-economics bar (D7/D30 retention,..."}
  n28["s29: Increase budget/cadence on winning channels and build programmatic/SEO evergreen pages..."]
  n29["s30: Go back to positioning #amp; messaging for next campaign sprint (up to 2 rounds)"]
  n30["s31: Sunset negative-ROI channel, archive creative learnings, and reallocate budget to organ..."]
  n31["s32: Capture compounding assets: turn top questions into docs/FAQ, publish post-mortem, and..."]
  n32["s33: Campaign closed with winning evergreen loops active"]
  n0 --> n1
  n1 --> n2
  n2 --> n3
  n3 --> n7
  n7 --> n11
  n11 --> n15
  n15 --> n16
  n16 --> n20
  n20 --> n21
  n21 --> n22
  n22 --> n26
  n26 --> n27
  n27 --> n31
  n31 --> n32
  n3 -->|"Validated"| n4
  n3 -->|"Unclear - sharpen copy"| n5
  n5 --> n6
  n7 -->|"Attribution & Funnel"| n8
  n7 -->|"Landing Page & Proof"| n9
  n7 -->|"Email & Creator Kit"| n10
  n11 -->|"Verified"| n12
  n11 -->|"Broken tracking or deliverability"| n13
  n13 --> n14
  n16 -->|"Owned (Email & Blog)"| n17
  n16 -->|"Communities (HN & PH)"| n18
  n16 -->|"Social & Partners"| n19
  n22 -->|"On target - continue"| n23
  n22 -->|"Below target - diagnose"| n24
  n24 --> n25
  n27 -->|"Scale winners"| n28
  n27 -->|"Iterate messaging/channel"| n29
  n27 -->|"Kill channel"| n30
  n6 -.-> n2
  n14 -.-> n7
  n25 -.-> n21
  n29 -.-> n2
```

## Steps

| Step | Type | Action | Next |
|---|---|---|---|
| `s1` | trigger | New product launch, major release, or growth campaign initiated [starts_by: manual] | s2 |
| `s2` | step | Define target ICP, competitive alternatives, unique value, and single primary conversion goal (https://review.firstround.com/Positioning-Your-Startup-is-Vital-Heres-How-to-Do-It-Right/) | s3 |
| `s3` | step | Draft positioning doc & messaging hierarchy: 1-line hook, 3 proof pillars, and objection map (https://review.firstround.com/positioning-playbook-for-ai-products/) | s4 |
| `s4` | decision | Do >=5 target ICP interviews validate the hook and value claim without confusion? [branches: ["Validated", "Unclear - sharpen copy"]] | s8, s5 (Validated), s6 (Unclear - sharpen copy) |
| `s5` | step | Lock canonical messaging brief and channel-specific copy variants [parent: s4; branch: 0] | - |
| `s6` | step | Rewrite value proposition using exact customer language and re-test with 3-5 prospects [parent: s4; branch: 1] | s7 |
| `s7` | goto | Go back to messaging hierarchy (up to 3 rounds) [parent: s4; branch: 1; goto: s3] | s3 (loop) |
| `s8` | parallel | Build campaign infrastructure, proof assets, and distribution kits in parallel [branches: ["Attribution & Funnel", "Landing Page & Proof", "Email & Creator Kit"]; join: all] | s12, s9 (Attribution & Funnel), s10 (Landing Page & Proof), s11 (Email & Creator Kit) |
| `s9` | step | Standardize UTM taxonomy (source/medium/campaign/content) and instrument PostHog funnel + activation events (https://ga-dev-tools.google/campaign-url-builder/ \| https://posthog.com/docs/data/utm-segmentation) [parent: s8; branch: 0] | - |
| `s10` | step | Ship conversion landing page with interactive demo, social proof, and Core Web Vitals green (LCP <2.5s) (https://web.dev/articles/vitals) [parent: s8; branch: 1] | - |
| `s11` | step | Verify SPF/DKIM/DMARC email auth, warm sending domain, and assemble press/creator media kit (https://dmarc.org/overview/ \| https://www.cloudflare.com/learning/dns/dns-records/dns-spf-record/) [parent: s8; branch: 2] | - |
| `s12` | decision | Do end-to-end test clicks record clean UTMs, funnel events, and inbox delivery? [branches: ["Verified", "Broken tracking or deliverability"]] | s16, s13 (Verified), s14 (Broken tracking or deliverability) |
| `s13` | step | Freeze campaign URLs, OG meta tags, and launch-day runbook with owner roster [parent: s12; branch: 0] | - |
| `s14` | step | Debug dropped UTMs, redirect stripping, or DNS auth failures (https://posthog.com/docs/web-analytics/campaign-attribution-troubleshooting) [parent: s12; branch: 1] | s15 |
| `s15` | goto | Go back to infrastructure build and re-verify (up to 3 rounds) [parent: s12; branch: 1; goto: s8] | s8 (loop) |
| `s16` | step | Seed pre-launch waitlist, beta champions, and partner/creator embargoes 7 days ahead (https://review.firstround.com/how-to-launch-your-startup-out-of-stealth/) | s17 |
| `s17` | parallel | Execute sequenced launch-day wave across owned, community, and social channels [branches: ["Owned (Email & Blog)", "Communities (HN & PH)", "Social & Partners"]; join: all] | s21, s18 (Owned (Email & Blog)), s19 (Communities (HN & PH)), s20 (Social & Partners) |
| `s18` | step | Publish launch post, send segmented waitlist/newsletter emails, and activate in-app banner [parent: s17; branch: 0] | - |
| `s19` | step | Post Show HN (substantive maker comment, no hype) and Product Hunt launch (https://news.ycombinator.com/showhn.html \| https://www.producthunt.com/p/producthunt/the-new-product-hunt-launch-guide-is-live) [parent: s17; branch: 1] | - |
| `s20` | step | Publish native short-video/thread demos, partner cross-posts, and small capped paid tests (https://posthog.com/tutorials/performance-marketing) [parent: s17; branch: 2] | - |
| `s21` | step | Run live launch-day triage: reply to every technical comment within 15m, fix onboarding bugs, and log objections | s22 |
| `s22` | wait | Wait 48 hours to accumulate initial traffic, signup, and activation cohort signal [wait: {"amount": 48, "unit": "hours"}] | s23 |
| `s23` | decision | 48h Gate: Are landing conversion and Day-1 activation above baseline targets? [branches: ["On target - continue", "Below target - diagnose"]] | s27, s24 (On target - continue), s25 (Below target - diagnose) |
| `s24` | step | Double down on top-converting channel/creative and publish follow-up customer proof (https://posthog.com/docs/web-analytics/marketing-analytics) [parent: s23; branch: 0] | - |
| `s25` | step | Pause underperforming spend, inspect drop-off step (hero vs signup vs activation), and ship rapid landing/onboarding fix (https://posthog.com/product-engineers/activation-metrics) [parent: s23; branch: 1] | s26 |
| `s26` | goto | Go back to 48h measurement window after landing/copy fix (up to 2 rounds) [parent: s23; branch: 1; goto: s22] | s22 (loop) |
| `s27` | wait | Wait 7 days to evaluate cohort retention, CAC payback, and channel quality [wait: {"amount": 7, "unit": "days"}] | s28 |
| `s28` | decision | 7d/30d Gate: Does channel cohort meet retention & unit-economics bar (D7/D30 retention, CAC)? [branches: ["Scale winners", "Iterate messaging/channel", "Kill channel"]] | s32, s29 (Scale winners), s30 (Iterate messaging/channel), s31 (Kill channel) |
| `s29` | step | Increase budget/cadence on winning channels and build programmatic/SEO evergreen pages (https://posthog.com/docs/new-to-posthog/retention \| https://www.ycombinator.com/library/KT-consumer-startup-metrics) [parent: s28; branch: 0] | - |
| `s30` | goto | Go back to positioning & messaging for next campaign sprint (up to 2 rounds) [parent: s28; branch: 1; goto: s3] | s3 (loop) |
| `s31` | step | Sunset negative-ROI channel, archive creative learnings, and reallocate budget to organic/evergreen [parent: s28; branch: 2] | - |
| `s32` | step | Capture compounding assets: turn top questions into docs/FAQ, publish post-mortem, and feed objections back to product | s33 |
| `s33` | end | Campaign closed with winning evergreen loops active | - |

---

## Related playbooks

- [[Core/operational/app-release|Releasing an App (End-to-End Playbook)]]
- [[Core/operational/cross-surface-adaptation|Adapting an App Between Different Surfaces]]

[[Home|Back to all playbooks]]

Flow Builder source: `_Attachments/flows/marketing-campaign.flow.json`
