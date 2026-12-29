---
id: "manual-coding-javascript"
title: "Manual coding/javascript"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "coding-javascript.flow.json"
tags: ["playbook","heutagogy-v2","manual"]
confidence: "medium"
reviewed_by: ""
---

# Manual coding/javascript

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
