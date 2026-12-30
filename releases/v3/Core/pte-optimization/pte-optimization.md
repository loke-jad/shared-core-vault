---
id: "pte-optimization"
title: "PTE Optimization as Run (Qwen3-8B)"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "pte-optimization.flow.json"
tags: ["playbook","pte-optimization"]
confidence: "medium"
reviewed_by: ""
---

# PTE Optimization as Run (Qwen3-8B)

Readable companion to pte-optimization.flow.json. Import that whole file into Flow Builder by pasting it into the step box and pressing Enter. It is one flow-set/1 containing 7 flows.

The first six flows record executed work from /workspace/weird-silicon-eval: work/02-pte-tuning, pte-tuning-notes.md, pte-runs and q4-runs. The last flow, **Next: Strix Halo plan**, is a separate future proposal taken from lumen-pte-plan.md. The historical flows never link to it.

The decisions below group variants that were tried and show each outcome. They are a way of displaying the experimental history; they are not all single if-statements in the scripts.

## Results: SQL/JSON and Style-Math

Each benchmark used 64 NLL items per task, 24 general perplexity passages, and 24 greedy generation items per task with up to 96 new tokens.

| Configuration | Source | SQL/JSON exact | Style-Math exact | Average exact | General PPL shift, SQL / Math | Switch time | PSS | Peak RSS |
|---|---|---:|---:|---:|---|---|---:|---:|
| Upstream BF16 reference | work/02-pte-tuning/metrics.json | 83.33% | 95.83% | 89.58% | +0.72% / +0.60% | not directly comparable | — | full BF16 too large for this box |
| Initial Q4 | q4-runs/bench_q4_eval.json | 83.33% | 66.67% | 75.00% | +0.54% / -0.20% | cached switch about 0.003 ms + 785.6-1,217.7 ms dequant (live run) | not recorded | 9.96 GiB |
| G1 mixed int4/BF16 | q4-runs/bench_q4_tuned.json | 79.17% (19/24) | 91.67% (22/24) | 85.42% | +1.13% / +0.20% | 0.069-0.087 ms, 0 dequant | not recorded | 13.13 GiB |
| G1_int8 | q4-runs/bench_q4_max.json | 83.33% (20/24) | 95.83% (23/24) | 89.58% | +0.79% / +0.72% | 0.078-0.102 ms, 0 dequant | 12.19 GiB | 14.86 GiB |
| G1_int8 patched L30, L33 | q4-runs/bench_q4_patched.json | 83.33% (20/24) | 100.0% (24/24) | **91.67% (44/48)** | +1.12% / +0.61% | 0.108-0.150 ms, 0 dequant | **12.17 GiB** | 14.53 GiB |
| Alternative mid+late L21, L33 | q4-runs/proto_mid_late_slots.json | 83.33% (20/24) | 100.0% (24/24) | 91.67% (44/48) | PPL 4.5873 / 4.5684 (final rerun) | SQL 0.0574 ms in notes; Math 0.0719 ms in final rerun | 11.65 GiB | 13.36 GiB |

The PPL shifts for initial Q4, G1 and G1_int8 are relative to each configuration's own base.

## Results: critic, placement and multidomain experiments

| Experiment | Source | Result |
|---|---|---|
| CPU QAT probe | q4-runs/qat_probe_g1_int8.json | 3 steps, 21.310 / 12.944 / 11.093 s; peak PSS 13.87 GiB; no full CPU QAT run |
| Trained critic prototype 1A | q4-runs/proto_gen_critic_pte.json | SQL exact 19/24 before and after; caught 0 of 5 errors |
| Base few-shot critic prototype 1B | q4-runs/proto_gen_critic_base.json | SQL exact 20/24 before and after; 2 errors fixed, 2 correct answers broken |
| Mid+late L21/L33 | q4-runs/proto_mid_late_slots.json | Same exact match as L30/L33; Style-Math NLL 0.00470 on final rerun vs 0.00134 for L30/L33 |

