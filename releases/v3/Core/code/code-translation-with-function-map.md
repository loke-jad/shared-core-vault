---
id: "code-translation-with-function-map"
title: "Code Translation with Function Map (Parse, Explain, Translate, Verify)"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "code-translation-with-function-map.flow.json"
tags: ["playbook", "code"]
confidence: "medium"
reviewed_by: ""
---

# Code Translation with Function Map Playbook (Parse, Explain, Translate, Verify)

> **Researched December 29, 2026 (PT).** A granular guide for feeding in code (HTML, TypeScript, Rust, Python, C and others), building a function and symbol map with call graph and dependencies, writing plain-language explanations for each function, and optionally translating to a target language idiomatically with verification and incremental migration. Includes an agent-friendly output spec.

---

## 1. End-to-End Flowchart (55 Nodes)

```mermaid
flowchart TD
  s1(["s1: Start a code-understanding or translation job: record the repository or files, source l..."])
  s2["s2: P1 Inventory: list files by language, size and generated or vendored status; find the b..."]
  s3["s3: P1 Toolchain: install tree-sitter with grammars for each language, Universal Ctags, and..."]
  s4[["s4: P1 Extract structure with complementary indexers"]]
  s5["s5: Parse every file with tree-sitter into concrete syntax trees; run queries to capture fu..."]
  s6["s6: Use language servers for definitions, references, hover types and call hierarchy (callH..."]
  s7["s7: Where available, generate a SCIP index for precise cross-file definitions and reference..."]
  s8["s8: Generate a Universal Ctags index as a quick cross-check that no symbol was missed by th..."]
  s9["s9: P2 Symbol table: merge the extractors into one list with stable ids (language:path:qual..."]
  s10["s10: P2 Graphs: build the call graph (caller to callee), the import and module dependency gr..."]
  s11{"s11: Does every source file parse without errors, and is at least 95% of call sites resolved..."}
  s12["s12: Repair: add missing grammars, fix build configuration so language servers can load the ..."]
  s13[/"s13: Go back to structure extraction after repair, up to 3 rounds"/]
  s14["s14: Freeze the structural map and record extractor versions and the commit hash in its meta..."]
  s15["s15: P3 Explain each function in plain language: purpose, inputs, outputs, side effects (I/O..."]
  s16["s16: P3 Explain each module and file: responsibility, public interface, dependencies, and ho..."]
  s17{"s17: Will an AI agent produce or extend the explanations?"}
  s18["s18: Give the agent the structural map, source spans and the output spec (function-map.schem..."]
  s19["s19: Write explanations by hand from the code, doc comments and tests, following the same ou..."]
  s20["s20: P3 Review a sample of explanations (all public API symbols plus a random 10%) against t..."]
  s21{"s21: Did the sampled explanations match the code with no wrong side effects, inputs or outputs?"}
  s22["s22: Correct the explanations, add missing fields, and widen the sample; limit to 3 correcti..."]
  s23[/"s23: Go back to the explanation review after corrections, up to 3 rounds"/]
  s24["s24: Accept the function map; render the Markdown report with an overview, module summaries,..."]
  s25{"s25: Is the goal explanation only, or translation into a target language?"}
  s26["s26: Publish the function map JSON and Markdown report next to the code, and link each entry..."]
  s27(["s27: Function map and explanations delivered; no translation requested"])
  s28["s28: Choose the target language and its idioms; decide what stays the same (behavior, public..."]
  s29["s29: P4 Write a mapping guide: type mapping (e.g. nullable values to Option, dynamic objects..."]
  s30[["s30: P4 Plan the hard semantic differences in parallel"]]
  s31["s31: Memory and ownership: map manual or garbage-collected memory to the target model (e.g. ..."]
  s32["s32: Async and concurrency: map event loops, promises, threads and callbacks to the target's..."]
  s33["s33: Error handling: map exceptions, error codes and null returns to the target idiom (Resul..."]
  s34["s34: Library equivalents: for each dependency, pick a maintained target equivalent or plan a..."]
  s35["s35: P4 Trap list: record undefined-behavior and unsafety risks, such as integer overflow, o..."]
  s36{"s36: Which translation approach fits the source and target?"}
  s37["s37: Use a rule-based transpiler where one exists, e.g. C2Rust for C to unsafe Rust followed..."]
  s38["s38: Use an LLM-assisted translation per module, giving it the function map entry, mapping g..."]
  s39["s39: Rewrite by hand from the function map when behavior is subtle or no tool fits; keep the..."]
  s40["s40: P5 Migration order: use the dependency graph to port leaves first, and apply the strang..."]
  s41["s41: P5 Unit: translate the next module, keeping its public interface identical, and compile..."]
  s42["s42: P5 Golden outputs: capture inputs and outputs from the original code (characterization ..."]
  s43[["s43: P5 Verify the translated unit in parallel"]]
  s44["s44: Differential testing: run the original and translated code on the same inputs, includin..."]
  s45["s45: Property-based testing: state invariants (round-trips, ordering, bounds) and let Hypoth..."]
  s46["s46: Static checks: run the target's linters (e.g. clippy), sanitizers or Miri for unsafe Ru..."]
  s47{"s47: Does the translated unit match the original on all golden, differential and property te..."}
  s48["s48: Fix the mismatch, add the failing input as a regression test, and note the cause in the..."]
  s49[/"s49: Go back to verification after the fix, up to 5 rounds per unit"/]
  s50["s50: Integrate the unit behind the stable interface, run the full test suite, and switch tra..."]
  s51{"s51: Are there modules left to translate?"}
  s52[/"s52: Go back to the next unit, repeating once per module until all are ported (limit: one pa..."/]
  s53["s53: Remove the old implementation only after the new one has run in production or acceptanc..."]
  s54["s54: P6 Document: update the function map for the target code, write a migration report (map..."]
  s55(["s55: Code mapped, explained, translated where requested, verified against the original, and ..."])
  s1 --> s2
  s2 --> s3
  s3 --> s4
  s4 -->|"Syntax (tree-sitter)"| s5
  s6 --> s7
  s4 -->|"Semantics (LSP / SCIP)"| s6
  s4 -->|"Fast outline (ctags)"| s8
  s5 --> s9
  s7 --> s9
  s8 --> s9
  s9 --> s10
  s10 --> s11
  s12 --> s13
  s11 -->|"No: repair extraction"| s12
  s11 -->|"Yes: structure complete"| s14
  s14 --> s15
  s15 --> s16
  s16 --> s17
  s17 -->|"Yes: agent run"| s18
  s17 -->|"No: human authoring"| s19
  s18 --> s20
  s19 --> s20
  s20 --> s21
  s22 --> s23
  s21 -->|"No: correct"| s22
  s21 -->|"Yes: map accepted"| s24
  s24 --> s25
  s26 --> s27
  s25 -->|"Explain only"| s26
  s25 -->|"Translate"| s28
  s28 --> s29
  s29 --> s30
  s30 -->|"Memory & ownership"| s31
  s30 -->|"Async & concurrency"| s32
  s33 --> s34
  s30 -->|"Errors & libraries"| s33
  s31 --> s35
  s32 --> s35
  s34 --> s35
  s35 --> s36
  s36 -->|"Rule-based transpiler"| s37
  s36 -->|"LLM-assisted with verification"| s38
  s36 -->|"Manual rewrite"| s39
  s37 --> s40
  s38 --> s40
  s39 --> s40
  s40 --> s41
  s41 --> s42
  s42 --> s43
  s43 -->|"Differential tests"| s44
  s43 -->|"Property-based tests"| s45
  s43 -->|"Static checks"| s46
  s44 --> s47
  s45 --> s47
  s46 --> s47
  s48 --> s49
  s47 -->|"No: fix translation"| s48
  s47 -->|"Yes: integrate unit"| s50
  s50 --> s51
  s51 -->|"Yes: next module"| s52
  s51 -->|"No: all ported"| s53
  s53 --> s54
  s54 --> s55
  s13 -.->|loop| s4
  s23 -.->|loop| s20
  s49 -.->|loop| s43
  s52 -.->|loop| s41
```

