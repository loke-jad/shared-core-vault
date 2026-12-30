# Function Map Report: <repository> @ <revision>

Generated <date> by <human or agent>. Machine-readable source: `function-map.json` (validated against `function-map.schema.json`).

## 1. Overview

- Languages: <list>
- Files / symbols / call edges: <counts>
- Entry points: <list>
- Extraction coverage: <parsed files, resolved call sites %>
- Target language (if translating): <language or none>

## 2. Module Summaries

| File | Language | Responsibility | Public interface | Depends on |
|---|---|---|---|---|
| src/example.ts | TypeScript | <plain-language summary> | <exports> | <imports> |

## 3. Functions and Symbols

### `<qualified_name>` (<kind>, <visibility>)

- **Location:** <path>:<start_line>-<end_line>
- **Signature:** `<signature>`
- **Purpose:** <one or two plain-language sentences>
- **Inputs:** <name: type - description>
- **Outputs:** <type - description>
- **Side effects:** <list, or "none (pure)">
- **Errors:** <list, or "none">
- **Calls / called by:** <symbols>
- **Risks for translation:** <unsafe, overflow, coercion, dynamic dispatch>
- **Translation status:** <not_started | translated | verified | manual_rewrite | skipped>
- **Confidence and evidence:** <high/medium/low>; <cited spans>

(Repeat for every symbol, grouped by file.)

## 4. Call Graph

| Caller | Callee | Kind | Line |
|---|---|---|---|
| <id> | <id> | direct | <n> |

## 5. Dependencies

| From | To | Kind | External | Target equivalent |
|---|---|---|---|---|
| <file> | <file or package> | import | no | <library or gap> |

## 6. Translation Notes (only if translating)

- Type mapping decisions
- Memory, ownership, async and error-model decisions
- Trap list and unsafe blocks
- Verification evidence: golden, differential and property tests
- Known behavior differences