| Multidomain regime | Token caps | Passed |
|---|---|---:|
| R1 single-shot, base | 240 | 5/36 |
| R2 repair on base | 240 | 8/36 |
| R3 repair on critic_pte | 240 | 7/36 |
| R4 self-directed, base + critic_pte | 240 | 10/36 |
| R4 self-directed, base + critic_pte | 1024 solve / 1024 repair / 256 plan | 13/36 |
| Closed loop Round 1 practice, base + critic_pte | 1024 / 1024 / 256 | 17/24; 25 traces harvested |
| Closed loop Round 2 held-out, base + critic_pte + learner_pte | 1024 / 1024 / 256 | **9/23, incomplete**; earlier 1024-token R4 passed 10 on the same 23 tasks |

## Slot layouts

| Backing file | Slots |
|---|---|
| pte-runs/backing/qwen3_8b_wg_8layers.bin | 8 original BF16 gate_proj layers: 12, 15, 18, 21, 24, 27, 30, 33 |
| q4-runs/qwen3_8b_wg_8layers_patched.bin | 0-7 base; 8-9 SQL L30/L33; 10-11 Style-Math L30/L33 |
| q4-runs/qwen3_8b_wg_mid_late_proto.bin | 12 slots; alternative patch on L21/L33 |
| q4-runs/qwen3_8b_wg_multidomain_critic.bin | 0-7 base; 8-9 critic_pte L30/L33 |
| q4-runs/qwen3_8b_wg_heutagogical_learner.bin | 0-7 base; 8-9 critic_pte L30/L33; 10-11 learner_pte L30/L33 |

The original backing file remained read-only. Its recorded SHA-256 is b39561f7971b83172d4a57bb404b26f3c2bbba55da6c87ab069fac847fb6816e.

## Step by step


### PTE Optimization as Run (Qwen3-8B) (8 nodes)

- **Start:** When reconstructing the 02-pte-tuning optimization actually run on Qwen3-8B `t1`
- Historical record of executed 02-pte-tuning work, from its scripts, pte-runs and q4-runs. Future proposals are kept apart in the unlinked Strix Halo flow. `s2`
- Run the “PTE 1 BF16 Adapters and MMU Switching” flow `s3`
- Run the “PTE 2 CPU Quantization to G1_int8” flow `s4`
- Run the “PTE 3 Late-Layer Patch and Slot Prototypes” flow `s5`
- Run the “PTE 4 Multidomain Critic and Regimes” flow `s6`
- Run the “PTE 5 Closed-Loop Learner Rounds” flow `s7`
- **End:** Stop at the recorded state: Round 2 held-out eval incomplete, 9/23 passed, 13 of 36 tasks not run `e8`

### PTE 1 BF16 Adapters and MMU Switching (21 nodes)

- **Start:** When starting from the upstream weird-silicon 02-pte-tuning baseline (063d4e43) `t9`
- Upstream repo run, recorded in metrics.json: original BF16 PTE adapters were trained on an RTX 3090 24 GiB and the C demo ran on AMD EPYC 7642; local experiments came later on an 8-vCPU CPU box. `s10`
- build_datasets.py writes sql_train.json and math_train.json (320 each), sql_test.json and math_test.json (64 each); general_calib.json and general_eval.json hold 24 passages each. `s11`
- inspect_geometry.py recorded Qwen3-8B gate_proj geometry: 12,288 x 4,096 BF16 = 96 MiB = 24,576 pages of 4 KiB, 2 pages per row. `s12`
- train_eval.py and pte_module.PTEGateLinear trained separate sql_json and style_math PTE adapters in swap mode on 8 gate_proj layers: 12, 15, 18, 21, 24, 27, 30, 33. `s13`
- Hyperparameters of the original adapter training: train_eval.py defaults are 200 steps, grad_accum 4, lr 0.08, groups of 32, budget 4092, lambda_kl 0.15. Exact flags used for the shipped adapters are (unconfirmed). `s14`
- pte_module.prune_to_budget and export_pte_file saved the adapters: SQL 2,919 swaps (23,384 B), Style-Math 2,303 swaps (18,456 B); training took 193.14 s and 188.21 s. `s15`
- **Decision:** Upstream BF16 comparison recorded in metrics.json? `d21`
  - *Learned PTE swaps*
    - PTE kept: SQL NLL 1.71692 to 0.03077, exact 83.33%; Style-Math NLL 1.23478 to 0.00427, exact 95.83%; general PPL +0.72% / +0.60%. `s16`
  - *Random PTE control*
    - **End:** train_eval.run_random_pte_control: 32 KiB random swaps gave 0.0% exact match and +1.90% general PPL; control only. `e17`
  - *LoRA rank-8 baseline*
    - **End:** LoRA reference only: SQL exact 91.67%, Style-Math exact 100%, but 2,048 KiB; PTE adapters were 89.68x and 113.63x smaller. `e18`
  - *Qwen3-0.6B SQL trial*
    - **End:** Separate Qwen3-0.6B trial: PTE swap 0.0% exact match, general PPL +10.754%; PTE remap +12.516% PPL. Not carried into the Qwen3-8B pipeline. `e19`
  - *CUDA VMM probe*
    - **End:** cuda_vmm_probe.cu on RTX 3090: 2 MiB VMM granularity, 512x the 4 KiB CPU page. The 4 KiB scheme stayed CPU/RAM only. `e20`
