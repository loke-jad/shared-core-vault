# Code Translation with Function Map Playbook

Feeding in code (HTML, TypeScript, Rust, Python and others), parsing it, building a function and symbol map with call graph and dependencies, explaining each function in plain language, optionally translating to a target language idiomatically, verifying with tests, and migrating incrementally. Includes an agent-friendly output spec.

## Included Files

1. `code-translation-with-function-map.flow.json` — Flow Builder JSON (format flow/2), validated with 0 errors and 0 warnings. Import it in Flow Builder through the step box or Import JSON. 55 nodes, 67 edges.
2. `code-translation-with-function-map.md` — Readable guide with a Mermaid flowchart, reference tables, notable recommendations, the full step table, and a links index.
3. `README.md` — This quick-start index.
4. `function-map.schema.json` — JSON Schema (2020-12) for the agent-friendly function map.
5. `function-map.example.json` — Small example function map that validates against the schema.
6. `function-map-report-template.md` — Markdown report template for the function map.

The combined bundle of all four flows (format flow-set/1) is `../new-flows-dec29-all.flow.json`.
