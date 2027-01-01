# Heutagogy v2 closed loop (readable companion)

Companion to heutagogy-v2-loop.flow.json. The JSON is the exact Flow Builder format (flow-set/1 holding six flow/2 flows). This document describes the same pipeline in reading order. Source design: ../lumen-heutagogy-v2-design.md.

## How to open it in Flow Builder

Paste the whole contents of heutagogy-v2-loop.flow.json into the step box and press Enter. Flow Builder reports "Opened 6 flows." Use the flow name to switch between them. The five subflows must be imported together with the main flow, because a step that says Run the "Name" flow is matched by name, and Check flags a missing linked flow.

| Flow | Nodes | Role |
|---|---|---|
| Heutagogy v2 Closed Loop | 19 | Main flow. Sets up hygiene, then calls Round 1, Stage 2 and Round 2, then optionally runs ablation arms A1-A6 with skip and stop paths. |
| Heutagogy v2 Round 1 Practice | 52 | Practice loop with a per-task consult cap, skip exit, manual, buddy ladder, memory, variants and the quota gate. |
| Heutagogy v2 Stage 2 Training | 19 | Hardware precheck, then domain-balanced, rank-32, KL-anchored learner_pte update, probes and Capability Ledger. |
| Heutagogy v2 Round 2 Eval | 26 | Held-out evaluation with zero leakage, eligibility gate and metric logging. |
| Heutagogy v2 Manual Lookup | 15 | consult_manual(domain_key, query) with phase rules and consult budgets. |
| Heutagogy v2 Buddy Ladder | 20 | critic_pte hint ladder, rungs 1 to 3, with a per-round max rung. |

Domain keys (9): python, javascript, c, bash, sysadmin, organization, logic, extrapolation, sports_betting.
Slots: base, critic_pte, learner_pte.

## 1. Main flow: Heutagogy v2 Closed Loop

1. Trigger: when the operator starts the heutagogy v2 closed-loop run.
2. Set up domain keys, per-stage touched-ID logging, leak_check and a neutral base-restore probe string.
3. Run the Round 1 Practice flow.
4. Run the Stage 2 Training flow.
5. Run the Round 2 Eval flow.
6. Run ablation arms A1-A6? If skipped, keep the main-eval results.
7. If running, loop A1-A6 (up to 6 arms). After each arm, continue, skip the next arm, or stop remaining arms.
8. Stop.

## 2. Round 1 Practice Loop

1. Load G1_int8 Qwen3-8B with the base and critic_pte slots. Run the practice/eval overlap check.
2. Build the practice pool: 24 PRACTICE_TASKS plus verifier-checked variants in practice_variants/<domain_key>. Hold back 2-3 variants per domain key as probes.
3. Set practice round = 1 (up to 4 rounds).
4. Put on the menu every unsolved practice task whose domain key is below its trace quota.
5. Learner choice: pick, consult_manual, or skip.
   - consult_manual: if this task still has consult budget (P1-P2: up to 3, P3+: 1), run Manual Lookup, then go back to the learner choice. If the budget is used, force pick or skip.
   - skip: mark the task skipped for this round. If unskipped menu tasks remain, go back to the learner choice (up to remaining menu size). If every remaining task was skipped, go to round reflection.
   - pick: continue.
6. Record the chosen task's domain key.
7. Offer domain-scoped memory: competence cards of the same domain key plus capability cards, BM25 cutoff, at most 2.
8. Independent first attempt on the base slot. The learner may choose a strategy. A strategy note is shown if plan_then_solve is slower and worse in this domain key.
9. Run the execution verifier (unit tests, node, gcc, bash, JSON checks).
10. Did the independent attempt pass?
    - Yes: harvest 1 direct_pass trace with the clean direct prompt.
    - No: is manual or buddy support still available for this task this round?
      - Manual: run Manual Lookup.
      - Buddy hint: run Buddy Ladder.
      - None left: mark the task for retry in a later round with less support.
      - Then make a repair attempt with whatever support was granted, and verify the repair.
      - Repair passed: harvest repair_pass and distilled_solve traces, record assisted_rung. Training uses the clean direct prompt.
      - Repair failed: is a higher buddy rung allowed this round (up to 3 rungs)? If yes, run Buddy Ladder at the next rung and go back to the repair attempt. If no, record the failure cause for the anti-pattern card.
11. Write memory cards: PASS lessons (scope competence or capability) and verified failure anti-patterns, keyed by domain key.
12. Update the Capability Ledger counts for this domain key: attempts, passes, traces, strategy time.
13. Are menu tasks left this round? If yes, go back to the learner choice.
14. Double-loop reflection: show the ledger and let the learner write 2-3 policy notes as capability cards.
15. Generate practice variants for domain keys below quota. Keep a variant only if its reference solution passes its verifier, garbage fails, and the leak check is clean. This is the nonlinear retry path.
16. Quota gate: has every domain key reached its quota of 4-6 verified traces (up to 4 rounds)?
    - Yes: Round 1 complete. Freeze harvested traces and memory cards.
    - No: have 4 practice rounds been used?
      - Yes: log the domain keys still below quota. Stage 2 trains only qualifying domain keys.
      - No: next practice round. Fade the manual budget and the buddy max rung, then go back to building the menu.
17. Return to the pipeline.

Fading: manual consults per task are 3 in practice rounds P1-P2 and 1 from P3. The buddy max rung is 3 in P1, 2 in P2 and 1 from P3.

## 3. Stage 2 Training and Probing