- extract_backing.py rebuilt the read-only 0444 backing locally from shards 2-4: qwen3_8b_wg_8layers.bin, 805,306,368 bytes, SHA-256 b39561f7...6816e. `s22`
- Applied PR #4 and PR #8 locally after audit: pte_mmu_demo.c cleanup fix, and opt-in cached adapter views (pte_map_adapter in libpte_mmu.c, GateViews in live_mmu_generate.py). `s23`
- pte_mmu_demo.c on real layer-12 BF16 backing: 660 and 722 page remaps, hot-switch 3.4454 ms, 0 bitwise mismatches vs memcpy, SHA-256 unchanged; parent and 2 children shared weights (Private_Dirty 32-36 kB). `s24`
- test_views.py passed on 3 runs: 24 gate tensors, 5,838 SQL remaps and 4,606 Style-Math remaps, restoration and cleanup. The full BF16 live_mmu_generate.py run was not done locally; BF16 needs 16.38 GB for the shards. `s25`
- **Decision:** Which switching mode was measured by pte-runs/views_check.py? `d28`
  - *Default remap*
    - pte_apply_file remaps each page with mmap(PROT_READ, MAP_FIXED | MAP_SHARED): median switch to SQL 22.927 ms, to Math 21.115 ms, restore base 3.853 ms. `s26`
  - *Cached views*
    - pte_map_adapter prepares read-only views once; a switch only rebinds gate_proj.weight: median 0.007 ms, at the cost of 20,094 backing mappings. Later benchmarks used --cached-views. `s27`
- **End:** Return to the main pipeline with the BF16 adapters and the native MMU library `e29`

### PTE 2 CPU Quantization to G1_int8 (24 nodes)

- **Start:** When fitting Qwen3-8B PTE switching into the 16,002 MiB CPU box `t30`
- Define the eval harness reused by every benchmark: train_eval.eval_task_nll on 64 items per task, eval_general_ppl on 24 passages, eval_generation on 24 greedy items per task, max_new_tokens=96, 8 threads. `s31`
- **Decision:** Which first quantization approach was tried? `d35`
  - *Native GGUF Q4_K_M*
    - **End:** Rejected without inference: 0 of 399 tensors in Qwen3-8B-GGUF Q4_K_M start on a 4 KiB boundary, and Q4_K blocks do not match BF16 pages. Downloaded GGUF and llama.cpp binaries were deleted. `e32`
  - *Full BF16 on this box*
    - **End:** Full BF16 model could not be loaded on this 15.6 GiB box; upstream BF16 metrics.json (89.58% average exact match) remained the reference. `e33`
  - *Custom page-aligned Q4*
    - build_q4_assets.py stored each gate page as ggml Q4_0 in a 4,096-byte slot and quantized the rest to weight-only int4, group size 32; norms stayed BF16. `s34`