---

## 2. Extraction Tools

| Tool | Gives you | Use it for | Link |
|---|---|---|---|
| **tree-sitter** | Concrete syntax trees and queries for many languages, tolerant of errors | Finding functions, classes, imports, HTML elements | [tree-sitter](https://tree-sitter.github.io/tree-sitter/) |
| **Language servers (LSP)** | Definitions, references, types, call hierarchy | Resolving which symbol a call refers to | [LSP spec](https://microsoft.github.io/language-server-protocol/) |
| **SCIP** | Precise cross-file code intelligence index | Stored, reproducible cross-references | [SCIP](https://github.com/scip-code/scip) |
| **Universal Ctags** | Fast symbol outline | Cross-checking coverage | [Universal Ctags](https://github.com/universal-ctags/ctags) |
| **Kythe / Joern** | Cross-language indexes / code property graphs | Large multi-language repos, deeper data-flow analysis | [Kythe](https://kythe.io/), [Joern CPG](https://docs.joern.io/code-property-graph/) |
| **ts-morph** | TypeScript compiler API wrapper | Reading and rewriting TS ASTs for codemods | [ts-morph](https://github.com/dsherret/ts-morph) |

Syntax alone (tree-sitter, ctags) finds declarations; semantics (LSP, SCIP) resolves references. Merge both.

---

## 3. Agent-Friendly Output Spec

- [function-map.schema.json](function-map.schema.json): JSON Schema (2020-12) for the map: metadata, files, symbols with explanations (purpose, inputs, outputs, side effects, errors), call graph and dependencies, plus optional translation status.
- [function-map.example.json](function-map.example.json): a small valid example.
- [function-map-report-template.md](function-map-report-template.md): the Markdown report layout for humans.

Agent rules: one record per symbol; stable ids of the form <code>language:path:qualified_name:start_line</code>; cite source spans as evidence; mark confidence; never describe behavior that is not backed by a cited span. Validate the JSON against the schema before accepting it.

---

## 4. Translation Concerns by Area

| Area | Typical mapping | Trap |
|---|---|---|
| Types | nullable to Option; dynamic objects to structs; union types to enums | Implicit coercion in JavaScript changes results |
| Numbers | JS number to integer cents or f64; C int widths | Overflow behavior differs; Rust panics in debug, wraps in release |
| Memory | manual or GC memory to ownership and borrowing | Shared mutable state, aliasing, lifetimes ([Ownership](https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html)) |
| Async | promises/event loop to async runtime; threads to target model | Ordering, cancellation and error propagation |
| Errors | exceptions, codes, null to Result and ? | Lost error paths ([Error handling](https://doc.rust-lang.org/book/ch09-00-error-handling.html)) |
| Unsafe | keep unsafe blocks minimal and documented | Undefined behavior ([Rustonomicon](https://doc.rust-lang.org/nomicon/)) |
| Libraries | maintained target equivalent or wrapper | Subtle behavior differences |
| HTML | structure, semantics, scripts and styles | DOM injection, inline handlers |

**Approaches:** rule-based transpilers such as [C2Rust](https://github.com/immunant/c2rust) (C to unsafe Rust, then refactor toward safe Rust), LLM-assisted translation per module with the function map and tests as context, or manual rewrite. Interop tools such as [Crubit](https://github.com/google/crubit) can bridge C++ and Rust instead of translating.

**Verification:** golden characterization outputs, differential testing of old vs new, property-based tests ([Hypothesis](https://hypothesis.readthedocs.io/), [proptest](https://github.com/proptest-rs/proptest), [fast-check](https://fast-check.dev/)), and static checks. **Migration:** port leaves first and use the [strangler fig pattern](https://martinfowler.com/bliki/StranglerFigApplication.html) to replace one module at a time behind a stable interface.

### Notable recommendations

- Combine tree-sitter syntax with LSP/SCIP semantics; use ctags as a coverage cross-check.
- Require explanations to cover side effects and error paths, and review a sample against the code before accepting the map.
- Use the JSON schema plus Markdown report so agents and humans produce comparable maps.
- Translate module by module in dependency order, verifying each with golden, differential and property tests before switching callers.
- Write the trap list (overflow, coercion, undefined behavior, unsafe) before translating, not after bugs appear.

---

## 5. Complete 55-Node Step-by-Step Playbook Reference

| ID | Type | Where | Step |
|---|---|---|---|
| s1 | trigger | main line | Start a code-understanding or translation job: record the repository or files, source languages (HTML, TypeScript, Rust, Python, C and others), the goal (explain only, or translate to a target language), and constraints |
| s2 | step | main line | P1 Inventory: list files by language, size and generated or vendored status; find the build system, dependency manifests, tests and entry points; pin the commit so the map refers to one revision |
| s3 | step | main line | P1 Toolchain: install tree-sitter with grammars for each language, Universal Ctags, and the language servers for the repo (e.g. rust-analyzer, typescript-language-server, pyright) ([https://tree-sitter.github.io/tree-sitter/](https://tree-sitter.github.io/tree-sitter/)) |
| s4 | parallel | main line | P1 Extract structure with complementary indexers |
| s5 | step | s4 → Syntax (tree-sitter) | Parse every file with tree-sitter into concrete syntax trees; run queries to capture functions, methods, classes, types, imports, exports and HTML elements with ids or event handlers ([https://github.com/tree-sitter/tree-sitter](https://github.com/tree-sitter/tree-sitter)) |
| s6 | step | s4 → Semantics (LSP / SCIP) | Use language servers for definitions, references, hover types and call hierarchy (callHierarchy/incomingCalls, outgoingCalls), which resolve types and overloads that syntax alone cannot ([https://microsoft.github.io/language-server-protocol/](https://microsoft.github.io/language-server-protocol/)) |
| s7 | step | s4 → Semantics (LSP / SCIP) | Where available, generate a SCIP index for precise cross-file definitions and references, and store it beside the map ([https://github.com/scip-code/scip](https://github.com/scip-code/scip)) |
| s8 | step | s4 → Fast outline (ctags) | Generate a Universal Ctags index as a quick cross-check that no symbol was missed by the other extractors ([https://github.com/universal-ctags/ctags](https://github.com/universal-ctags/ctags)) |
| s9 | step | main line | P2 Symbol table: merge the extractors into one list with stable ids (language:path:qualified_name:start_line), kind, signature, visibility, doc comments and source span |
| s10 | step | main line | P2 Graphs: build the call graph (caller to callee), the import and module dependency graph, and type relationships; mark recursion, dynamic dispatch, callbacks and unresolved dynamic calls |
| s11 | decision | main line | Does every source file parse without errors, and is at least 95% of call sites resolved to a symbol or marked external? |
| s12 | step | s11 → No: repair extraction | Repair: add missing grammars, fix build configuration so language servers can load the project, or mark generated files as excluded with a reason; limit to 3 repair rounds |
| s13 | goto | s11 → No: repair extraction | Go back to structure extraction after repair, up to 3 rounds (loops to s4) |
| s14 | step | s11 → Yes: structure complete | Freeze the structural map and record extractor versions and the commit hash in its metadata |
| s15 | step | main line | P3 Explain each function in plain language: purpose, inputs, outputs, side effects (I/O, state, network, DOM), errors raised or returned, invariants, and callers; cite line spans |
| s16 | step | main line | P3 Explain each module and file: responsibility, public interface, dependencies, and how it fits the program; summarize HTML structure and the scripts and styles it loads |
| s17 | decision | main line | Will an AI agent produce or extend the explanations? |
| s18 | step | s17 → Yes: agent run | Give the agent the structural map, source spans and the output spec (function-map.schema.json); require one JSON record per symbol and forbid claims without a cited span |
| s19 | step | s17 → No: human authoring | Write explanations by hand from the code, doc comments and tests, following the same output spec so results stay comparable |
| s20 | step | main line | P3 Review a sample of explanations (all public API symbols plus a random 10%) against the code; check side effects and error paths, which are the most commonly missed |
| s21 | decision | main line | Did the sampled explanations match the code with no wrong side effects, inputs or outputs? |
| s22 | step | s21 → No: correct | Correct the explanations, add missing fields, and widen the sample; limit to 3 correction rounds |
| s23 | goto | s21 → No: correct | Go back to the explanation review after corrections, up to 3 rounds (loops to s20) |
| s24 | step | s21 → Yes: map accepted | Accept the function map; render the Markdown report with an overview, module summaries, per-function entries, call graph and dependency tables |
| s25 | decision | main line | Is the goal explanation only, or translation into a target language? |
| s26 | step | s25 → Explain only | Publish the function map JSON and Markdown report next to the code, and link each entry to its source span |
| s27 | end | s25 → Explain only | Function map and explanations delivered; no translation requested |
| s28 | step | s25 → Translate | Choose the target language and its idioms; decide what stays the same (behavior, public API, data formats) and what may change (internal structure, libraries) |
| s29 | step | main line | P4 Write a mapping guide: type mapping (e.g. nullable values to Option, dynamic objects to typed structs), collections, strings and encodings, numeric widths and overflow |
| s30 | parallel | main line | P4 Plan the hard semantic differences in parallel |
| s31 | step | s30 → Memory & ownership | Memory and ownership: map manual or garbage-collected memory to the target model (e.g. Rust ownership and borrowing), and plan how shared mutable state becomes explicit ([https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html](https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html)) |
| s32 | step | s30 → Async & concurrency | Async and concurrency: map event loops, promises, threads and callbacks to the target's model (async/await runtime, goroutines, threads), keeping ordering and cancellation behavior |
| s33 | step | s30 → Errors & libraries | Error handling: map exceptions, error codes and null returns to the target idiom (Result and ? in Rust, typed errors), and list every error path from the function map ([https://doc.rust-lang.org/book/ch09-00-error-handling.html](https://doc.rust-lang.org/book/ch09-00-error-handling.html)) |
| s34 | step | s30 → Errors & libraries | Library equivalents: for each dependency, pick a maintained target equivalent or plan a wrapper; record gaps where behavior differs |
| s35 | step | main line | P4 Trap list: record undefined-behavior and unsafety risks, such as integer overflow, out-of-bounds access, uninitialized memory, data races, implicit type coercion in JavaScript, and DOM injection in HTML ([https://doc.rust-lang.org/nomicon/](https://doc.rust-lang.org/nomicon/)) |
| s36 | decision | main line | Which translation approach fits the source and target? |
| s37 | step | s36 → Rule-based transpiler | Use a rule-based transpiler where one exists, e.g. C2Rust for C to unsafe Rust followed by refactoring toward safe Rust; expect mechanical output that needs cleanup ([https://github.com/immunant/c2rust](https://github.com/immunant/c2rust)) |
| s38 | step | s36 → LLM-assisted with verification | Use an LLM-assisted translation per module, giving it the function map entry, mapping guide and tests; use structural tools such as ts-morph to read or rewrite TypeScript ASTs for codemods ([https://github.com/dsherret/ts-morph](https://github.com/dsherret/ts-morph)) |
| s39 | step | s36 → Manual rewrite | Rewrite by hand from the function map when behavior is subtle or no tool fits; keep the map open as the checklist of functions to port |
| s40 | step | main line | P5 Migration order: use the dependency graph to port leaves first, and apply the strangler pattern: route one module or endpoint at a time to the new code behind a stable interface ([https://martinfowler.com/bliki/StranglerFigApplication.html](https://martinfowler.com/bliki/StranglerFigApplication.html)) |
| s41 | step | main line | P5 Unit: translate the next module, keeping its public interface identical, and compile or type-check it with warnings treated as errors |
| s42 | step | main line | P5 Golden outputs: capture inputs and outputs from the original code (characterization tests) before changing behavior, and replay them against the translation |
| s43 | parallel | main line | P5 Verify the translated unit in parallel |
| s44 | step | s43 → Differential tests | Differential testing: run the original and translated code on the same inputs, including golden cases and fuzzed inputs, and compare outputs, errors and side effects |
| s45 | step | s43 → Property-based tests | Property-based testing: state invariants (round-trips, ordering, bounds) and let Hypothesis, proptest or fast-check search for counterexamples ([https://hypothesis.readthedocs.io/](https://hypothesis.readthedocs.io/)) |
| s46 | step | s43 → Static checks | Static checks: run the target's linters (e.g. clippy), sanitizers or Miri for unsafe Rust, and a type checker; review every unsafe block against the trap list |
| s47 | decision | main line | Does the translated unit match the original on all golden, differential and property tests with no new static-check findings? |
| s48 | step | s47 → No: fix translation | Fix the mismatch, add the failing input as a regression test, and note the cause in the mapping guide; limit to 5 fix rounds per unit, then flag for manual rewrite |
| s49 | goto | s47 → No: fix translation | Go back to verification after the fix, up to 5 rounds per unit (loops to s43) |
| s50 | step | s47 → Yes: integrate unit | Integrate the unit behind the stable interface, run the full test suite, and switch traffic or callers to it |
| s51 | decision | main line | Are there modules left to translate? |
| s52 | goto | s51 → Yes: next module | Go back to the next unit, repeating once per module until all are ported (limit: one pass per module) (loops to s41) |
| s53 | step | s51 → No: all ported | Remove the old implementation only after the new one has run in production or acceptance tests for the agreed period |
| s54 | step | main line | P6 Document: update the function map for the target code, write a migration report (mapping decisions, behavior differences, unsafe blocks, test evidence) and an architecture note |
| s55 | end | main line | Code mapped, explained, translated where requested, verified against the original, and documented |

---

## 6. Links Index (12 links used in the flow)

- https://tree-sitter.github.io/tree-sitter/
- https://github.com/tree-sitter/tree-sitter
- https://microsoft.github.io/language-server-protocol/
- https://github.com/scip-code/scip
- https://github.com/universal-ctags/ctags
- https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html
- https://doc.rust-lang.org/book/ch09-00-error-handling.html
- https://doc.rust-lang.org/nomicon/
- https://github.com/immunant/c2rust
- https://github.com/dsherret/ts-morph
- https://martinfowler.com/bliki/StranglerFigApplication.html
- https://hypothesis.readthedocs.io/
