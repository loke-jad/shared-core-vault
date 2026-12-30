---
id: "heutagogy-manuals-all"
title: "Heutagogy v2 manuals"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "manuals-all.flow.json"
tags: ["playbook","heutagogy-v2","manual"]
confidence: "medium"
reviewed_by: ""
---

# Heutagogy v2 manuals

Readable primers for the domain manuals. The BM25 cards live beside these pages in the release attachments.

# Manual: coding/python — Python primer and error decoder

Generic offline reference for `consult_manual(domain_key, query)`. Practice-only by default; faded across practice rounds; OFF in the primary Round 2 eval.

## Primer

### Running and reading errors  `python.run`

Run a snippet with python3 file.py. A traceback lists frames from outermost to innermost; the LAST frame and the final line 'ErrorType: message' name the real fault. Fix that line first, then rerun.

*Tags:* traceback, error, debug · *Source basis:* Python docs: Errors and Exceptions

### Core containers  `python.types`

list keeps order and duplicates; tuple is immutable; dict maps hashable keys to values and keeps insertion order; set holds unique items. dict.get(k, default) avoids KeyError. Never mutate a list while iterating over it; build a new list instead.

*Tags:* list, dict, set, tuple, get · *Source basis:* Python docs: Built-in Types

### Integer division and rounding  `python.numbers`

// floors toward negative infinity, so -7 // 2 == -4. int() truncates toward zero. round() uses banker's rounding (ties to even). Use decimal.Decimal for money.

*Tags:* division, floor, round, decimal · *Source basis:* Python docs: Numeric Types

## Idiom

### Recursion over nested structures  `python.recursion`

For nested data, decide for each value whether it is a container to descend into or a leaf to emit. Watch the boundary cases: empty containers, None, and mixed types. Pass an accumulator or return a new structure; do not rely on globals.

*Tags:* recursion, nested, leaf, empty · *Source basis:* general idiom

### Sorting with keys  `python.sort`

sorted(items, key=...) and list.sort(key=...) take a key function, not a comparator. For comparator logic use functools.cmp_to_key(cmp). Use a tuple key for multi-field ordering; negate numbers or reverse= for descending order. Sort is stable, so sort by the minor key first.

*Tags:* sorted, sort, key, cmp_to_key, stable · *Source basis:* Python docs: Sorting HOW TO

### String handling  `python.strings`

Strings are immutable; build pieces in a list and ''.join(parts). Useful methods: split, rsplit, strip, partition, startswith, replace, casefold. For parsing, split with maxsplit when the value may itself contain the separator.

*Tags:* string, join, split, strip, parse · *Source basis:* Python docs: Built-in Types (str)

### Regular expressions  `python.regex`

import re; re.findall, re.finditer, re.sub, re.fullmatch. Use raw strings r'...'. Groups: m.group(1). Beware greedy .* ; use .*? when you need the shortest match.

*Tags:* regex, re, groups, greedy · *Source basis:* Python docs: re module

## Error Decoder

### Common exceptions decoded  `python.errors`

KeyError: missing dict key. IndexError: list index out of range. TypeError: wrong operand types or unexpected argument. ValueError: right type, bad value (int('x')). AttributeError: method not on that type (often None). UnboundLocalError: local variable used before assignment.

*Tags:* keyerror, indexerror, typeerror, valueerror, attributeerror · *Source basis:* Python docs: Built-in Exceptions

## Checklist

### Output and self-test checklist  `python.output`

Before finishing: test empty input, one-element input, duplicates, and boundary numbers. Make sure the function returns a value rather than printing it, unless output is requested. Do not hardcode sample answers.

*Tags:* tests, edge, return · *Source basis:* general checklist

## Diagnostic lookup (symptom → check → idiom/fix)

