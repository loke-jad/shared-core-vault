---
id: "modern-web-app-design"
title: "Modern Web & App Design (PWA and Web App, Research to Launch)"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "modern-web-app-design.flow.json"
tags: ["playbook", "design"]
confidence: "medium"
reviewed_by: ""
---

# Modern Web & App Design Playbook (PWA and Web App, Research to Launch)

> **Researched December 29, 2026 (PT).** A granular, start-to-finish guide for designing and launching a modern web app or progressive web app: choosing the delivery model, applying current platform guidelines, running the design process, setting performance budgets, and shipping to the web and app stores. Self-hosted and open-source options are listed next to hosted ones.

---

## 1. End-to-End Flowchart (55 Nodes)

```mermaid
flowchart TD
  s1(["s1: Start a modern web app or PWA project: write a one-paragraph brief with the core user j..."])
  s2["s2: P1 Discovery: interview 5-8 target users, review 3 competing products, and list the top..."]
  s3{"s3: Which delivery model do the requirements demand: offline use, install, push, device har..."}
  s4["s4: Build a responsive web app with no install requirement; still apply the performance, ac..."]
  s5["s5: Build an installable PWA: one HTTPS codebase, Web App Manifest, service worker, offline..."]
  s6["s6: Wrap the web app in a cross-platform shell when stores or native APIs are required: Cap..."]
  s7["s7: Build native apps only when the product needs deep platform APIs, heavy graphics or pla..."]
  s8["s8: P2 Platform baseline: list the browser and OS versions you support, then adopt Baseline..."]
  s9["s9: P2 Information architecture: map content and navigation (sitemap, URL scheme, deep link..."]
  s10{"s10: Which design tool fits the team: a self-hosted open-source tool, or a hosted collaborat..."}
  s11["s11: Prototype in Penpot, which is open source (MPL-2.0) and can be self-hosted with Docker;..."]
  s12["s12: Prototype in Figma with shared libraries, components and Dev Mode for inspecting specs,..."]
  s13["s13: P3 Design tokens: define color, type, spacing, radius, elevation and motion as tokens i..."]
  s14[["s14: P3 Design the foundations in parallel: visual system, adaptive layout, and inclusive de..."]]
  s15["s15: Visual system: pick a platform design language where it helps (Material 3 on Android, A..."]
  s16["s16: Theme: build light and dark palettes from tokens, honor prefers-color-scheme, set color..."]
  s17["s17: Layout: design mobile-first with fluid grids, and use container queries so components a..."]
  s18["s18: Respect prefers-reduced-motion, keep touch targets large, and design hover, focus, acti..."]
  s19["s19: Accessibility: design to WCAG 2.2 AA, including visible focus not hidden by sticky UI, ..."]
  s20["s20: Internationalization: externalize all strings, plan for text expansion and right-to-lef..."]
  s21["s21: P3 High-fidelity prototype: build clickable flows for the top tasks with real copy, and..."]
  s22["s22: P4 Usability test: run moderated sessions with 5 representative users per round on the ..."]
  s23{"s23: Did every critical task reach at least 80% unassisted completion with no severity-1 usa..."}
  s24["s24: Revise the prototype for the failed tasks, re-test with new participants; limit to 3 de..."]
  s25[/"s25: Go back to usability testing after the revision, up to 3 rounds"/]
  s26["s26: Lock the design: freeze tokens, components and flows, and write the handoff package (sp..."]
  s27["s27: P4 Handoff: publish the component library (e.g. in Storybook) with tokens as CSS custom..."]
  s28["s28: P5 Performance budgets: set limits before coding, e.g. LCP <= 2.5 s, INP <= 200 ms, CLS..."]
  s29{"s29: Is the product a PWA or does it need offline support, install or push?"}
  s30["s30: Manifest: provide name, short_name, start_url, display standalone, theme and background..."]
  s31["s31: Service worker: precache the app shell, choose per-route caching (cache-first for stati..."]
  s32["s32: Install: serve over HTTPS, meet installability criteria, and show a custom install prom..."]
  s33["s33: Push and notifications: ask permission only in context after a user action, explain the..."]
  s34["s34: Standard web app: skip the service worker unless caching is needed; still add a manifes..."]
  s35[["s35: P5 Build cross-cutting requirements in parallel"]]
  s36["s36: Security headers: HTTPS with HSTS, a strict Content-Security-Policy, frame-ancestors, R..."]
  s37["s37: Privacy: collect the minimum data, self-host fonts and scripts, avoid third-party track..."]
  s38["s38: Authentication: offer passkeys (WebAuthn) as the primary sign-in with password or email..."]
  s39["s39: Analytics: choose a privacy-friendly tool, self-hosted where possible: Umami (MIT) or P..."]
  s40["s40: P6 Quality audit: run Lighthouse and axe on key routes, test keyboard-only and screen-r..."]
  s41{"s41: Do all key routes meet the performance budgets and WCAG 2.2 AA checks?"}
  s42["s42: Fix the largest offenders first (render-blocking resources, long tasks over 50 ms that ..."]
  s43[/"s43: Go back to the quality audit after fixes, up to 4 rounds"/]
  s44["s44: Tag the release candidate and run Lighthouse CI in the pipeline so budgets fail the bui..."]
  s45["s45: P7 Launch: deploy behind HTTPS, verify manifest, service worker update path and securit..."]
  s46{"s46: Should the PWA also be listed in app stores?"}
  s47["s47: Package for Google Play as a Trusted Web Activity with Bubblewrap or PWABuilder, and pu..."]
  s48["s48: Package for the Microsoft Store with PWABuilder, which generates the store package from..."]
  s49["s49: Distribute by URL only: make install instructions discoverable in the UI for browsers t..."]
  s50["s50: Wait 14 days to collect field Core Web Vitals, install and retention data, and user fee..."]
  s51{"s51: Do field data and feedback show the goals in the brief are met without new severity-1 i..."}
  s52["s52: Prioritize fixes from field data and feedback, ship them through the same audit gate; l..."]
  s53[/"s53: Go back to the quality audit for the next iteration, up to 3 iterations"/]
  s54["s54: Move to steady state: monitor vitals and errors, review dependencies and Baseline statu..."]
  s55(["s55: Modern web app or PWA designed, tested, launched and monitored against its budgets"])
  s1 --> s2
  s2 --> s3
  s3 -->|"Web app (site)"| s4
  s3 -->|"Installable PWA"| s5
  s3 -->|"Cross-platform shell"| s6
  s3 -->|"Native apps"| s7
  s4 --> s8
  s5 --> s8
  s6 --> s8
  s7 --> s8
  s8 --> s9
  s9 --> s10
  s10 -->|"Penpot (self-hostable)"| s11
  s10 -->|"Figma (hosted)"| s12
  s11 --> s13
  s12 --> s13
  s13 --> s14
  s15 --> s16
  s14 -->|"Visual system & theme"| s15
  s17 --> s18
  s14 -->|"Responsive layout"| s17
  s19 --> s20
  s14 -->|"Accessibility & i18n"| s19
  s16 --> s21
  s18 --> s21
  s20 --> s21
  s21 --> s22
  s22 --> s23
  s24 --> s25
  s23 -->|"No: revise design"| s24
  s23 -->|"Yes: lock design"| s26
  s26 --> s27
  s27 --> s28
  s28 --> s29
  s30 --> s31
  s31 --> s32
  s32 --> s33
  s29 -->|"Yes: PWA features"| s30
  s29 -->|"No: standard web app"| s34
  s33 --> s35
  s34 --> s35
  s36 --> s37
  s35 -->|"Security & privacy"| s36
  s35 -->|"Authentication"| s38
  s35 -->|"Analytics"| s39
  s37 --> s40
  s38 --> s40
  s39 --> s40
  s40 --> s41
  s42 --> s43
  s41 -->|"No: fix and re-audit"| s42
  s41 -->|"Yes: release candidate"| s44
  s44 --> s45
  s45 --> s46
  s46 -->|"Google Play (TWA)"| s47
  s46 -->|"Microsoft Store"| s48
  s46 -->|"No stores"| s49
  s47 --> s50
  s48 --> s50
  s49 --> s50
  s50 --> s51
  s52 --> s53
  s51 -->|"No: iterate"| s52
  s51 -->|"Yes: steady state"| s54
  s54 --> s55
  s25 -.->|loop| s22
  s43 -.->|loop| s40
  s53 -.->|loop| s40
```

