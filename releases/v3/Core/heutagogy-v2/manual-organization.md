---
id: "manual-organization"
title: "Manual organization"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "organization.flow.json"
tags: ["playbook","heutagogy-v2","manual"]
confidence: "medium"
reviewed_by: ""
---

# Manual organization

Generic offline reference for `consult_manual(domain_key, query)`. Practice-only by default; faded across practice rounds; OFF in the primary Round 2 eval.

## Primer

### General method  `organization.method`

List resources, items, capacities and constraints. Separate hard constraints (must hold) from preferences (optimize). Build a feasible solution first, then improve it. Verify every constraint at the end.

*Tags:* constraints, capacity, feasible, verify · *Source basis:* general method

## Idiom

### Scheduling with capacities  `organization.scheduling`

Sort items by constraints (deadline, size, dependencies). Place each item in the earliest slot that fits capacity and compatibility requirements. Track remaining capacity per slot.

*Tags:* scheduling, capacity, slot, deadline · *Source basis:* general idiom

### Dependencies and ordering  `organization.dag`

Model dependencies as a directed acyclic graph. Check for cycles first. A valid order places every prerequisite before its dependents; group into stages where items in one stage have no dependencies on each other.

*Tags:* dag, dependency, cycle, stage · *Source basis:* general idiom

### Budget and resource allocation  `organization.allocation`

Respect minimum and maximum bounds per category, totals, and priorities. Allocate minimums first, then distribute the remainder by priority without exceeding maxima.

*Tags:* budget, allocation, bounds, priority · *Source basis:* general idiom

### Queue and ticket routing  `organization.routing`

Apply routing rules in priority order: severity first, then category or skill match, then age. Break ties with a deterministic rule.

*Tags:* routing, priority, queue, triage · *Source basis:* general idiom

## Checklist

### Output format  `organization.output`

Output only the requested JSON structure. Check key names, ordering requirements, and that all items appear exactly once.

*Tags:* json, format · *Source basis:* general checklist

## Diagnostic lookup (symptom → check → idiom/fix)

| Symptom | Check | Idiom / fix | Card |
|---|---|---|---|
| Verifier reports a value out of bounds or a violated constraint | Which constraint is broken and by how much? | Adjust the allocation to satisfy that constraint, then re-check all others | `organization.method` |
| Dependency violation or cycle | Does any item appear before its prerequisite? | Recompute the topological order and regroup stages | `organization.dag` |
| Priority order mismatch | Which tie-break or priority rule was applied differently? | Re-sort by the stated priority keys in order | `organization.routing` |
| Expected JSON object | Is the output wrapped in commentary or formatted as a list instead of an object? | Output only the JSON object in the requested shape | `organization.output` |