- live_mmu_generate_q4.py tested remap and --cached-views modes, greedy up to 40 new tokens. Base logits after restore matched exactly (diff 0.0), but every switch needed 785.6-1,217.7 ms to dequantize gates to BF16. `s36`
- bench_q4_eval.py scored initial Q4: SQL exact 83.33%, Style-Math exact 66.67% (BF16 95.83%), average 75.00%; peak RSS 9.96 GiB; 2,136.8 s. `s37`
- Style-Math loss at initial Q4 (95.83% to 66.67% exact match) led to mixed precision: zero-copy BF16 gate slots plus selected BF16 weights, described in pte-tuning-notes.md. `s38`
- **Decision:** Outcome of the 12-item NLL sweep over mixed-precision layouts A-G1? `d43`
  - *A-D: gates and adapted MLPs*
    - **End:** Not selected. A, BF16 gates only: SQL / Math NLL 0.03166 / 0.06052. B1 added embeddings, B2 lm_head, C down_proj, D up_proj; D reached 0.03140 / 0.04755 at 8.48 GiB peak RSS. `e39`
  - *E and F*
    - **End:** Not selected. E added attention on the 8 adapted layers: 0.02651 / 0.04360, 9.00 GiB. F added full layers 0, 1, 34, 35: 0.02710 / 0.04277, 9.87 GiB. `e40`
  - *G0*
    - **End:** Not selected. G0 = D plus BF16 attention on all 36 layers: SQL / Math NLL 0.03289 / 0.02245, peak RSS 10.21 GiB. `e41`
  - *G1 selected*
    - G1 won the diagnostic sweep: G0 plus BF16 down_proj on layers 13-35; SQL NLL 0.02944, Math NLL 0.01544, peak RSS 11.36 GiB. Sweep values come from pte-tuning-notes.md. `s42`
- bench_q4_tuned.py load_mixed_q4_model kept 178 tensors BF16 and 68 MLP tensors int4; ZeroCopyGateViews mapped the BF16 gates directly, dropping post-swap dequant to 0.0 ms. `s44`
- G1 mixed result: SQL exact 79.17%, Style-Math exact 91.67%, average 85.42%; switch 0.069-0.087 ms; PPL +1.13% / +0.20%; peak RSS 13.13 GiB; 2,434.8 s. `s45`
- bench_q4_max.py load_max_model built G1_int8: 178 static BF16 tensors, 68 remaining MLP tensors as per-channel symmetric INT8 via Int8Linear (torch._weight_int8pack_mm), 8 zero-copy BF16 gates, 0 int4. `s46`
- bench_q4_max.ZeroCopyGateViews.switch_and_bind with --cached-views: SQL 0.1016 ms, Style-Math 0.0912 ms, restore 0.0778 ms, dequant 0.0 ms. `s47`
- G1_int8 matched BF16: SQL exact 20/24 (83.33%), Style-Math exact 23/24 (95.83%), average 89.58%; general PPL +0.79% / +0.72%; 2,526.6 s. `s48`
- bench_q4_max.cur_mem_kb read /proc/self/smaps_rollup: final PSS 12.19 GiB; peak VmRSS 14.86 GiB because RSS counts the 3 shared cached views separately. 1-thread base-restore logit diff 0.0. `s49`
- **Decision:** Could CPU quantization-aware training improve G1_int8 further? `d52`
  - *Full 8-layer CPU QAT*
    - **End:** Rejected after qat_probe_g1_int8.py: 3 SGD steps on 402,653,184 parameters took 21.310, 12.944 and 11.093 s; peak PSS 13.87 GiB. Projected 2.2-2.6 h per adapter; AdamW would not fit. `e50`
  - *Keep G1_int8 without QAT*
    - Kept G1_int8 as the base for all later runs. An earlier 12,288-parameter probe (8.75 s per micro-step) was superseded by the full 8-layer probe. `s51`
- **End:** Return to the main pipeline with the frozen G1_int8 base `e53`

### PTE 3 Late-Layer Patch and Slot Prototypes (24 nodes)