1. Trigger: when Round 1 practice is complete.
2. Does any domain key have fewer than 2 verified traces? If yes, exclude that domain key from learner_pte training and log the gap. If no, keep all domain keys.
3. Cache L30 prefix hidden states for the traces plus 8 KL anchor texts.
4. RAM guard: would peak RSS exceed 14.6 GiB (more than about 64 cached traces)? If yes, spill cached prefixes to disk and reload per batch. If no, keep them in RAM.
5. Train rank-32 FoldedDeltaGate on L30/L33 gate_proj, 28 steps, KL weight 0.20, sampling uniform over domain keys (balanced batch).
6. Down-weight buddy-assisted traces by 1/(1 + assisted_rung).
7. Fold deltas to BF16 and write a NEW 12-slot backing file learner_pte_v2. Keep the v1 file untouched.
8. Verify base slots 0-7 and critic slots 8-9 are byte-identical. Measure general PPL and flip latency.
9. Probe the held-back practice variants per domain key on base, critic_pte and learner_pte (about 80 greedy generations).
10. Build the Capability Ledger: verified traces, probe passes per slot, Beta(1,1) posterior, lift vs base, accuracy per minute per strategy.
11. End-of-round double-loop reflection: the learner reads the ledger and writes routing and strategy policy notes.
12. Return to the pipeline.

## 4. Round 2 Held-Out Evaluation (zero leakage)

1. Trigger: when Stage 2 and the Capability Ledger are complete.
2. Freeze decoding (greedy), caps 1024/1024/256, 40 turns and seed. Load base, critic_pte and learner_pte_v2.
3. Which eval arm is running?
   - Primary closed-book: manual OFF and buddy OFF for all 36 held-out tasks.
   - Open-book (optional, separate): allow 1 costed manual consult per task; buddy stays OFF; report separately.
4. Take the next held-out task (the learner may choose order) and compute its domain key.
5. Ask the router for slot and strategy, showing the Slot Manifest for this domain key.
6. Did the router JSON parse?
   - No: fallback to the best probe slot among eligible slots. Ties go to base, never to learner_pte.
   - Yes: is the requested slot eligible? learner_pte needs at least 4 traces, at least 2 probes and lift >= 0, from the Capability Ledger.
     - Yes: keep the requested slot.
     - No: veto. Use base or critic_pte by probe posterior, and log the veto.
7. Filter proposed recall_ids: same-domain competence cards or capability cards, BM25 >= cutoff, at most 2. May return none.
8. Solve on the gated slot with the chosen strategy, then run the execution verifier.
9. Did the attempt pass?
   - Yes: record the first-attempt pass.
   - No: unaided repair as in v1 (buddy OFF). The repair slot passes through the same eligibility gate. Verify the repair.
10. Log task outcome, slot requested and used, vetoes, strategy, recalls and timings.
11. Are held-out tasks left (36 tasks, up to 40 turns)? If yes, go back to the next held-out task.
12. Write metrics: passes out of 36, coding out of 16 by language, paired per-task table vs v1 and R4 baselines, veto rate, cross-domain recall count.
13. Write integrity data: leak-check results, backing SHA-256, base-restore diff on a neutral probe string, peak RSS.
14. Stop.

## 5. Manual Lookup subflow

1. Trigger: when a practice step calls consult_manual(domain_key, query).
2. Which phase is running?
   - Round 2 closed-book eval: manual OFF. Return no entries and log "consult refused".
   - Round 2 open-book arm (optional): has this eval task used its 1 costed consult? If yes, refuse and log it. If no, charge 1 costed consult and continue.
   - Practice round: are consults left for this task this round (P1-P2: 3, P3+: 1)? If no, refuse and log it. If yes, charge 1 consult.
3. Search ONLY manuals/<domain_key>.json plus the general bucket, with BM25 over title, tags and text.
4. Does any manual card score above the BM25 minimum?
   - Yes: return the top 2 cards (max about 500 tokens) as Reference (manual) for the next solve or repair.
   - No: return nothing rather than an off-domain card.
5. Log the consult: task_id, domain_key, query, entry_ids, phase, round.
6. Return to the caller.

The manual cards are in manuals/. See manuals/index.json.

## 6. Buddy Ladder subflow

1. Trigger: when a practice attempt failed verification after an independent first try.
2. Is this Round 2 held-out eval? If yes, buddy OFF: use the v1 unaided repair path so results stay comparable. If no, continue.
3. Clean the verifier error: strip harness frames and tmp paths, keep the assertion diff.
4. Set rung = 1, or the next rung if an earlier hint on this task did not fix it.
5. Is rung above this round's max rung (P1: 3, P2: 2, P3+: 1)? If yes, no more hints this round: mark the task for retry in a later round.
6. Flip to the loaded critic_pte slot (about 0.007 ms, 0 extra RAM).
7. Which rung is requested (max 3 rungs)?
   - Rung 1: localize the fault and ask ONE Socratic question; no code.
   - Rung 2: give one API or edge-case nudge, at most one line of pseudo-code.
   - Rung 3: show ONE analogous micro-pattern from patterns/<domain_key> built from TRAIN_DEBUG_ITEMS, never this task.
8. Generate the hint on critic_pte, at most 120 tokens.
9. Does the hint contain the task's solution body? If yes, reject it and regenerate once as a question only. If no, keep it.
10. Hand the hint to the learner on its chosen slot for the repair attempt.
11. Return the hint and rung to the caller.

## Format notes

- Every goto has a loop edge, because Flow Builder ignores a goto field on the node.
- Parents are listed before their children.
- Loops carry limit wording ("up to 4 rounds", "up to 3 rungs", "up to 40 turns") so Check does not warn about a loop with no stated limit.
- Decisions with an otherwise empty branch contain an explicit continuation step.
- Details of the format are in flow-builder-schema.md.