| Symptom | Check | Idiom / fix | Card |
|---|---|---|---|
| Program crashes with a traceback | Read the last line of the traceback: which exception type and message? | Fix the line named in the last frame; rerun until no traceback remains | `python.run` |
| Nested structure loses or misplaces empty containers | Is an empty container treated as a leaf or descended into? | Check the task rule for empty containers and test the recursion base case explicitly | `python.recursion` |
| TypeError about an unexpected keyword argument in sort | Was a comparator passed as cmp=? | Replace it with key=functools.cmp_to_key(comparator) | `python.sort` |
| Division result off by one for negative numbers | Does the task want truncation toward zero or floor? | Use int(a / b) or a sign-aware correction when truncation toward zero is required | `python.numbers` |
| AttributeError: 'NoneType' object has no attribute | Which call returned None (a mutating method such as list.sort returns None)? | Use the function that returns a new object (sorted) or assign before using the value | `python.errors` |

# Manual: coding/javascript — JavaScript (Node.js) primer and error decoder

Generic offline reference for `consult_manual(domain_key, query)`. Practice-only by default; faded across practice rounds; OFF in the primary Round 2 eval.

## Primer

### Running and reading errors  `javascript.run`

Run with node file.js. In a Node stack trace the first line names the error (e.g. ReferenceError, TypeError, AssertionError); frames under node:internal belong to Node itself and can be ignored. For AssertionError, read the 'actual' and 'expected' fields.

*Tags:* stack, node, assertion, error · *Source basis:* Node.js docs: Errors

### Equality and types  `javascript.equality`

Use === and !== (strict). typeof null is 'object'; Array.isArray(x) tests arrays. NaN !== NaN; use Number.isNaN. Falsy values: false, 0, '', null, undefined, NaN.

*Tags:* equality, typeof, isarray, nan · *Source basis:* MDN: Equality comparisons

## Idiom

### Array methods  `javascript.arrays`

map, filter, reduce, find, some, every return new values; sort and reverse mutate in place, so copy first with arr.slice() or [...arr] when the input must not change. Default sort converts to strings: [10, 9].sort() gives [10, 9]; pass (a, b) => a - b for numbers.

*Tags:* array, sort, slice, mutate, comparator · *Source basis:* MDN: Array

### Natural (human) ordering of strings  `javascript.natural`

'a2' vs 'a10': split into text and digit chunks and compare digit chunks numerically. For ties, define a deterministic tie-breaker such as case or leading zeros, and keep it consistent.

*Tags:* natural, sort, chunks, tie · *Source basis:* general idiom

### Objects and maps  `javascript.objects`

Object.keys/values/entries iterate own enumerable keys. Use Object.hasOwn(obj, k) or k in obj. Map keeps insertion order and allows any key type. Copy shallowly with {...obj}; nested objects are shared, so deep operations must recurse.

*Tags:* object, map, keys, copy, merge · *Source basis:* MDN: Object, Map

### Strings and parsing  `javascript.strings`

split, slice, trim, includes, startsWith, replace/replaceAll, padStart. decodeURIComponent decodes percent-escapes but leaves '+' as '+'; handle '+' separately when a format uses it for spaces. Repeated keys may need arrays.

*Tags:* string, parse, decodeuricomponent, split · *Source basis:* MDN: String

### JSON  `javascript.json`

JSON.parse throws SyntaxError on invalid input; JSON.stringify(value, null, 2) pretty prints. undefined, functions and symbols are dropped from objects when stringified.

*Tags:* json, parse, stringify · *Source basis:* MDN: JSON

## Error Decoder

### ReferenceError and scope  `javascript.scope`

ReferenceError: x is not defined means x was never declared in scope (typo, missing declaration, or declared inside another block or class). Declare with const/let before use; inside methods use this.field.

*Tags:* referenceerror, scope, defined · *Source basis:* MDN: ReferenceError

## Checklist

### Self-test checklist  `javascript.checklist`

Test empty input, single item, duplicates, null/undefined values, and that inputs are not mutated unless allowed. Ensure every declared variable is used and defined.

