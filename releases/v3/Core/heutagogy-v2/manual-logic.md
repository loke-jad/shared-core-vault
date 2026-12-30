---
id: "manual-logic"
title: "Manual logic"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "logic.flow.json"
tags: ["playbook","heutagogy-v2","manual"]
confidence: "medium"
reviewed_by: ""
---

# Manual logic

Generic offline reference for `consult_manual(domain_key, query)`. Practice-only by default; faded across practice rounds; OFF in the primary Round 2 eval.

## Primer

### General method  `logic.method`

List the entities and the slots. Write each clue as a constraint. Start with the most restrictive clue. Propagate: when one assignment is fixed, remove it from other candidates. Keep a candidate table and update it after every deduction.

*Tags:* constraints, propagate, candidates, clues · *Source basis:* general method

## Idiom

### Ordering and ranking  `logic.ordering`

For 'A before B' or 'A heavier than B' clues, build a precedence graph and produce an order consistent with all edges (topological order). If several orders work, the task usually adds tie constraints; list all constraints before choosing.

*Tags:* ordering, ranking, precedence, topological · *Source basis:* general idiom

### Truth-tellers and liars  `logic.truth`

Assume one person is the liar (or knight/knave assignment), evaluate every statement under that assumption, and keep the assumption that makes the stated number of liars true. Check all cases systematically.

*Tags:* liar, truth, knights, cases · *Source basis:* general idiom

### Grid and assignment puzzles  `logic.grid`

Make a table of entities vs attributes. Mark impossible pairs with x and confirmed pairs with o. A confirmed pair eliminates the same attribute for other entities. Use negative clues to eliminate, positive clues to fix.

*Tags:* grid, table, elimination, assignment · *Source basis:* general idiom

### Graph constraints  `logic.coloring`

For colouring or allocation with conflicts, handle pinned or fixed items first, then the most constrained node (highest degree). Check each edge after assignment.

*Tags:* graph, coloring, pinned, degree · *Source basis:* general idiom

## Checklist

### Output format  `logic.output`

Return exactly the requested JSON keys and value spellings. Validate that the output parses as JSON and that every entity appears once.

*Tags:* json, format, keys · *Source basis:* general checklist

## Diagnostic lookup (symptom → check → idiom/fix)

| Symptom | Check | Idiom / fix | Card |
|---|---|---|---|
| Answer contradicts a clue | Which clue is violated by the current assignment? | Re-check that clue and propagate its consequences before continuing | `logic.method` |
| Order mismatch | Which pair is in the wrong relative order? | Find the violated precedence clue and reorder | `logic.ordering` |
| Wrong liar or role identified | Does the chosen assignment make every statement consistent with the rules? | Enumerate each candidate assignment and eliminate inconsistent ones | `logic.truth` |
| Could not parse valid JSON object from output | Is there extra commentary, single quotes, or trailing commas? | Output only the JSON object with double quotes | `logic.output` |