- **Start:** When inspecting the remaining errors of G1_int8 `t54`
- Captured all 48 G1_int8 test predictions in q4-runs/g1_int8_all48_preds.json: 4 SQL misses (2 alias mismatches, 2 unseen-table key guesses) and 1 Style-Math miss (missing [CHECK] line). `s55`
- patch_late_gates.load_strict_clean_splits removed 3 math_train items overlapping the test set; prompt and target overlap with test data became 0. Selected 100 train + 15 validation items per task. `s56`
- First launch of patch_late_gates.py stopped in q4-runs/patch_late_gates.log right after printing the SQL split. The reason is (unconfirmed); the completed run is patch_late_gates_adamw.log. `s57`
- patch_late_gates.patch_one_task cached layer-30 hidden states (forward_prefix) and trained FoldedDeltaGate rank-32 FP32 deltas on L30 and L33 gate_proj, separately for SQL and Style-Math. `s58`
- AdamW lr 1e-3, cosine decay to 1e-4, 45 steps, batch size 4, gen_kl_weight 0.1 on 12 general_calib passages; Int8MMFn supplied the custom backward for frozen INT8 layers. `s59`
- FoldedDeltaGate.folded_bf16 merged deltas into BF16. SQL validation NLL 0.00150 to 0.00015; Style-Math 0.00075 to 0.00000. Total 761.3 s, peak RSS 14.43 GiB. `s60`
- Wrote a separate read-only q4-runs/qwen3_8b_wg_8layers_patched.bin (1,207,959,552 bytes, 12 slots): 0-7 base, 8-9 patched SQL L30/L33, 10-11 patched Math L30/L33. Original backing SHA-256 unchanged. `s61`
- bench_q4_patched.ZeroCopyPatchedViews.switch_and_bind rebound the patched slots in 0.108-0.150 ms (SQL 0.1498, Style-Math 0.1080, restore 0.1258 ms), dequant 0.0 ms. `s62`
- bench_q4_patched.py results: SQL exact 20/24, Style-Math exact 24/24, average 91.67% (44/48) vs BF16 89.58%. SQL NLL rose 0.03117 to 0.03885; Style-Math NLL fell to 0.00134. `s63`
- Patched general PPL +1.12% (SQL) and +0.61% (Style-Math), both under 1.15%; PSS 12.17 GiB, peak RSS 14.53 GiB; verify_base_slots_identical true; 1-thread restore diff 0.0. `s64`
- **Decision:** Which Generator-Critic prototype was tested by proto_gen_critic_pte.py? `d68`
  - *1A trained critic adapter*
    - **End:** train_critic_adapter on 76 train / 16 validation pairs: validation NLL 0.85901 to 0.03932. The critic passed all 24 SQL items and caught 0 of 5 errors; exact match stayed 19/24. `e65`
  - *1B base few-shot critic*
    - **End:** make_base_fewshot_critic_prompt on the base slot: fixed 2 errors and broke 2 correct answers; exact match stayed 20/24. Neither critic variant gave a net gain. `e66`
  - *Measured flip cost*
    - ZeroCopyGenCriticViews median round trip over 500 flips: 0.01478 ms (1A) and 0.01384 ms (1B), 0.0 ms dequant. Final PSS 12.955 GiB (1A) and 12.147 GiB (1B). `s67`
- proto_mid_late_slots.patch_one_task_mid_late trained an alternative placement, L21 + L33, on 60 train items per task, the same 2-slot budget as L30 + L33. `s69`
- A box restart killed the mid+late run after SQL evaluation. proto_mid_late_eval_only.py evaluated Style-Math from the saved backing without retraining. `s70`
- **Decision:** Did mid+late L21/L33 beat late-only L30/L33? `d73`
  - *Mid+late L21, L33*
    - Same exact match: SQL 20/24, Style-Math 24/24. Style-Math NLL was higher: 0.00382 in the first resume and 0.00470 in the final rerun, vs 0.00134 for late-only. `s71`
  - *Late-only L30, L33 retained*
    - The later critic_pte and learner_pte slots both used late-only L30/L33. `s72`