*Tags:* tests, edge · *Source basis:* general checklist

## Diagnostic lookup (symptom → check → idiom/fix)

| Symptom | Check | Idiom / fix | Card |
|---|---|---|---|
| AssertionError with actual and expected | Which field or element differs between actual and expected? | Trace that value back to the line that produced it; fix the rule for that case | `javascript.run` |
| Numbers sorted as text, or input array changed | Is default sort used, or is the input sorted in place? | Pass a numeric comparator and sort a copy | `javascript.arrays` |
| Strings with numbers sorted in dictionary order | Are digit runs compared as numbers? | Split on digit runs, compare numeric chunks by value, then apply the tie-break rule | `javascript.natural` |
| Merging nested objects overwrites or shares references | Are arrays and null handled as values rather than merged objects? | Recurse only when both sides are plain objects; otherwise replace; decide array behaviour explicitly | `javascript.objects` |
| ReferenceError: <name> is not defined | Is the name declared in this scope, or is it a property that needs this.? | Declare it with let/const, fix the spelling, or access it through its object | `javascript.scope` |

# Manual: coding/c — C primer and error decoder

Generic offline reference for `consult_manual(domain_key, query)`. Practice-only by default; faded across practice rounds; OFF in the primary Round 2 eval.

## Primer

### Compiling and reading errors  `c.compile`

Compile with gcc -std=c11 -Wall -Wextra file.c -o prog. Compiler errors name file:line:column; fix the FIRST error first because later ones are often cascades. Warnings about implicit declaration usually mean a missing header or feature-test macro.

*Tags:* gcc, compiler, warning, implicit · *Source basis:* GCC docs: warning options

### Feature-test macros  `c.feature`

Functions such as strdup, strtok_r and strnlen are POSIX, not ISO C. Before including headers define #define _POSIX_C_SOURCE 200809L (or _DEFAULT_SOURCE) so their declarations are visible.

*Tags:* posix, feature, strdup, strtok_r · *Source basis:* man 7 feature_test_macros

## Idiom

### C strings  `c.strings`

Strings are char arrays ending in '\0'. strlen excludes the terminator, so buffers need strlen + 1 bytes. strcpy/strcat do not check bounds; prefer snprintf or explicit length checks. strcmp returns 0 when equal.

*Tags:* string, strlen, buffer, null · *Source basis:* man 3 string

### Tokenizing  `c.tokenize`

strtok modifies its input and is not reentrant; strtok_r(str, delim, &saveptr) is the reentrant form. Consecutive delimiters are merged by strtok, so empty fields need manual scanning.

*Tags:* strtok, strtok_r, token, delimiter · *Source basis:* man 3 strtok

### Parsing numbers  `c.numbers`

strtol(s, &end, base) parses with error detection: check errno == ERANGE for overflow and that end reached the string end. INT_MAX is 2147483647 and INT_MIN is -2147483648 (limits.h). atoi cannot report errors.

*Tags:* strtol, overflow, erange, limits · *Source basis:* man 3 strtol

### Memory  `c.memory`

malloc/calloc return NULL on failure; every malloc needs one free. Watch off-by-one writes and use-after-free. Initialize pointers before use.

*Tags:* malloc, free, null, bounds · *Source basis:* man 3 malloc

## Error Decoder

### Runtime faults decoded  `c.runtime`

Assertion failed: the test condition is printed; compare it with your logic. Segmentation fault: invalid memory access (NULL, out of bounds, missing terminator). Aborted after glibc message: heap corruption such as double free or overflow.

*Tags:* assertion, segfault, abort · *Source basis:* general decoder

## Checklist

### Self-test checklist  `c.checklist`

Test empty strings, maximum-length inputs, boundary integers, and negative values. Compile with -Wall and treat warnings seriously.

*Tags:* tests, edge, warnings · *Source basis:* general checklist

## Diagnostic lookup (symptom → check → idiom/fix)