---

## 2. Web App vs PWA vs Cross-Platform vs Native

| Option | Choose it when | You give up | Notes |
|---|---|---|---|
| **Responsive web app** | Content, dashboards and tools reached by link; no offline or install need | Home-screen install, offline by default, push on some platforms | Lowest cost; still apply every baseline below |
| **Installable PWA** | You want one codebase that installs from the browser, works offline, and can send push | Some native APIs and store visibility unless packaged | Needs HTTPS, a Web App Manifest and a service worker ([Learn PWA](https://web.dev/learn/pwa/welcome)) |
| **Cross-platform shell** | You need app stores or native APIs but want to reuse web code | Some native polish; extra build tooling | [Capacitor](https://capacitorjs.com/) for web-first apps, [Tauri](https://tauri.app/) for desktop, [React Native](https://reactnative.dev/) or [Flutter](https://flutter.dev/) for native UI |
| **Native apps** | Deep hardware access, heavy graphics, or platform-specific UX is core | One codebase; linkability | Keep a web version for sharing and search |

**Rule of thumb:** start with the web. Add PWA features when users benefit from install, offline or push. Wrap or go native only for a requirement the web cannot meet.

---

## 3. Current Guidelines Checklist

| Area | What to do | Source |
|---|---|---|
| **Baseline** | Use Baseline Widely available features by default; document fallbacks for Newly available ones | [web.dev Baseline](https://web.dev/baseline) |
| **Manifest** | name, short_name, start_url, display, theme/background colors, 192 and 512 px icons incl. maskable | [MDN Manifest](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest) |
| **Service worker & offline** | Precache app shell, per-route caching strategy, offline fallback, versioned caches | [MDN Service Worker API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API) |
| **Installability** | HTTPS plus manifest; prompt in context after the user sees value | [Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable) |
| **Core Web Vitals** | LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1 at the 75th percentile | [Web Vitals](https://web.dev/articles/vitals), [Optimize INP](https://web.dev/articles/optimize-inp) |
| **Accessibility** | WCAG 2.2 AA, including focus not obscured, target size minimum, accessible authentication | [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [What's new in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) |
| **Platform design languages** | Material 3 (Android), Apple HIG (Apple platforms), Fluent 2 (Windows) where the app should feel native | [Material 3](https://m3.material.io/), [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/), [Fluent 2](https://fluent2.microsoft.design/) |
| **Responsive & container queries** | Mobile-first fluid layout; components respond to their container | [MDN container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/@container) |
| **Dark mode** | Token-based light/dark palettes, prefers-color-scheme, color-scheme, manual override | [prefers-color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme) |
| **Design tokens** | Portable token files in the DTCG format, primitive and semantic layers | [DTCG format 2025.10](https://www.designtokens.org/TR/2025.10/format/) |
| **i18n** | Externalized strings, RTL support, Intl formatting | [W3C Internationalization](https://www.w3.org/International/) |
| **Security headers** | HSTS, CSP, frame-ancestors, Referrer-Policy, Permissions-Policy, nosniff | [OWASP Secure Headers](https://owasp.org/www-project-secure-headers/) |
| **Passkeys** | WebAuthn passkeys first, fallback and recovery paths | [passkeys.dev](https://passkeys.dev/), [MDN WebAuthn](https://developer.mozilla.org/en-US/docs/Web/API/Web_Authentication_API) |
| **Push etiquette** | Ask in context, explain value, let users choose types, low frequency | [MDN Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) |

---

## 4. Design Process and Handoff

1. **Research:** 5-8 user interviews, 3 competitor reviews, jobs-to-be-done statements.
2. **Information architecture:** sitemap, URL scheme, deep links, navigation model.
3. **Wireframes:** low fidelity for the top 3 tasks on mobile and desktop.
4. **Prototype:** [Penpot](https://penpot.app/) (open source, self-hostable) or [Figma](https://www.figma.com/) (hosted).
5. **Usability testing:** 5 representative users per round, task scenarios, severity-rated findings ([NN/g](https://www.nngroup.com/articles/usability-testing-101/)). Loop up to 3 rounds.
6. **Handoff:** tokens as CSS custom properties, component library in [Storybook](https://storybook.js.org/), states and accessibility notes.

---

## 5. Performance, Analytics, Launch and Stores

- **Budgets before code:** set Core Web Vitals targets and per-route weight caps ([Performance budgets 101](https://web.dev/articles/performance-budgets-101)); enforce them with [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci).
- **Privacy-friendly analytics:** [Umami](https://github.com/umami-software/umami) (MIT), [Plausible](https://plausible.io/docs/self-hosting) (AGPL-3.0 Community Edition), or [Matomo on-premise](https://matomo.org/faq/on-premise/installing-matomo/).
- **Google Play:** package as a Trusted Web Activity with [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) or PWABuilder, and publish Digital Asset Links ([TWA overview](https://developer.chrome.com/docs/android/trusted-web-activity)).
- **Microsoft Store:** package with [PWABuilder](https://www.pwabuilder.com/).
- **After launch:** wait for field data (about 14 days), compare against the brief, iterate through the same audit gate.

### Notable recommendations

- Decide web vs PWA vs native from requirements (offline, install, push, hardware, stores), not fashion; start on the web.
- Put design tokens and WCAG 2.2 AA into the design phase, so accessibility and dark mode are not retrofits.
- Set performance budgets, including INP, before coding, and enforce them in CI.
- Ask for notification and install permission only in context, after the user has seen value.
- Prefer self-hosted analytics (Umami, Plausible, Matomo) and passkeys for sign-in.

---

## 6. Complete 55-Node Step-by-Step Playbook Reference

| ID | Type | Where | Step |
|---|---|---|---|
| s1 | trigger | main line | Start a modern web app or PWA project: write a one-paragraph brief with the core user jobs, target audience, devices, locales, business goal and deadline ([https://web.dev/learn/pwa/welcome](https://web.dev/learn/pwa/welcome)) |
| s2 | step | main line | P1 Discovery: interview 5-8 target users, review 3 competing products, and list the top tasks with their pain points; record findings as jobs-to-be-done statements |
| s3 | decision | main line | Which delivery model do the requirements demand: offline use, install, push, device hardware, app stores, or one shared codebase? |
| s4 | step | s3 → Web app (site) | Build a responsive web app with no install requirement; still apply the performance, accessibility and security baselines below ([https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)) |
| s5 | step | s3 → Installable PWA | Build an installable PWA: one HTTPS codebase, Web App Manifest, service worker, offline fallback and optional push; works in the browser and installs from it ([https://web.dev/learn/pwa/installation](https://web.dev/learn/pwa/installation)) |
| s6 | step | s3 → Cross-platform shell | Wrap the web app in a cross-platform shell when stores or native APIs are required: Capacitor for web-first apps, Tauri for desktop, React Native or Flutter when native UI is required ([https://capacitorjs.com/](https://capacitorjs.com/)) |
| s7 | step | s3 → Native apps | Build native apps only when the product needs deep platform APIs, heavy graphics or platform-specific UX; keep the web app as the shareable, linkable entry point ([https://developer.apple.com/design/human-interface-guidelines/](https://developer.apple.com/design/human-interface-guidelines/)) |
| s8 | step | main line | P2 Platform baseline: list the browser and OS versions you support, then adopt Baseline Widely available features by default and document any Newly available feature with its fallback ([https://web.dev/baseline](https://web.dev/baseline)) |
| s9 | step | main line | P2 Information architecture: map content and navigation (sitemap, URL scheme, deep links), then sketch low-fidelity wireframes for the top 3 user tasks on mobile and desktop |
| s10 | decision | main line | Which design tool fits the team: a self-hosted open-source tool, or a hosted collaborative tool? |
| s11 | step | s10 → Penpot (self-hostable) | Prototype in Penpot, which is open source (MPL-2.0) and can be self-hosted with Docker; use its design tokens and CSS-native layouts for handoff ([https://penpot.app/](https://penpot.app/)) |
| s12 | step | s10 → Figma (hosted) | Prototype in Figma with shared libraries, components and Dev Mode for inspecting specs, measurements and assets during handoff ([https://www.figma.com/](https://www.figma.com/)) |
| s13 | step | main line | P3 Design tokens: define color, type, spacing, radius, elevation and motion as tokens in the Design Tokens Community Group format, with semantic names (e.g. color.surface.default) layered over raw values ([https://www.designtokens.org/TR/2025.10/format/](https://www.designtokens.org/TR/2025.10/format/)) |
| s14 | parallel | main line | P3 Design the foundations in parallel: visual system, adaptive layout, and inclusive defaults |
| s15 | step | s14 → Visual system & theme | Visual system: pick a platform design language where it helps (Material 3 on Android, Apple HIG on iOS/macOS, Fluent 2 on Windows) and define type scale, iconography and component states ([https://m3.material.io/](https://m3.material.io/)) |
| s16 | step | s14 → Visual system & theme | Theme: build light and dark palettes from tokens, honor prefers-color-scheme, set color-scheme so form controls match, and offer a manual override saved per user ([https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)) |
| s17 | step | s14 → Responsive layout | Layout: design mobile-first with fluid grids, and use container queries so components adapt to their container, not only the viewport ([https://developer.mozilla.org/en-US/docs/Web/CSS/@container](https://developer.mozilla.org/en-US/docs/Web/CSS/@container)) |
| s18 | step | s14 → Responsive layout | Respect prefers-reduced-motion, keep touch targets large, and design hover, focus, active, disabled, loading, empty and error states for every component ([https://web.dev/articles/prefers-reduced-motion](https://web.dev/articles/prefers-reduced-motion)) |
| s19 | step | s14 → Accessibility & i18n | Accessibility: design to WCAG 2.2 AA, including visible focus not hidden by sticky UI, 24x24 CSS px minimum target size, and accessible authentication ([https://www.w3.org/TR/WCAG22/](https://www.w3.org/TR/WCAG22/)) |
| s20 | step | s14 → Accessibility & i18n | Internationalization: externalize all strings, plan for text expansion and right-to-left layouts, and format dates, numbers and plurals with the Intl APIs ([https://www.w3.org/International/](https://www.w3.org/International/)) |
| s21 | step | main line | P3 High-fidelity prototype: build clickable flows for the top tasks with real copy, and include loading, empty, offline and error states |
| s22 | step | main line | P4 Usability test: run moderated sessions with 5 representative users per round on the prototype, using task scenarios and think-aloud; log every failure with severity ([https://www.nngroup.com/articles/usability-testing-101/](https://www.nngroup.com/articles/usability-testing-101/)) |
| s23 | decision | main line | Did every critical task reach at least 80% unassisted completion with no severity-1 usability problems? |
| s24 | step | s23 → No: revise design | Revise the prototype for the failed tasks, re-test with new participants; limit to 3 design rounds, then escalate scope decisions to the product owner |
| s25 | goto | s23 → No: revise design | Go back to usability testing after the revision, up to 3 rounds (loops to s22) |
| s26 | step | s23 → Yes: lock design | Lock the design: freeze tokens, components and flows, and write the handoff package (specs, states, assets, accessibility notes, copy deck) |
| s27 | step | main line | P4 Handoff: publish the component library (e.g. in Storybook) with tokens as CSS custom properties, and agree on naming between design and code ([https://storybook.js.org/](https://storybook.js.org/)) |
| s28 | step | main line | P5 Performance budgets: set limits before coding, e.g. LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1 at the 75th percentile, plus JavaScript and image weight caps per route ([https://web.dev/articles/performance-budgets-101](https://web.dev/articles/performance-budgets-101)) |
| s29 | decision | main line | Is the product a PWA or does it need offline support, install or push? |
| s30 | step | s29 → Yes: PWA features | Manifest: provide name, short_name, start_url, display standalone, theme and background colors, 192 and 512 px icons including a maskable icon, and shortcuts ([https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest)) |
| s31 | step | s29 → Yes: PWA features | Service worker: precache the app shell, choose per-route caching (cache-first for static assets, network-first for data), add an offline fallback page, and version caches so updates clean up old ones ([https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)) |
| s32 | step | s29 → Yes: PWA features | Install: serve over HTTPS, meet installability criteria, and show a custom install prompt only after the user has seen value, never on first paint ([https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)) |
| s33 | step | s29 → Yes: PWA features | Push and notifications: ask permission only in context after a user action, explain the benefit first, let users pick notification types, and keep frequency low ([https://developer.mozilla.org/en-US/docs/Web/API/Push_API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)) |
| s34 | step | s29 → No: standard web app | Standard web app: skip the service worker unless caching is needed; still add a manifest with icons if users pin the site to a home screen or dock |
| s35 | parallel | main line | P5 Build cross-cutting requirements in parallel |
| s36 | step | s35 → Security & privacy | Security headers: HTTPS with HSTS, a strict Content-Security-Policy, frame-ancestors, Referrer-Policy, Permissions-Policy and X-Content-Type-Options nosniff ([https://owasp.org/www-project-secure-headers/](https://owasp.org/www-project-secure-headers/)) |
| s37 | step | s35 → Security & privacy | Privacy: collect the minimum data, self-host fonts and scripts, avoid third-party trackers, and write a plain-language privacy notice |
| s38 | step | s35 → Authentication | Authentication: offer passkeys (WebAuthn) as the primary sign-in with password or email fallback and account recovery; never block paste in password fields ([https://passkeys.dev/](https://passkeys.dev/)) |
| s39 | step | s35 → Analytics | Analytics: choose a privacy-friendly tool, self-hosted where possible: Umami (MIT) or Plausible Community Edition (AGPL-3.0), or Matomo on-premise; track only the events tied to the brief's goals ([https://github.com/umami-software/umami](https://github.com/umami-software/umami)) |
| s40 | step | main line | P6 Quality audit: run Lighthouse and axe on key routes, test keyboard-only and screen-reader flows, and check Core Web Vitals with field data once real users arrive ([https://web.dev/articles/vitals](https://web.dev/articles/vitals)) |
| s41 | decision | main line | Do all key routes meet the performance budgets and WCAG 2.2 AA checks? |
| s42 | step | s41 → No: fix and re-audit | Fix the largest offenders first (render-blocking resources, long tasks over 50 ms that hurt INP, layout shifts, oversized images), then re-audit; limit to 4 fix rounds ([https://web.dev/articles/optimize-inp](https://web.dev/articles/optimize-inp)) |
| s43 | goto | s41 → No: fix and re-audit | Go back to the quality audit after fixes, up to 4 rounds (loops to s40) |
| s44 | step | s41 → Yes: release candidate | Tag the release candidate and run Lighthouse CI in the pipeline so budgets fail the build on regressions ([https://github.com/GoogleChrome/lighthouse-ci](https://github.com/GoogleChrome/lighthouse-ci)) |
| s45 | step | main line | P7 Launch: deploy behind HTTPS, verify manifest, service worker update path and security headers in production, and submit the sitemap |
| s46 | decision | main line | Should the PWA also be listed in app stores? |
| s47 | step | s46 → Google Play (TWA) | Package for Google Play as a Trusted Web Activity with Bubblewrap or PWABuilder, and publish Digital Asset Links at /.well-known/assetlinks.json so the browser UI is hidden ([https://developer.chrome.com/docs/android/trusted-web-activity](https://developer.chrome.com/docs/android/trusted-web-activity)) |
| s48 | step | s46 → Microsoft Store | Package for the Microsoft Store with PWABuilder, which generates the store package from the live manifest ([https://www.pwabuilder.com/](https://www.pwabuilder.com/)) |
| s49 | step | s46 → No stores | Distribute by URL only: make install instructions discoverable in the UI for browsers that support installation |
| s50 | wait | main line | Wait 14 days to collect field Core Web Vitals, install and retention data, and user feedback |
| s51 | decision | main line | Do field data and feedback show the goals in the brief are met without new severity-1 issues? |
| s52 | step | s51 → No: iterate | Prioritize fixes from field data and feedback, ship them through the same audit gate; limit to 3 post-launch iterations before re-planning |
| s53 | goto | s51 → No: iterate | Go back to the quality audit for the next iteration, up to 3 iterations (loops to s40) |
| s54 | step | s51 → Yes: steady state | Move to steady state: monitor vitals and errors, review dependencies and Baseline status quarterly, and keep the design tokens as the single source of truth |
| s55 | end | main line | Modern web app or PWA designed, tested, launched and monitored against its budgets |

---

## 7. Links Index (30 links used in the flow)

- https://web.dev/learn/pwa/welcome
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps
- https://web.dev/learn/pwa/installation
- https://capacitorjs.com/
- https://developer.apple.com/design/human-interface-guidelines/
- https://web.dev/baseline
- https://penpot.app/
- https://www.figma.com/
- https://www.designtokens.org/TR/2025.10/format/
- https://m3.material.io/
- https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme
- https://developer.mozilla.org/en-US/docs/Web/CSS/@container
- https://web.dev/articles/prefers-reduced-motion
- https://www.w3.org/TR/WCAG22/
- https://www.w3.org/International/
- https://www.nngroup.com/articles/usability-testing-101/
- https://storybook.js.org/
- https://web.dev/articles/performance-budgets-101
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest
- https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
- https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- https://developer.mozilla.org/en-US/docs/Web/API/Push_API
- https://owasp.org/www-project-secure-headers/
- https://passkeys.dev/
- https://github.com/umami-software/umami
- https://web.dev/articles/vitals
- https://web.dev/articles/optimize-inp
- https://github.com/GoogleChrome/lighthouse-ci
- https://developer.chrome.com/docs/android/trusted-web-activity
- https://www.pwabuilder.com/