- **Decision:** Did the mid+late 1-thread base restore give diff 0.0? `d76`
  - *First resume: 9.8828125*
    - proto_mid_late_eval_only_resume1.log recorded restore diff 9.8828125. Cause of that single reading is unknown. proto_mid_late_restore_diag.py found base weights intact and restore diff 0.0. `s74`
  - *Final rerun: 0.0*
    - Final proto_mid_late_eval_only.log recorded restore diff 0.0 and 24/24 Style-Math exact match; final PSS 11.654 GiB. `s75`
- **End:** Return to the main pipeline `e77`

### PTE 4 Multidomain Critic and Regimes (17 nodes)

- **Start:** When extending G1_int8 to 36 held-out tasks across 6 domains `t78`
- train_multidomain_critic_pte.py checked 37 TRAIN_DEBUG_ITEMS against 36 EVAL_TASKS: 0 id overlap and 0 prompt overlap. `s79`
- Trained critic_pte on L30/L33 gate_proj: 31 train / 6 validation items, rank 32, 28 steps, batch 4, lr 0.0008, KL weight 0.20. Validation NLL 1.6360 to 1.4958; final KL 0.00092. `s80`
- Packed 10 slots into qwen3_8b_wg_multidomain_critic.bin: slots 0-7 base, slots 8-9 critic_pte. Training wall time 362.48 s, peak RSS 13.65 GiB. `s81`
- bench_heutagogical_multidomain.main loaded G1_int8 once and used ZeroCopyCriticViews; 8 threads, max_new_tokens=240, mdb execution verifier for all 36 tasks. `s82`
- **Decision:** Which regime ran at the 240-token cap? `d87`
  - *R1 single-shot*
    - R1: one base-slot attempt per task. Passed 5/36 (13.9%). `s83`
  - *R2 base repair*
    - R2: base-slot first attempt plus one verifier-gated repair on base. Passed 8/36 (22.2%). `s84`
  - *R3 critic_pte repair*
    - R3: base-slot first attempt plus one verifier-gated repair on critic_pte. Passed 7/36 (19.4%), fewer than R2. `s85`
  - *R4 self-directed*
    - R4: the model chose task order, base or critic_pte, direct or plan_then_solve, memory recall, and repair / defer / move_on, up to 40 turns. Passed 10/36 (27.8%). `s86`
- R4 details: 29 repairs, all on critic_pte, 5 succeeded. It saved 40 memories, including duplicates and some wrong lessons; cross-domain recalls occurred; the last 4 turns re-deferred one task. `s88`
- Four-regime run took 10,999.1 s. 500-round-trip flip median 0.01462 ms; critic_pte general PPL 4.6105; final PSS 12.417 GiB; peak RSS 13.61 GiB; restore diff 0.0; original SHA-256 unchanged. `s89`
- **Decision:** Which token budget was used for R4? `d92`
  - *240 tokens: not retained*
    - **End:** 240-token cap: 11-12 R1-R3 tasks hit the cap; extrapolation scored 0/4 in every regime. No critic repair recovered a truncated output. `e90`
  - *1024 / 1024 / 256 tokens*
    - Reran only R4 with the new --regimes and token-cap flags: solve 1024, repair 1024, plan 256. bench_heutagogical_r4_1024.json recorded 13/36 (36.1%), extrapolation 4/4. `s91`
- R4 at 1024 tokens: 6,838.2 s, critic_pte general PPL 4.5271, final PSS 12.344 GiB, peak RSS 13.54 GiB, restore diff 0.0. These 1024/1024/256 caps were used in the closed loop. `s93`
- **End:** Return to the main pipeline `e94`

### PTE 5 Closed-Loop Learner Rounds (31 nodes)