| Symptom | Check | Idiom / fix | Card |
|---|---|---|---|
| warning: implicit declaration of function | Which header declares it, and does it need a feature-test macro? | Include the right header and define the feature-test macro before any #include | `c.compile` |
| Output truncated or garbage at the end | Is there room for the terminating '\0', and is it written? | Size the buffer to length + 1 and write the terminator | `c.strings` |
| Empty fields disappear when splitting | Does the splitter merge consecutive delimiters? | Scan character by character or track positions to keep empty fields | `c.tokenize` |
| Overflow value accepted as valid | Are range and trailing characters checked after conversion? | Use strtol, test errno and end pointer, and compare against INT_MIN/INT_MAX | `c.numbers` |
| Segmentation fault | Which pointer could be NULL or out of bounds at that line? | Add bounds and NULL checks; verify string termination | `c.runtime` |

# Manual: coding/bash — Bash primer and error decoder

Generic offline reference for `consult_manual(domain_key, query)`. Practice-only by default; faded across practice rounds; OFF in the primary Round 2 eval.

## Primer

### Reading input safely  `bash.read`

Read lines with: while IFS= read -r line; do ...; done < file. -r keeps backslashes; setting IFS= keeps leading and trailing whitespace. Quote every variable expansion.

*Tags:* read, ifs, quote, line · *Source basis:* Bash manual: read

## Idiom

### Splitting key/value lines  `bash.split`

For key=value where the value may contain '=', use the %% and # parameter expansions: key is the part before the first '=', value is everything after it. Skip comment lines and blank lines explicitly.

*Tags:* parameter, expansion, split, key, value · *Source basis:* Bash manual: Shell Parameter Expansion

### Arithmetic  `bash.numbers`

Arithmetic expansion does math. A leading zero means octal, so 08 fails; use the 10# prefix to force base 10. Compare numbers with -eq/-lt or inside arithmetic evaluation.

*Tags:* arithmetic, base, octal, integer · *Source basis:* Bash manual: Shell Arithmetic

### Finding files  `bash.find`

find DIR -type f -name '*.log' -print0 piped to a read loop with -d '' handles spaces and newlines in names. -size with a byte suffix compares file sizes.

*Tags:* find, print0, spaces, size · *Source basis:* man 1 find

### Pipelines and subshells  `bash.pipes`

Each part of a pipeline runs in a subshell, so variables set inside a piped while loop are lost afterwards. Use process substitution or accumulate output.

*Tags:* pipeline, subshell, variable · *Source basis:* Bash manual: Pipelines

### Producing output  `bash.output`

A script prints results to stdout; comments and debug text pollute it. If a verifier compares exact output, check trailing newlines and sort order (LC_ALL=C sort for byte order).

*Tags:* stdout, sort, newline · *Source basis:* general idiom

## Error Decoder

### Syntax errors decoded  `bash.errors`

unexpected EOF while looking for matching quote: a quote is unbalanced. syntax error near unexpected token: often a missing then/do/fi/done or bad spacing around [[ ]]. command not found: missing program or stray text executed as a command.

*Tags:* syntax, quote, eof, token · *Source basis:* general decoder

## Checklist

### Self-test checklist  `bash.checklist`

Run bash -n for syntax. Test empty files, spaces in names, comment lines, and values with separators. Quote expansions.

*Tags:* tests, syntax check · *Source basis:* general checklist

## Diagnostic lookup (symptom → check → idiom/fix)

