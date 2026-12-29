# Heutagogy v2 drafts (Flow Builder format)

Drafts of the v2 heutagogical learning loop and the per-domain instruction manuals, formatted for Loke's Flow Builder. Status: draft for review. Nothing here has been run as an experiment.

## Files

| Path | What it is |
|---|---|
| flow-builder-schema.md | The Flow Builder JSON schema extracted from ../flow-builder.html, with import rules, quirks and authoring rules. |
| flow-builder-schema.json | The same schema in machine-readable form. |
| heutagogy-v2-loop.flow.json | The v2 closed loop as flow-set/1: Closed Loop (main), Round 1 Practice, Stage 2 Training, Round 2 Eval, Manual Lookup, Buddy Ladder. |
| heutagogy-v2-loop.md | Readable companion to the loop flow-set, flow by flow. |
| manuals/coding-python.{md,json,flow.json} | Manual for coding/python. |
| manuals/coding-javascript.{md,json,flow.json} | Manual for coding/javascript. |
| manuals/coding-c.{md,json,flow.json} | Manual for coding/c. |
| manuals/coding-bash.{md,json,flow.json} | Manual for coding/bash. |
| manuals/sysadmin.{md,json,flow.json} | Manual for sysadmin. |
| manuals/logic.{md,json,flow.json} | Manual for logic. |
| manuals/extrapolation.{md,json,flow.json} | Manual for extrapolation. |
| manuals/organization.{md,json,flow.json} | Manual for organization. |
| manuals/sports_betting.{md,json,flow.json} | Manual for sports_betting. |
| manuals/manuals-all.flow.json | All 9 manual flows in one flow-set/1. |
| manuals/index.json | Index of the 9 manuals: domain key, file names, flow name, card and diagnostic counts. |
| validate_flows.py | Schema validator for every .flow.json against the extracted import rules. |
| browser-roundtrip.json | Result of importing every .flow.json into Flow Builder in headless Chrome and comparing the export. |
| check_leakage.py | Zero-leakage audit against the 36 EVAL_TASKS (read only by this script). |
| leakage-audit.md | Leakage audit report. |
| tools/ | Builders (fb_build.py, build_loop.py, patch_loop.py, build_manuals.py, manual_content_*.py), the headless-Chrome probe and round-trip scripts, and small patch scripts. |

## Manual formats

Each manual has three forms:
- .md: readable primer, idioms, error decoder, checklist and a symptom / check / idiom-fix table.
- .json: cards with id, domain_key, section, title, text, tags, source and an optional diagnostic, for BM25 and consult_manual(domain_key, query).
- .flow.json: a Flow Builder flow named "Manual <domain key>" whose decision tree goes from symptom to check to fix card.

Flow Builder choice: both one flow file per domain and a master flow-set (manuals/manuals-all.flow.json). Each per-domain file imports on its own. The master set imports all 9 manuals at once, which flow-set/1 supports (up to 100 flows). The manual flows do not call each other, so either form works.

## Checks

- validate_flows.py: 11 files, 24 flows, all PASS, 0 errors, 0 warnings.
- Headless Chrome import round trip: structure, branches, parents and goto targets matched; Check reported "The logic holds" for every flow. Only cosmetic "could run by themselves" automation suggestions appeared.
- check_leakage.py: 31 files against 36 EVAL_TASKS, 0 unresolved hits. See leakage-audit.md.

## Known small issue

manuals/coding-c.md contains two NUL bytes where it shows the C string terminator. The text is intact, but some tools treat the file as binary.