- **Start:** When running run_heutagogical_closed_loop.py through its 3 checkpointed stages `t95`
- run_stage1 called heutagogical_practice_tasks.check_zero_overlap_all: 24 PRACTICE_TASKS had zero overlap with 36 EVAL_TASKS and 37 critic training items. `s96`
- Loaded G1_int8 with bench_q4_max.load_max_model and bound bench_heutagogical_multidomain.ZeroCopyCriticViews, starting in the base slot. `s97`
- Round 1 picker on base chose a practice task, base or critic_pte, direct or plan_then_solve, and memories to recall, up to 28 turns. Recorded: 20 base and 5 critic_pte first attempts. `l_pick`
- Solved with up to 1024 tokens (plan up to 256) and ran multidomain_bench_data.verify_task. `s98`
- **Decision:** Did the Round 1 first attempt pass verification? `d102`
  - *Pass*
    - Harvested a direct_pass trace paired with the clean direct prompt: 9 traces. `s99`
  - *Fail, repair*
    - The base slot chose recovery; all 15 repairs switched to critic_pte. 8 repairs passed, and each saved a repair_pass trace and a distilled_solve trace. `s100`
  - *Fail, defer*
    - One failed task was deferred and later passed on revisit with critic_pte. `s101`
- The base slot decided whether to save a memory; _save_json_atomic checkpointed the turn. 25 memories were written in Round 1. `s103`
- **Decision:** Are practice tasks left, within the limit of 28 turns? `d106`
  - *Yes*
    - **Loop:** Go back to the Round 1 picker, up to 28 turns `g104` (go to `l_pick`)
  - *No*
    - Stopped after 25 turns: 17/24 practice tasks passed (70.8%); harvested 25 verified traces. `s105`
- curate_pass_memories kept 12 deduplicated PASS memories and discarded FAIL memories. Recorded stage1_seconds was 78,025 s; why it is far above the recorded generation time is (unconfirmed). `s107`
- **Decision:** Did run_stage2 receive verified traces? `d110`
  - *Yes, 25 traces*
    - run_stage2 cached layer-30 hidden states for 25 traces plus 8 KL anchors in 141.99 s; initial trace NLL 0.1448. This exceeded the 6-trace warning threshold. `s108`
  - *Code-defined minimum*
    - run_stage2 warns if there are fewer than 6 traces and raises an error at 0 traces. Neither condition occurred; fewer_than_6_traces_warning=false. `s109`
- Trained learner_pte as a rank-32 FoldedDeltaGate on original L30/L33 gate_proj: AdamW lr 0.0008, weight decay 0.01, 28 steps, batch 4, KL weight 0.20. Trace NLL 0.1448 to 0.0780. `s111`
- Wrote qwen3_8b_wg_heutagogical_learner.bin, 12 slots: 0-7 base, 8-9 critic_pte, 10-11 learner_pte. verify_12slot_backing confirmed base and critic slots byte-identical. `s112`
- Stage 2 checks: general PPL base 4.5348, critic_pte 4.5008, learner_pte 4.5297. 500 three-slot cycles median 0.02145 ms; restore diff 0.0; stage time 883.37 s. `s113`
- run_stage3 loaded G1_int8 and ZeroCopyThreeSlotViews (base, critic_pte, learner_pte), seeded the 12 curated Round 1 memories, and started the 36 held-out tasks with the same 1024/1024/256 caps. `s114`
- make_3slot_picker_prompt listed learner_pte first; _normalize_slot also falls back to learner_pte. Recorded: learner_pte on 23/23 solve turns, including 3 parser fallbacks. `l_eval`
- **Decision:** Did the Round 2 first attempt pass verification? `d117`
  - *Pass*
    - Recorded a first-attempt pass: 4 of 23 recorded Round 2 turns. `s115`
  - *Fail*
    - Recorded Round 2: 19 repair attempts on critic_pte, 5 passed. Total passes 9/23: 4 first attempts + 5 repairs. `s116`
- _save_json_atomic saved closed_loop_r2_eval_1024.json after each turn. `s118`
- **Decision:** Has the recorded Round 2 checkpoint ended? `d121`
  - *Continue while tasks remain*
    - **Loop:** Next held-out task on the same 3 slots, up to 40 turns `g119` (go to `l_eval`)
  - *Recorded stop at 23/36*
    - Saved checkpoint has stage3_complete=false after 23 of 36 tasks, last written Dec 24, 2026 07:17 PT. 13 tasks remained undone; why the run stopped is (unconfirmed). `s120`
