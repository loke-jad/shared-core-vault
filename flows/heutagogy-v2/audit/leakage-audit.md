# Zero-leakage audit of the heutagogy v2 drafts

Date: Dec 24, 2026 (PT). Auditor: Lumen.
Script: check_leakage.py. Raw result: exit code 0, 31 files, 36 EVAL_TASKS, 0 unresolved hits.

## Method

EVAL_TASKS (work/02-pte-tuning/multidomain_bench_data.py, 36 tasks) was read only by check_leakage.py, and only after the manuals and flows had been drafted. No manual text was written or changed to match an eval task.

The eval side of each comparison includes the task id, title, prompt, reference solution, verifier source, and strings captured in the verifier closure.

Files audited (31):
- manuals/*.md (9)
- manuals/*.json card files (9) plus manuals/index.json
- manuals/*.flow.json (9) plus manuals/manuals-all.flow.json
- heutagogy-v2-loop.flow.json and heutagogy-v2-loop.md

For JSON files, both the raw text and every decoded string value are checked.

Checks:
1. Exact overlap: eval task ids as whole tokens, eval titles, and any verbatim span of 40 or more normalized characters shared with an eval prompt, reference solution, verifier or title. Spans are found with an index of 40-character windows, which is exact for spans of that length and runs in about 1 second.
2. Word n-grams: shared 5-grams and 6-grams, and 8-gram Jaccard flagged at 0.05 or higher (the threshold in the v2 design).
3. Code: identifiers, function names and constants taken only from code. Code means snake_case names, names written as calls, ALL_CAPS names, flags, dotted member access, camelCase, and words inside backtick spans that themselves look like code. Function names defined in eval reference solutions and verifiers are included on the eval side. Manual card ids (such as python.sort) and domain keys are labels and are skipped. Ordinary English prose words are not compared. Language keywords, builtins and standard-library names are allow-listed, because a generic manual has to be able to name them.
4. Python AST: normalized statement-shape sequences of functions with at least 4 statements, compared between draft code fragments and eval reference solutions and verifiers.

## Why the identifier check was changed

The first version of the script treated every word of 3 or more letters as an identifier. That produced 5105 raw hits, almost all ordinary prose such as "block", "empty", "instead" and "order", which says nothing about leakage. The identifier check now only compares tokens that appear as code, as described above. It also no longer counts capitals used for emphasis (ONLY, OFF, FIRST, LAST, PASS) or protocol names (HTTP, HTTPS, API, SHA) as identifiers.

The first version was also slow (about 100 seconds per run) because of the pairwise longest-common-substring search. The window index replaces it.

## Result

| Check | Hits | Unresolved |
|---|---|---|
| Eval id | 0 | 0 |
| Eval title | 0 | 0 |
| Verbatim span >= 40 chars | 0 | 0 |
| Shared 6-gram | 0 | 0 |
| 8-gram Jaccard >= 0.05 | 0 | 0 |
| Shared 5-gram | 4 (one phrase, repeated across the bash manual files) | 0 |
| Shared code identifier | 6 (one name, lc_all) | 0 |
| Shared constant | 43 | 0 |
| Python AST shape | 0 | 0 |

Every remaining hit was inspected. All of them are generic vocabulary, and none is task-specific wording or a solution. No manual or flow content needed sanitizing.

## Reviewed hits

| Hit | Where | Eval tasks | Review |
|---|---|---|---|
| 5-gram "while ifs read r line" | coding-bash manual (.md, .json, .flow.json) and manuals-all | sh_01 | The standard bash idiom for reading a file line by line (while IFS= read -r line). Generic syntax from the Bash manual, not task wording. |
| identifier LC_ALL | coding-bash manual (.md, .json) | sh_01, sh_02, sh_03 | LC_ALL=C is the standard locale setting for byte-order sorting. The manual mentions it once as general output hygiene. |
| constants 2147483647 and -2147483648 | coding-c manual (.md, .json) | c_01 | INT_MAX and INT_MIN from limits.h. Language constants. |
| constant 100 | sports_betting manual (.md, .json) | bet_01 | Part of the standard American-odds conversion (A/100) and EV% = EV * 100. |
| constant 256 | loop flow and loop md (token caps 1024/1024/256, SHA-256) | c_04, ext_03 | Pipeline settings and a hash name, unrelated to the eval uses (a stack array size, a hash name). |
| constant 500 | loop flow and loop md (manual cards, max about 500 tokens) | ext_01 | A token budget in the pipeline, unrelated to the eval value. |
| constant 120 | loop flow and loop md (buddy hint, at most 120 tokens) | org_03 | A token budget in the pipeline, unrelated to the eval value. |
| "dead-letter" | extrapolation manual (.json) | ext_01 | General messaging vocabulary (dead-letter queue). |
| "dual-write" | extrapolation manual (.json) | ext_02 | General migration vocabulary. |
| "Expected JSON object" | organization manual (.md, .json, .flow.json) and manuals-all | sys_04, org_01, org_02, org_03, org_04, log_01, log_02, log_04, bet_01 to bet_04 | A generic output-format symptom in the organization diagnostic table. On the eval side it is the shared verifier error text for "output is not a JSON object". It carries no task content. |

## Limits

- The audit finds textual and code-structure overlap. It cannot prove that a manual gives away an eval approach in different words. The manuals were drafted from general language and domain references before this audit was run, and they stay at the level of primers, idioms and error decoding.
- manuals/coding-c.md contains NUL bytes where it shows the C string terminator. It is still valid text, but some tools treat it as binary.

## Reproduce

    cd /workspace/weird-silicon-eval/heutagogy-v2-drafts
    python3 check_leakage.py --json /tmp/leak.json

Exit code 0 means no unresolved hits.