| Symptom | Check | Idiom / fix | Card |
|---|---|---|---|
| Lines lose spaces or backslashes | Is read used without -r or without IFS=? | Use while IFS= read -r line | `bash.read` |
| Values containing the separator get cut | Was the split limited to the first separator? | Use prefix/suffix removal so everything after the first separator is kept | `bash.split` |
| invalid integer constant or value too great for base | Does the number have a leading zero? | Prefix with 10# inside arithmetic expansion | `bash.numbers` |
| File names with spaces break the loop | Is the output separated by newlines instead of NUL? | Use -print0 and read -d '' | `bash.find` |
| Counter or variable is empty after a loop | Is the loop fed by a pipe? | Use process substitution or write results to output directly | `bash.pipes` |
| Output empty although the logic looks right | Is a pipe written as || instead of |, or is output redirected away? | Check each pipe symbol and print intermediate values to stderr | `bash.output` |
| unexpected end of file or matching quote | Which quote, bracket or block keyword is unclosed? | Balance quotes and close if/for/while blocks; run bash -n script.sh | `bash.errors` |

# Manual: sysadmin — Sysadmin configuration primer and checker guide

Generic offline reference for `consult_manual(domain_key, query)`. Practice-only by default; faded across practice rounds; OFF in the primary Round 2 eval.

## Primer

### Configuration method  `sysadmin.method`

Read every requirement and turn each into one directive or rule. Keep directives in the right block or context. Validate syntax with the service's own checker before restarting (for example nginx -t, haproxy -c, sshd -t, systemd-analyze verify).

*Tags:* config, validate, syntax, requirements · *Source basis:* general method

## Idiom

### Web servers and proxies  `sysadmin.web`

Typical hardening: redirect plain HTTP to HTTPS, allow only modern TLS versions, set security headers, limit body size, configure upstreams with health checks, and forward client information with headers such as X-Forwarded-For and X-Forwarded-Proto.

*Tags:* nginx, proxy, tls, headers, upstream · *Source basis:* nginx and HAProxy docs

### systemd units  `sysadmin.services`

A unit file has [Unit], [Service] and [Install] sections. Service needs ExecStart with an absolute path; Restart=on-failure and RestartSec control restarts; User= drops privileges. Timers use [Timer] with OnCalendar. Enable with systemctl enable --now.

*Tags:* systemd, unit, execstart, timer, restart · *Source basis:* man 5 systemd.service

### cron and log rotation  `sysadmin.schedule`

crontab fields: minute hour day-of-month month day-of-week. logrotate blocks list files, then directives such as daily/weekly, rotate N, compress, missingok, notifempty, create mode owner group, and postrotate/endscript.

*Tags:* cron, logrotate, schedule, rotate · *Source basis:* man 5 crontab, man 8 logrotate

### Firewall rules  `sysadmin.firewall`

Rules are evaluated in order; put specific allow or deny rules before general ones. Default policy is usually drop. Allow established and related traffic, loopback, and only required ports. Keep a management access rule so you do not lock yourself out.

*Tags:* firewall, iptables, order, policy · *Source basis:* iptables docs

### Container images  `sysadmin.containers`

Use small pinned base images, multi-stage builds to leave compilers out of the final image, COPY dependency files before source for caching, run as a non-root USER, and add a HEALTHCHECK where useful.

*Tags:* docker, dockerfile, multistage, user · *Source basis:* Dockerfile reference

### Log triage  `sysadmin.logs`

Parse logs with field-aware tools; count events per key with sort | uniq -c or associative arrays; filter by time window and status codes. Output must follow the requested format exactly, e.g. valid JSON with quoted keys.

*Tags:* logs, triage, count, json · *Source basis:* general idiom

## Checklist

### Checklist  `sysadmin.checklist`

Match the exact file format requested, include every requirement, validate with the native checker, and avoid invented directives.

*Tags:* checklist, format · *Source basis:* general checklist

## Diagnostic lookup (symptom → check → idiom/fix)

