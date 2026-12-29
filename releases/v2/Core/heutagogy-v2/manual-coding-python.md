---
id: "manual-coding-python"
title: "Manual coding/python"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "coding-python.flow.json"
tags: ["playbook","heutagogy-v2","manual"]
confidence: "medium"
reviewed_by: ""
---

# Manual coding/python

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