- Compared the same 23 tasks with the earlier 1024-token R4: earlier R4 passed 10, Round 2 passed 9. Round 2 lost js_04 and c_01 and gained log_01. `s122`
- **End:** Stop: closed-loop Round 2 is partial; no final 36-task score exists `e123`

## Separate future plan (not executed)

### Next: Strix Halo plan (16 nodes)

- **Start:** FUTURE PLAN ONLY, not executed: proposed next steps from lumen-pte-plan.md `t124`
- Planned: use 128 GB AMD Strix Halo (Ryzen AI Max+ 395). The plan selects Mistral 5 Nano (NemoChonk-Nano-95B-A7B-Preview), 53.38 GB in 4-bit, about 64.3 GiB total at 64k context. `s125`
- **Decision:** Planned model choice as written in lumen-pte-plan.md? `d129`
  - *Mistral 5 Nano*
    - Planned primary model: 95.2B total, 6.7B active parameters. `s126`
  - *Qwen 3.8 Flash Next*
    - **End:** Planned rejection: 111.33 GB 4-bit file is too tight for 128 GB before KV cache and PTE slots. `e127`
  - *DeepSeek V4.1 Flash*
    - **End:** Planned for a possible 512 GB+ server only. `e128`
- Planned phase 0: validate a dual-role Generator / Critic state machine and two KV-coherence modes on the existing Qwen3-8B G1_int8 prototype. `s130`
- Planned phase 1: provision Strix Halo with ROCm 7.x and Vulkan RADV, 120 GiB GTT, and add multi-slot swapping to llama.cpp. Target at least 35 tok/s at 64k context and a flip under 0.05 ms. `s131`
- Planned slots: switch only shared experts and routers across middle and late MoE layers plus 2 late dense FFNs, 19 layers in total, after imatrix calibration on 256 passages. `s132`
- Planned phase 2: build execution-verified traces and train Generator and Critic slots with RFT, GRPO and INT8 QAT on a rented cloud GPU. This plan itself records no spending and none is done here. `s133`
- **Decision:** Planned phase 2 gates: do all pass criteria hold? `d136`
  - *Pass*
    - Planned gates: Generator at least +5 points pass@1, Generator-Critic-Repair at least +6 points, general PPL shift at most +1.5%. `s134`
  - *Fail*
    - Planned response: diversify traces, expand slots, or raise the KL anchor, depending on which gate failed. `s135`
- Planned phase 3: add Heretic steering output as another slot through heretic_manifest.json, with at most 1.0 point of coding regression. `s137`
- Planned phase 4: write the full benchmark report for a go/no-go review by the owner. `s138`
- **End:** End of future plan; nothing in this flow was executed as part of the recorded Qwen3-8B pipeline `e139`

## Unconfirmed or unresolved points

- The exact command-line hyperparameters used by the upstream author to train the shipped BF16 PTE adapters are not stored in metrics.json or the adapter metadata. The adapter mode (swap) and layers are recorded; the other training values shown are train_eval.py defaults.
- The initial 12-item mixed-precision sweep (layouts A-G1) is recorded in pte-tuning-notes.md. No separate raw output file for that sweep was found.
- The first launch of patch_late_gates.py left q4-runs/patch_late_gates.log ending right after the SQL split. The reason it stopped is not recorded.
- The first mid+late evaluation resume recorded a base-restore logit difference of 9.8828125. A separate diagnostic and the final rerun both recorded 0.0. The cause of the earlier nonzero reading is not recorded.
- Round 1 practice recorded stage1_seconds = 78,025 s (about 21.7 hours), far more than the sum of its recorded generation times. The reason is not recorded.
- Round 2 stopped after 23 of 36 held-out tasks. The files do not say why.

The mid+late placement notes in pte-tuning-notes.md describe the first resume. The later file q4-runs/proto_mid_late_eval_only.log and the current proto_mid_late_slots.json are used here for the final result.
