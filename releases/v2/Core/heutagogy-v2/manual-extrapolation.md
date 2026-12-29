---
id: "manual-extrapolation"
title: "Manual extrapolation"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "extrapolation.flow.json"
tags: ["playbook","heutagogy-v2","manual"]
confidence: "medium"
reviewed_by: ""
---

# Manual extrapolation

Generic offline reference for `consult_manual(domain_key, query)`. Practice-only by default; faded across practice rounds; OFF in the primary Round 2 eval.

## Primer

### Turning a vague brief into a spec  `extrapolation.method`

Restate the goal, list actors, inputs and outputs, then write functional requirements, non-functional requirements (security, reliability, latency, cost), and explicit assumptions. Cover failure modes and edge cases.

*Tags:* spec, requirements, assumptions, brief · *Source basis:* general method

## Idiom

### Typical spec sections  `extrapolation.structure`

Overview; goals and non-goals; API or interface; data model; flow; error handling and retries; security and privacy; observability; rollout and migration; milestones; open questions.

*Tags:* sections, api, data model, milestones · *Source basis:* general idiom

### Reliability hazards to consider  `extrapolation.reliability`

Duplicate requests (idempotency keys), timeouts and retries with backoff, dead-letter queues for poison messages, partial failure, ordering guarantees, backpressure and rate limits.

*Tags:* idempotency, retry, dead-letter, timeout, backpressure · *Source basis:* general idiom

### Data migration hazards  `extrapolation.migration`

Plan dual writes or change-data-capture, backfill, consistency checks and parity validation, read switching, rollback, and monitoring during cutover.

*Tags:* migration, dual-write, cdc, rollback, parity · *Source basis:* general idiom

### Security hazards to consider  `extrapolation.security`

Authentication and authorization, secret storage (hash secrets at rest), encryption in transit, least privilege, audit logs, key rotation, and abuse prevention.

*Tags:* security, hash, secrets, audit, rotation · *Source basis:* general idiom

## Checklist

### Output format  `extrapolation.output`

If JSON is requested, output only valid JSON with the requested keys. Make each field substantive: at least one concrete detail per item.

*Tags:* json, format, detail · *Source basis:* general checklist

## Diagnostic lookup (symptom → check → idiom/fix)

| Symptom | Check | Idiom / fix | Card |
|---|---|---|---|
| Verifier says the spec lacks substantive detail | Which required topic is missing or only named without detail? | Add concrete mechanisms, data fields and failure handling for that topic | `extrapolation.method` |
| Spec misses critical hazards | Are retries, duplicates, timeouts and poison messages addressed? | Add a hazards section naming each risk and its mitigation | `extrapolation.reliability` |
