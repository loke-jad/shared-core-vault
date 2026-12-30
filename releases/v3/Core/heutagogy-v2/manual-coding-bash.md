---
id: "manual-coding-bash"
title: "Manual coding/bash"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "coding-bash.flow.json"
tags: ["playbook","heutagogy-v2","manual"]
confidence: "medium"
reviewed_by: ""
---

# Manual coding/bash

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
