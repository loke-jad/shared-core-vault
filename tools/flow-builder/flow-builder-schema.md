# Flow Builder JSON schema (extracted from flow-builder.html)

Source: /workspace/weird-silicon-eval/flow-builder.html (80,969 bytes, mtime Dec 24 2026 12:08 PT). I only read it.
Method: I read the inline script (functions make, resolve, insert, wires, check, output, input, load) and then tested behaviour in headless Chrome. The tests ran against a scratch copy (/tmp/lumen-fb-copy.html), importing JSON through the step box the same way a user would ("Paste it back into the step box to reload it") and reading the Export tab and the Check tab. The probe script is tools/probe.mjs.

## 1. Two JSON shapes exist, and only one can be imported

| Shape | Where it appears | Importable? |
|---|---|---|
| **Export shape flow/2**: flat nodes plus edges | Export tab → JSON; "Save JSON"; "All flows" | **Yes** |
| **Set shape flow-set/1**: {format, flows:[flow/2, ...]} | "Save all" (All flows.json) | **Yes**, loads up to 100 flows |
| flow/1 | older export | Yes (same importer, regex ^flow/[12]$) |
| **Nested authoring shape**: {steps:[{kind, text, branches:[{label, steps:[...]}]}]} | internal model; the SHAPE prompt given to Claude for long descriptions | **No.** Importing it gives "That JSON isn't a flow from this builder." (tested) |

So every .flow.json here uses the **flat flow/2 export shape**. Where several flows belong together (a main flow plus the subflows it calls), they go in one **flow-set/1** file.

## 2. Export shape (function output)

~~~json
{
  "format": "flow/2",
  "name": "Flow name (<= 80 chars)",
  "start": "s1",
  "nodes": [
    {"id": "s1", "type": "trigger", "text": "When ...", "starts_by": "manual"},
    {"id": "s2", "type": "step", "text": "...", "automation": "optional, <= 80 chars"},
    {"id": "s3", "type": "decision", "text": "Question?", "branches": ["Yes", "No"], "rejoins_at": "s9"},
    {"id": "s4", "type": "step", "text": "...", "parent": "s3", "branch": 0},
    {"id": "s5", "type": "goto", "text": "Go back to ...", "goto": "s2", "parent": "s3", "branch": 1},
    {"id": "s6", "type": "parallel", "text": "At the same time", "branches": ["Path 1", "Path 2"], "join": "all"},
    {"id": "s7", "type": "step", "text": "Round 1 practice"},
    {"id": "s8", "type": "step", "text": "...", "parent": "s7"},
    {"id": "s9", "type": "wait", "text": "Wait 3 days", "wait": {"amount": 3, "unit": "days"}},
    {"id": "s10", "type": "step", "text": "Run the “Other flow” flow", "runs_flow": "Other flow"},
    {"id": "s11", "type": "end", "text": "Stop"}
  ],
  "edges": [
    {"from": "s1", "to": "s2", "type": "next"},
    {"from": "s3", "to": "s4", "type": "branch", "label": "Yes"},
    {"from": "s5", "to": "s2", "type": "loop"},
    {"from": "s6", "to": "...", "type": "parallel", "label": "Path 1"},
    {"from": "s7", "to": "s8", "type": "inside"}
  ]
}
~~~

Node types (KINDS): trigger, step, decision, parallel, wait, end, goto.

## 3. What the importer (functions input and load) actually reads

| Field | Read on import? | Notes |
|---|---|---|
| format | yes | Must match ^flow/[12]$, or be flow-set/1 at the top level. |
| name | yes | Cut to 80 chars. Default "Imported flow". |
| nodes | yes | **Only the first 500 nodes are kept; the rest are silently dropped** (tested with 520 nodes, which imported 500). |
| nodes[].type | yes | Unknown types silently become step (tested: "loop" became step). |
| nodes[].text | yes | Cut to **400 chars**. An empty text gets a default ("Untitled step", "Stop", "Go back", "Wait", "At the same time"). |
| nodes[].automation | yes | Cut to 80 chars. |
| nodes[].branches | yes, for decision and parallel | **Must be an array of strings.** Objects become the label "[object Object]" (tested). A decision keeps at most 6 labels and a parallel at most 10. A decision with fewer than 2 labels gets a "No" added; a parallel with fewer than 2 gets paths added. |
| nodes[].parent | yes | The id of the containing decision, parallel or step. |
| nodes[].branch | yes | The **0-based index** into the parent's branches. A numeric string works (tested). Out of range or missing falls back to branch 0. Children of a plain step (a nested subflow) have parent but no branch. |
| nodes[].id | used only as a key | **Ids are regenerated as s1..sN in node-array order.** Original ids only matter for matching parent and edge references. |
| edges[] | **only for goto targets** | For each edge whose from is a goto node, the importer sets goto.to = the node named by edge.to. All other edges are ignored and rebuilt from the tree on export. |
| nodes[].goto | **ignored** | Tested: a goto node with "goto": "b" but no loop edge imported as "points nowhere" (Check: BAD). |
| start, rejoins_at, join, wait, starts_by, runs_flow, suggested_automation, asks_for | ignored | These are derived again on export. |

