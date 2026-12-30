---
id: "manual-coding-c"
title: "Manual coding/c"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "coding-c.flow.json"
tags: ["playbook","heutagogy-v2","manual"]
confidence: "medium"
reviewed_by: ""
---

# Manual coding/c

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