| Symptom | Check | Idiom / fix | Card |
|---|---|---|---|
| Checker reports a missing requirement | Which requirement in the task has no matching directive? | Add the missing directive in the correct block and rerun the checker | `sysadmin.method` |
| Proxy works but client scheme or address is lost | Are forwarding headers set on the proxy? | Add the forwarding headers the backend expects | `sysadmin.web` |
| Unit fails to start | Is ExecStart an absolute path and are sections named correctly? | Fix the path or section, run systemctl daemon-reload, then check journalctl -u name | `sysadmin.services` |
| Schedule runs at the wrong time | Are the five cron fields in the right order? | Rewrite the fields minute to day-of-week and test with a cron parser | `sysadmin.schedule` |
| A rule never matches | Is an earlier, broader rule matching first? | Reorder so specific rules come before general ones | `sysadmin.firewall` |
| Verifier says output is not valid JSON | Are all keys and string values in double quotes, with no trailing commas? | Emit JSON with a serializer such as jq -n or python -m json.tool | `sysadmin.logs` |

# Manual: logic — Logic and constraint puzzle primer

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

# Manual: extrapolation — Design-brief and specification primer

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

# Manual: organization — Scheduling, allocation and routing primer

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

# Manual: sports_betting — Odds, margin and staking primer

Generic offline reference for `consult_manual(domain_key, query)`. Practice-only by default; faded across practice rounds; OFF in the primary Round 2 eval.

## Primer

### Odds conversions  `sports_betting.convert`

Decimal odds = payout per unit stake including stake. American positive A: decimal = 1 + A/100. American negative A: decimal = 1 + 100/|A|. Implied probability = 1 / decimal. Fractional f: decimal = 1 + f.

*Tags:* odds, decimal, american, implied, probability · *Source basis:* general formula reference

## Idiom

### Bookmaker margin and fair odds  `sports_betting.margin`

Sum implied probabilities over all outcomes; the excess over 1 is the overround. Multiplicative normalization: fair probability = implied / sum. Fair decimal odds = 1 / fair probability. Two-way and three-way markets use the same approach.

*Tags:* margin, overround, devig, fair, normalize · *Source basis:* general formula reference

### Expected value  `sports_betting.ev`

EV per unit stake = p * (decimal - 1) - (1 - p) = p * decimal - 1, where p is the true or fair win probability. EV% = EV * 100. Positive EV means the offered price is higher than the fair price.

*Tags:* ev, expected value, probability · *Source basis:* general formula reference

### Kelly staking  `sports_betting.kelly`

Full Kelly fraction f = (b * p - q) / b, where b = decimal - 1 and q = 1 - p. Fractional Kelly multiplies f by a factor such as 1/2. Apply caps after scaling. Never stake a negative fraction; treat it as no bet.

*Tags:* kelly, staking, fraction, cap · *Source basis:* general formula reference

### Parlays and arbitrage  `sports_betting.parlay`

Parlay decimal odds = product of leg decimal odds (independent legs). Parlay probability = product of leg probabilities. Arbitrage exists when the sum of 1/best_decimal across outcomes is below 1; stake proportional to 1/odds.

*Tags:* parlay, arbitrage, product, stake · *Source basis:* general formula reference

## Checklist

### Output format and rounding  `sports_betting.output`

Round as requested (often 4 decimals for probabilities). Return probabilities as fractions between 0 and 1 unless percentages are requested. Output valid JSON with the exact keys.

*Tags:* rounding, json, format · *Source basis:* general checklist

## Diagnostic lookup (symptom → check → idiom/fix)

| Symptom | Check | Idiom / fix | Card |
|---|---|---|---|
| Converted odds far from expected | Was the sign of the American odds handled with the right formula? | Apply the positive or negative formula according to the sign | `sports_betting.convert` |
| Fair probability equals raw implied probability | Was the overround removed by dividing by the sum of implied probabilities? | Normalize by the total implied probability | `sports_betting.margin` |
| EV sign or magnitude wrong | Is p the fair probability and is the offered decimal price used? | Recompute p * decimal - 1 | `sports_betting.ev` |
| Kelly fraction off by a factor | Was full Kelly returned where fractional Kelly was requested, or the reverse? | Apply the requested fraction and then the cap | `sports_betting.kelly` |