## 4. Quirks, constraints and edge cases (all confirmed by testing unless marked "from code")

1. **goto targets come only from edges.** Every goto node needs {"from": <goto id>, "to": <target id>, "type": "loop"}. The node's own goto field is ignored on import.
2. **Parents must come before their children in the nodes array.** The importer looks up parent while it walks the array in order. A child listed before its parent is silently moved to the top level (tested: the "Yes" branch step jumped to the front, and Check warned "Nothing starts this flow").
3. **Nesting has two different mechanisms.**
   - *Nested subflow inside a step*: a step can hold child steps (parent = that step, edge type inside). The chart shows them collapsed behind "Show N inside". This groups steps but cannot be reused.
   - *Linked flow by name*: a step whose text is Run the “Name” flow (straight or curly quotes) calls another flow with that name, matched case-insensitively, and the newest one wins if names repeat. Check reports BAD "There's no flow called X" if it is missing. This is the reusable subflow mechanism, so the called flows must be imported together, which is what flow-set/1 is for.
4. **Limits:** 500 nodes per flow, 400 chars of text, 80 chars of name or automation, 90 chars per branch label, 6 decision branches, 10 parallel paths. From code: children deeper than 6 levels and lists longer than 60 items per container are dropped by make(). Keep nesting shallow.
5. **Ids must be unique within a flow.** With duplicates, the later node wins the key (tested: a goto to "x" landed on the second "x").
6. **Checker rules worth designing around** (Check tab):
   - BAD: a goto that points nowhere; a loop with no way out; a node that can never run; a goto that jumps out of a parallel lane; a linked flow that doesn't exist.
   - Warning: the first node is not a trigger; a loop whose cycle contains no limit wording. The limit regex is /\d+\s*(times|tries|attempts|retries)|max|up to|limit/i, matched against node text and branch labels in the cycle. **Put "up to N rounds" or "max" in the loop text** to avoid the warning.
   - Warning: an empty parallel lane; an empty decision branch (unless the decision has more than 2 branches or a branch ends in goto); a vague step (one word, or words like "handle", "process it", "etc"); a wait with no duration; duplicate step text in the same container; judgement words in a decision ("good", "ok", "enough", ...).
   - Automation guesses: words like "email", "check", "draft" or "commit" add a *suggested_automation* (Gmail, Claude, GitHub). This is cosmetic.
7. **A goto can jump forward** as well as backward (tested). It is drawn as a loop edge either way.
8. **A trigger that is not first is kept as a trigger on import** (tested in the child-before-parent case). The UI only converts misplaced triggers when steps are typed in. Keep exactly one trigger, first.
9. ends inside a parallel lane stop only that lane (warning). Avoid end inside parallel.
10. Import always creates **new** flows; it never replaces the current one. Importing the same file twice duplicates it.
11. Unknown extra fields on nodes are dropped silently (tested with note and meta). Don't rely on custom metadata surviving a round trip. Put explanations in the text, or keep them in the companion .md.
12. Branch children are ordered by their position in the nodes array, not by branch index. List them in branch order for readability.

## 5. Authoring rules used for the drafts in this folder

- Flat flow/2; multi-flow files use flow-set/1.
- Readable unique ids with a flow prefix (for example r1_pick), parents before children, nodes in visual order.
- Each goto has exactly one loop edge that points to an existing node in the same flow.
- Each loop has a visible limit ("up to 4 rounds", "max rung", "up to 3 attempts").
- Decisions are phrased as measurable questions and avoid judgement words.
- Step text is at most 400 chars and contains at least two words.
- Linked subflows are written as Run the “<exact flow name>” flow, and the target flow is in the same flow-set.
- Every flow starts with one trigger and every terminal path ends in end or goto.
