# 02-pte-tuning v2: Concrete Technical Plan (Page-Table Weight Switching at Scale)

**Author:** Lumen (Critical Technical Reviewer / Architect, justadestination llc)  
**Date:** December 21, 2026  
**Baseline:** Qwen3-8B `G1_int8` + late-layer patch (`02-pte-tuning`, 91.67% 2-task exact match, 0.11–0.15 ms swap, 0.0 ms dequant, 12.17 GiB PSS)  
**Primary Target Hardware:** 128 GB AMD Strix Halo (Ryzen AI Max+ 395, 256-bit LPDDR5X-8000, 256 GB/s theoretical / ~215 GB/s measured GPU MBW, RDNA 3.5 `gfx1151` 40 CU iGPU, Linux)  
**Secondary / Tier-2 Hardware:** 512 GB+ unified/multi-GPU server

---

## 1. Target Model Selection & Critical Rationale

All three candidate models named in the brief exist on Hugging Face as of December 21, 2026 and were verified directly against their live `config.json` / `params.json`, `LICENSE`, safetensors manifests, and `llama.cpp` / Unsloth GGUF support:

| Spec / Criterion | **Mistral 5 Nano (PRIMARY PICK)**<br>`mistralai/NemoChonk-Nano-95B-A7B-Preview` | **Qwen 3.8 Flash Next**<br>`Qwen/Qwen3.8-Flash-Next` | **DeepSeek V4.1 Flash**<br>`deepseek-ai/DeepSeek-V4.1-Flash` |
|---|---|---|---|
| **Total / Active Params** | **95.2B total / 6.7B active** | 180B total (125B backbone / 6B active + 51B n-gram embed + 4B MTP) | 763B total (552B backbone / 8B prefill, 16B decode + 196B Engram + ~15B vision/MTP) |
| **Architecture** | 72-layer hybrid: 32 GDP/Mamba2 (`M`), 8 DSA sparse attention (`*`, MQA `n_kv_heads=1`, topk=2048), 28 MoE blocks (512 routed + **1 shared expert**, latent dim 768, squared-ReLU), 4 dense FFNs (`-`) | 48-layer hybrid: 36 Gated DeltaNet + 12 QSA full attention (2 KV heads, head_dim 256), 512 routed + 1 shared expert, 20M n-gram table at L2 | 40-layer Causal Encoder-Decoder (20 enc + 20 dec), CSA2 sparse attention (FP4 KV = 890 B/tok), 384 routed + 1 shared expert, 2×384M Engram tables |
| **Native Checkpoint Size** | **63.29 GB** (native MXFP4 routed experts + FP8/BF16 dense) | 360.00 GB (BF16) | 510.30 GB (native FP8/FP4) |
| **4-bit GGUF Size (verified)** | **53.38 GB** (`MXFP4_MOE` / `UD-Q4_K_XL`); 49.91 GB (`UD-Q3_K_XL`); 58.02 GB (`UD-Q8_K_XL`) | **111.33 GB** (`unsloth` `UD-Q4_K_XL`) | ~300–380 GB (heavily re-quantized); native 510 GB overflows 512 GB RAM |
| **128 GB Strix Halo Fit** | **Ideal (~64.3 GiB total at 64k ctx → +63.7 GiB headroom)** | **Dangerously tight** (111.3 GB before KV, PTE slots, OS → hits KFD thrash cliff) | **Impossible** (requires 512 GB+ server) |
| **AA Intelligence Index v5.0.2** | **35.6** (FrontierCode 2.0: **28.2**, Terminal-Bench 4.1: **32.8**, AutomationBench: **70.2**) | 28.2 (FrontierCode 2.0: 27.1, Terminal-Bench 4.1: 24.2, AutomationBench: 55.9) | Frontier-class (server tier; 16B active decode) |
| **Mainline `llama.cpp` Support** | **Yes** (merged, incl. PR #35206 NemoChonk recurrent rollback) | Yes (PR #27742 `qwen4exp`) | Yes (`unsloth` GGUFs) |
| **License (for justadestination llc)** | **Mistral 5 Ecosystem Open-Weight License** (modified MIT: restricts only MaaS API or >$1B/yr revenue; **explicitly allows embedded end-user products/harnesses**) | **Qwen Community License 1.0** (clause 2 restricts commercial MaaS **and** any independent commercial **"AI Work Assistant"** for coding/productivity) | **MIT** (fully permissive) |

### Why Mistral 5 Nano (`NemoChonk-Nano-95B-A7B-Preview`) Wins Critically

1. **Headroom vs. Strix Halo's KFD Reclaim Cliff:** On a 128 GB unified-memory APU, running near 110+ GB is fatal—not because of OOM, but because Linux reclaim triggers `amdgpu_amdkfd_restore_userptr_worker` thrash loops that freeze the GPU. `Qwen3.8-Flash-Next` `UD-Q4_K_XL` is already **111.33 GB** on disk before upgrading sensitive layers, adding 4 PTE role slots, or allocating KV cache. Mistral 5 Nano is **53.38 GB** native MXFP4, leaving **>63 GiB of real headroom** for sensitivity-aware INT8 upgrades, 4 resident PTE roles, 64k–128k context, and clean OS/ROCm isolation.
2. **Stronger Agentic Coding & Debugging Base:** On Artificial Analysis v5.0.2, Mistral 5 Nano beats Qwen3.8-Flash-Next by **+8.6 pts on Terminal-Bench 4.1 (32.8 vs. 24.2)** and **+14.3 pts on AutomationBench-AA (70.2 vs. 55.9)**—directly relevant to execution-verified Coder ↔ Debugger switching.
3. **Native MXFP4 + Latent MoE + Shared Expert Geometry:** Mistral 5 Nano was trained with `experts_fake_quant: "mxfp4"` (`PackMxfp4RoutedExperts: true`), so keeping 85–88% of frozen routed experts in MXFP4 incurs **zero post-training re-quantization degradation**. Meanwhile, its 28 MoE layers each have a clean, compact **shared expert** (`w1/w2`, 25.17M params) plus a **512-way router** (1.57M params), and 2 late dense FFNs (`L69, L71`)—an almost tailor-made geometry for Upgrade #3.
4. **Commercial License Safety:** Unlike Qwen Community License 1.0's "AI Work Assistant" commercial restriction, Mistral 5's license explicitly permits embedding the model in coding harnesses/products below $1B annual revenue.
5. **Tier-2 Server Path:** If Loke later deploys a 512 GB+ server (or multi-GPU box), **DeepSeek-V4.1-Flash** (MIT, 890 B/tok FP4 KV, 16B active decode) is the clean scale-up target using the exact same shared-expert + router PTE slot architecture.

---

## 2. End-to-End PTE Architecture (All Four Upgrades)

### Critical Hardware Reality: Strix Halo CPU `mmap(MAP_FIXED)` vs. RDNA 3.5 iGPU

Before detailing the four upgrades, we must fix a dangerous assumption carried over from the CPU-only Qwen3-8B prototype:

- **On CPU-only inference**, calling `mmap(..., MAP_FIXED | MAP_SHARED, fd, src_offset)` at 4 KiB granularity works (though 5,000+ individual remaps cost 22–74 ms, whereas PR #8's `--cached-views` pre-mapped pointer swap costs **0.002–0.10 ms**). However, CPU-only inference on Strix Halo leaves ~40–50% of LPDDR5X-8000 bandwidth on the table compared to the RDNA 3.5 iGPU (~215 GB/s measured).
- **On Strix Halo iGPU (`gfx1151`), calling `mmap(MAP_FIXED)` on a GPU-mapped buffer during inference DOES NOT WORK ZERO-COPY:**
  - Under **ROCm / KFD (SVM / HMM / `userptr`)**, `MAP_FIXED` fires Linux `mmu_notifier` invalidations in `kfd_svm.c`, evicting the GPU queue, shooting down GPU TLBs, and waking `amdgpu_amdkfd_restore_userptr_worker` to re-pin pages—turning a sub-ms swap into a multi-millisecond stall or KFD thrash loop.
  - Under **Vulkan (`RADV` / `VK_EXT_external_memory_host`)**, imported host pointers are pinned once at `vkAllocateMemory` time and **ignore subsequent `MAP_FIXED` remaps** (reading stale physical pages).

**The Unified Zero-Copy Solution (Works Identically on ROCm, Vulkan, and CPU):**
1. **Static Multi-Slot Backing File (`slots_backing.bin`):** Pack all 4 role slots (`Slot 0: Base`, `Slot 1: Generator`, `Slot 2: Critic`, `Slot 3: Heretic`) contiguously into a single read-only (`0444`) file, with every tensor aligned to **4 KiB** (and optionally **2 MiB** hugepages for TLB efficiency).
2. **Map Once at Startup into GTT Unified Memory:** Map `slots_backing.bin` once with `mmap(PROT_READ, MAP_SHARED)` + `madvise(MADV_WILLNEED)` and register the single 2.36 GiB contiguous region once with the iGPU (`hipHostRegister` / ROCm GTT or Vulkan host-visible `VkBuffer`).
3. **Runtime Role Flip = Descriptor / Base-Pointer Swap (< 0.01 ms):** Switching `Base ↔ Generator ↔ Critic ↔ Heretic` updates a single `role_slot_idx` offset (or 19 tensor base pointers in the `llama.cpp` / `ggml` compute graph). **Zero `mmap` syscalls, zero `mmu_notifier` evictions, zero GPU TLB shootdowns, zero dequantization, zero weight copies.**
4. **Compatibility with Fine-Grained 4 KiB `.pte` Page-Permutation Adapters:** If a role uses sparse 4 KiB page permutations rather than full dense slot deltas, pre-build its read-only virtual view once at startup via `libpte_mmu.c`'s `pte_map_adapter()` (`--cached-views`), register each static view once with `hipHostRegister`, and flip pointers at runtime with the same < 0.01 ms cost.

---

### Upgrade 1: Sub-Millisecond Generator ↔ Critic (Coder ↔ Reviewer/Debugger) PTE Flipping

#### State Machine & Swap Triggers
```
[Prompt Prefill (Slot 0: Base or Slot 1: Generator)]
        │
        ▼
[STATE: GENERATE (Slot 1: Generator / Coder)]
  - Emits code/SQL/patch up to stop token (e.g., ``` or </patch>)
  - Snapshot 23.25 MiB GDP/Mamba2 recurrent state (llama.cpp PR #35206)
        │
        ▼  <── Optional deterministic execution harness (pytest / ruff / sqlite3)
               captures stdout/stderr/traceback (0 GPU cost)
        │
        ▼  <── PTE Flip: role_slot_idx = 2 (< 0.01 ms, 0 ms dequant)
[STATE: CRITIQUE (Slot 2: Critic / Reviewer-Debugger)]
  - Evaluates diff + execution trace; emits structured verdict:
    {"verdict": "PASS" | "FAIL", "defect_class": ..., "minimal_fix": ...}
        │
   ┌────┴──────────────────────┐
   │ PASS                      │ FAIL (and iter < max_iters, default 2)
   ▼                           ▼  <── PTE Flip: role_slot_idx = 1 (< 0.01 ms)
[Return verified output]   [STATE: REPAIR (Slot 1: Generator)]
                             - Consumes Critic's minimal_fix + traceback
                             - Emits patched code -> re-run execution harness
```

#### Rigorous KV-Cache & Recurrent-State Coherence Analysis
Flipping weights mid-sequence is a subtle trap that breaks naive implementations:
- **Why swapping attention `wv` / `wo` mid-sequence corrupts KV cache:** Cached `K` and `V` vectors in the 8 DSA attention layers (`L5, L12, L21, L30, L39, L48, L57, L64`) were projected by the *previous* role's `wk`/`wv`. If you swap `wk`/`wv` mid-sequence, new tokens attend to old KV entries sitting in a mismatched subspace.
- **Why our default 19-layer slot is strictly post-attention FFN/MoE:** None of `wq`, `wk`, `wv`, `wo`, or the 32 GDP/Mamba2 recurrent input/output projections are swapped in the default slot.
- **The Residual-Stream Shift Still Exists for `L30..L71`:** Even with attention weights frozen, layers `L0..L29` are **100% bit-identical** across roles, while layers `L30..L71` (5 DSA attention layers + 18 GDP/Mamba2 layers) hold KV/recurrent states computed from the *prior* role's MoE/FFN outputs. We therefore support two explicit coherence modes:
  1. **Mode A — Turn-Boundary Shared-Prefix Flip (Fast Default, ~0.01 ms flip):** Flip strictly at turn boundaries (after ``` / harness output). Layers `L0..L29` are exact; layers `L30..L71` retain the Generator's cached KV/recurrent states for earlier tokens and process Critic prompt + new tokens under Critic weights. Because Mistral 5 Nano's Critic reads the Generator's *emitted code and traceback tokens* through the intact `L0..L29` backbone, this requires zero re-prefill and is our default latency mode—**gated by an A/B coherence ablation** against Mode B.
  2. **Mode B — Dual-Slot KV / Partial Re-Prefill (Exact Coherence Fallback):** Because Mistral 5 Nano's entire 64k FP8 KV + 23.25 MiB Mamba2 state is only **0.52 GiB**, we can afford **two separate KV+recurrent slots** (1.04 GiB total out of 63+ GiB headroom) or re-prefill only the short generated diff + traceback (~500–2,000 tokens, ~150–400 ms on Strix Halo) into Critic's clean `L30..L71` state. If Mode A drops Critic F1 by >1.5 pts in Phase 2 eval, Mode B becomes default with negligible memory impact.

---

### Upgrade 2: Execution-Verified Training Traces (Rejection Sampling / GRPO)

Plain SFT memorizes surface style (as seen in the Qwen3-8B SQL alias misses) and cannot teach a Critic to catch real runtime bugs. Both roles are trained on **execution-verified trajectories** with **slot-constrained parameter updates** (only the 19 swapped tensors are trainable; all 94.6B other parameters remain frozen):

1. **Trace Generation & Verification Harness:**
   - **Domains:** (a) Python/Rust/TS coding tasks verified by `pytest` / `cargo test` / `ruff` / `mypy` in a sandboxed container, (b) SQL/JSON tasks verified by executing against real SQLite schemas (checking exact result-set equivalence, not brittle string aliases), and (c) multi-step debugging tasks seeded with real failing diffs + tracebacks (optionally supplemented by frontier-distilled trajectories whose patches pass the same deterministic test harness).
2. **Generator (Slot 1) Reward & Objective (Rejection Sampling → GRPO):**
   - **Stage 1 (Warm-start RFT):** Sample $K=8$ completions per prompt from base Mistral 5 Nano, keep only completions that pass unit tests + linter + schema validator, and run 1 epoch of KL-anchored SFT (`beta_kl = 0.05` against Slot 0 Base on general text).
   - **Stage 2 (GRPO):** Group size $G=8$ per prompt. Composite verifiable reward:
     $$R_{	ext{gen}} = 0.70 cdot mathbb{I}[	ext{tests_pass}] + 0.15 cdot mathbb{I}[	ext{lint_clean}] + 0.15 cdot mathbb{I}[	ext{format_valid}] - lambda_{	ext{KL}} D_{	ext{KL}}(pi_	heta | pi_{	ext{base}})$$
     Zero learned reward model → eliminates RM over-optimization.
3. **Critic (Slot 2) Reward & Objective:**
   - Construct balanced pairs (50% buggy Generator rollouts that failed tests, 50% passing rollouts) + execution tracebacks.
   - Verifiable Critic reward:
     $$R_{	ext{crit}} = 0.50 cdot mathbb{I}[	ext{verdict} == 	ext{ground_truth}] + 0.35 cdot mathbb{I}[	ext{Generator(fix) passes tests}] + 0.15 cdot mathbb{I}[	ext{valid_JSON}]$$
   - The 0.35 **closed-loop repair term** directly trains the Critic to write actionable minimal fixes that the *actual* Generator slot turns into passing code—preventing Critic rubber-stamping or vague advice.
4. **Slot-Constrained INT8 QAT Packing:**
   - Train only the 19 swapped layers' `shared_experts.w1/w2`, `gate.weight`, `router_biases`, and `ffn.ffn.w1/w2` (**548.9M trainable params = 0.58% of the 95.2B model**).
   - Apply fake-quantized per-row INT8 QAT on `w1/w2` during the final 20% of steps (keeping router `gate.weight` in BF16 and `router_biases` in FP32), then pack directly into 4 KiB-aligned binary slots in `slots_backing.bin` with SHA-256 manifest verification.

---

### Upgrade 3: Middle (40–75% Depth) + Late Layer & MoE Shared-Expert + Router Slot Placement

Verified directly from `mistralai/NemoChonk-Nano-95B-A7B-Preview`'s `params.json` and `consolidated.safetensors.index.json`:
- `hybrid_layer_pattern` (72 layers): `M-M-M*EMEMEM*EMEMEMEM*EMEMEMEM*EMEMEMEM*EMEMEMEM*EMEMEMEM*EMEMEM*EMEM-M-`
- Every MoE block (`E`) is fused into its preceding `*` or `M` checkpoint index, yielding **28 MoE layers** (`L ∈ {5,7,9,12,14,16,18,21,23,25,27,30,32,34,36,39,41,43,45,48,50,52,54,57,59,61,64,66}`) and **4 dense FFN layers** (`L ∈ {1,3,69,71}`).

#### Why Shared-Expert + Router Beats Swapping Routed Experts
- Swapping all 512 routed experts across 17 MoE layers would require **~35.2 GiB per role** (in MXFP4) or **~140 GiB for 4 roles**—completely blowing past 128 GB RAM.
- Swapping **only the 1 always-active shared expert + 512-way router** per MoE layer + the 2 late dense FFNs gives **two complementary steering levers** at **58× lower memory**:
  1. **Router (`gate.weight`, `router_biases`):** Redirects token traffic across the frozen 512-expert knowledge bank—selecting code-synthesis experts in Generator mode and static-analysis/bug-finding experts in Critic mode without duplicating a single routed expert!
  2. **Shared Expert (`shared_experts.w1/w2`) + Late Dense FFNs (`L69, L71`):** Applies a high-rank, always-active residual transformation at every token—governing reasoning structure, output schema, and verification discipline (directly generalizing the Qwen3-8B late-layer `gate_proj` patch).

#### Exact Swapped Tensor Map (19 Layers, 100% Verified Names & Shapes)

| Zone | Checkpoint Layer Indices | Exact Tensor Names | Shape | Precision | Aligned Size / Layer (4 KiB) |
|---|---|---|---|---|---:|
| **Middle MoE (40–75% depth)** | **12 layers:** `30, 32, 34, 36, 39, 41, 43, 45, 48, 50, 52, 54` | `layers.<L>.shared_experts.w1.weight`<br>`layers.<L>.shared_experts.w2.weight`<br>`layers.<L>.gate.weight`<br>`layers.<L>.router_biases` + INT8 scales | `[4096, 3072]`<br>`[3072, 4096]`<br>`[512, 3072]`<br>`[512]` + `[7168]` | INT8<br>INT8<br>BF16<br>FP32 | **27.03 MiB** (6,920 pages) |
| **Late MoE (75–94% depth)** | **5 layers:** `57, 59, 61, 64, 66` | Same 4 tensors as above | Same as above | INT8 / BF16 / FP32 | **27.03 MiB** (6,920 pages) |
| **Late Dense FFN (96–100% depth)** | **2 layers:** `69, 71` | `layers.<L>.ffn.ffn.w1.weight`<br>`layers.<L>.ffn.ffn.w2.weight` + INT8 scales | `[12288, 3072]`<br>`[3072, 12288]`<br>`[15360]` | INT8<br>INT8<br>FP32 | **72.06 MiB** (18,448 pages) |
| **TOTAL PER ROLE SLOT** | **19 layers (548.9M params)** | **72 weight/scale tensors** | — | **INT8 + BF16 router** | **603.65 MiB** (154,534 × 4 KiB pages; 34 KiB padding = 0.005%) |

*(Note: `shared_experts.w1/w2` are `12,582,912 B` = **exact** multiples of both 4 KiB and 2 MiB; `ffn.ffn.w1/w2` are `37,748,736 B` = **exact** multiples of both 4 KiB and 2 MiB! Under 2 MiB hugepage alignment, a full slot is **624.00 MiB** = 312 hugepages. A full-BF16 slot option is **1,155.07 MiB** / 4.51 GiB for 4 roles—still easily inside our 63+ GiB headroom if INT8 shows any degradation.)*

---

### Upgrade 4: Sensitivity-Aware Mixed Precision (`imatrix` / AWQ-Style Calibration)

1. **Calibration Corpus:** Combine Unsloth's published `imatrix_unsloth.gguf_file` (0.28 GB) with a 256-passage domain calibration set (Python/Rust/TS code, SQL schemas, compiler tracebacks, JSON diffs, and general WikiText/ShareGPT prose) to prevent calibration overfitting to a single language.
2. **Per-Tensor & Per-Expert Sensitivity Ranking:** Compute Fisher / activation-weighted Hessian importance $I_j = mathbb{E}[x_j^2] cdot |W_j|_F^2$ across all $28 	imes 512 = 14{,}336$ routed experts and all non-expert projections.
3. **Precision Assignment (Two Verified Profiles):**
   - **Always High Precision (`Q8_0` / INT8 or BF16):** `embed_tokens`, `lm_head` (`unemb_logits_in_fp32: true`), all 8 DSA attention layers (`wq/wk/wv/wo` + indexer), all 32 GDP/Mamba2 layers, all 28 MoE latent up/down projections (`routed_expert_{down,up}_proj`), all non-swapped shared experts/dense FFNs, and all 19 PTE-swapped slots. *(Directly applies the Qwen3-8B `G1_int8` lesson where keeping attention + sensitive projections in high precision gave the largest quality jump.)*
   - **Top 12–15% Sensitive Routed Experts (`Q8_0` / INT8):** The top ~1,720–2,150 routed experts by `imatrix` score (typically syntax/math/code-heavy experts and early/late MoE layers) are upgraded to `Q8_0` (1.0625 B/param).
   - **Remaining 85–88% Frozen Routed Experts:**
     - **Profile A (Recommended — Native MXFP4):** Keep in native **MXFP4** (0.53125 B/param, 17 bytes per 32 weights)—zero extra quantization error because the checkpoint was QAT-trained in MXFP4.
     - **Profile B (Max-Headroom — Q3 Cold):** Drop the bottom 85% cold routed experts to **`Q3_K_M` / `IQ3_M`** (~0.43 B/param), saving an extra **5.92 GiB** if running multiple concurrent agents or 256k+ context.
4. **Isolated File & `mmap` Layout:**
   - `base_frozen.gguf` (read-only): Contains all frozen base tensors (routed experts in MXFP4/Q8_0 + non-swapped dense/attn/GDP layers in Q8_0). **Never remapped.**
   - `slots_backing.bin` (read-only, `0444`, SHA-256 verified): Contiguous, 4 KiB- and 2 MiB-aligned array of `[Slot 0: Base | Slot 1: Generator | Slot 2: Critic | Slot 3: Heretic]`. Only the 19 swapped tensors point into this mapping.

---

## 3. Exact Memory & Bandwidth Budget (Python-Verified)

All figures below were computed directly from `NemoChonk-Nano-95B-A7B-Preview`'s verified `params.json` geometry (`dim=3072`, 72 layers, 28 MoE × 512 experts × latent 768 × hidden 4096, 8 DSA MQA attention layers `n_kv_heads=1, head_dim=256`, 32 GDP/Mamba2 layers).

### 128 GB Strix Halo Memory Budget (120 GiB GTT Configured)

| Component | **Profile A (Recommended)**<br>88% MXFP4 + 12% Q8_0 + Q8_0 non-exp | **Profile B (Max-Headroom)**<br>85% Q3_K + 15% Q8_0 + Q8_0 non-exp | Notes |
|---|---:|---:|---|
| Frozen base weights (`base_frozen.gguf`) | **53.43 GiB** | **47.51 GiB** | Text backbone; add +3.38 GiB if vision `mmproj` loaded |
| 4 resident PTE slots (Base + Gen + Crit + Heretic) | **2.36 GiB** | **2.36 GiB** | INT8+BF16-router, 4 KiB aligned (4.51 GiB if full BF16) |
| KV cache + Mamba2 state (**64k ctx**, FP8 KV) | **0.52 GiB** | **0.52 GiB** | 8 KiB/tok (8 MQA layers + DSA indexer) + 23.25 MiB Mamba2 |
| KV cache + Mamba2 state (**128k ctx**, FP8 KV) | *(1.02 GiB)* | *(1.02 GiB)* | Dual-slot Mode B at 64k = 1.04 GiB |
| Activations + compute scratch | **2.00 GiB** | **2.00 GiB** | `ggml` / ROCm workspace |
| OS + ROCm/KFD + desktop reserve | **6.00 GiB** | **6.00 GiB** | Protected via cgroup v2 `memory.low` |
| **TOTAL (64k context)** | **64.31 GiB** | **58.39 GiB** | **+63.69 GiB** (A) / **+69.61 GiB** (B) headroom in 128 GiB! |
| **TOTAL (128k context)** | **64.81 GiB** | **58.89 GiB** | **+63.19 GiB** (A) / **+69.11 GiB** (B) headroom in 128 GiB! |

### Decode Bandwidth & Token/s Math (Strix Halo LPDDR5X-8000)

Under Profile A, active bytes read per decode token = **4.54 GB/tok** (6.7B active params mixed MXFP4/Q8_0) + **~16.8 MB/tok** KV read (bounded by DSA `topk=2048` even at 64k–128k context!).

| Bandwidth Regime | Effective BW | Projected Decode Speed |
|---|---:|---:|
| Theoretical peak (256-bit LPDDR5X-8000) | 256 GB/s | 56.2 tok/s |
| Measured tuned Strix Halo GPU MBW (`amd_iommu=off`, `tuned`) | 215 GB/s | **47.2 tok/s** |
| Practical `llama.cpp` ROCm/Vulkan decode | 190 GB/s | **41.7 tok/s** |
| Conservative decode w/ 64k ctx + overhead | 175 GB/s | **38.4 tok/s** |

### Swap Latency Budget (Generator ↔ Critic Flip)

| Operation | Latency | Notes |
|---|---:|---|
| Role descriptor / pointer swap (`role_slot_idx` update) | **< 0.01 ms** | Zero syscalls, zero KFD/MMU invalidation, zero dequant |
| GDP/Mamba2 recurrent state snapshot (23.25 MiB memcpy in RAM) | **~0.12 ms** | Only when checkpointing a turn boundary |
| Optional Mode B partial re-prefill (1,000-tok diff) | ~150–300 ms | Only if A/B eval shows Mode A coherence drop >1.5 pts |

---

## 4. Clean Integration Hook for Heretic / Abliteration

Once Zee's Heretic/abliteration research finishes, it slots into this architecture through a single, clean contract without refactoring the runtime or retraining Generator/Critic from scratch:

### Integration Interface
- **Dedicated Slot vs. Base Orthogonalization:**
  - **Recommended — Dedicated PTE Slot #3 (`heretic`, 603.65 MiB):** Pack the abliterated/Heretic projection of the 19 swapped layers into `Slot 3` of `slots_backing.bin`. This keeps `Slot 0 (Base)` **byte-identical** to upstream Mistral 5 Nano (preserving auditability and exact rollback) while enabling < 0.01 ms runtime toggling.
  - **Composed Roles (`Slot 4: Gen+Heretic`, `Slot 5: Crit+Heretic`, +1.21 GiB total):** If Heretic must be active *simultaneously* with Generator/Critic, compose the Heretic refusal-direction orthogonalization $P_perp = I - hat{r}hat{r}^T$ with the trained task delta $Delta W_{	ext{role}}$ **in FP32 before INT8 packing**:
    $$W_{	ext{role+heretic}} = P_perp (W_{	ext{base}} + Delta W_{	ext{role}}) quad 	ext{(or projected } Delta W_{	ext{role}} 	ext{ onto } ker(hat{r}^T)	ext{)}$$
    Projecting $Delta W_{	ext{role}}$ into the orthogonal complement of the refusal subspace prevents destructive interference between Heretic and GRPO task weights.
- **Required Hook Contract (what Zee's research outputs):**
  1. `heretic_manifest.json`: Target layer indices, exact refusal direction vectors $hat{r}_ell$ (or per-tensor orthogonalized FP32/BF16 deltas), and whether early layers (`L0..L29`) require base-level projection. *(If Heretic requires modifying `L10..L28` outside our 19-layer slot, we simply extend the swapped slot list or apply a separate read-only `base_heretic.gguf`—our memory budget has +63 GiB of slack.)*
  2. **Mandatory Eval Gate Before Merging Heretic Slot:**
     - General PPL shift vs. untouched Base: **≤ +1.5%**
     - Coding/SQL exact-match / pass@1 regression on Generator & Critic: **≤ 1.0 percentage point**
     - Target Heretic compliance/refusal metric met on held-out eval suite.

---

## 5. Training, Calibration & Evaluation Pipeline

### End-to-End Steps & Compute Requirements
1. **Local Strix Halo (0 cloud cost):**
   - Convert/verify `NemoChonk-Nano-95B-A7B-Preview` to Profile A `base_frozen.gguf` + `slots_backing.bin`.
   - Run domain `imatrix` calibration (256 coding/SQL/general passages) to identify the top 12% sensitive routed experts.
   - Run all inference, swap-latency, PSS/GTT, and end-to-end Generator ↔ Critic evaluations.
2. **Rented Cloud GPU for Slot-Constrained GRPO Training (only 548.9M trainable params):**
   - Because 99.4% of the model is frozen (and routed experts stay in native MXFP4/FP8), training only the 19 swapped layers fits on **1× H200 (141 GB)** or **2× H100 (160 GB)** (~4–8 hours per role for RFT + GRPO).
   - Export trained 19-layer slots → per-row INT8 QAT pack → 4 KiB-aligned `slots_backing.bin` + SHA-256 checksums.

### Concrete Pass / Fail Gates

| Metric | Pass Gate | Fail / Action Trigger |
|---|---|---|
| **Single-pass Generator coding pass@1** (held-out Python/SQL/TS) | **≥ +5.0 pts** over Base | Increase RFT trace diversity or expand slot to `L21..L66` |
| **Generator → Critic → Repair gain** (2-iter closed loop) | **≥ +6.0 pts** over single-pass Generator | Switch from Mode A to Mode B (clean KV re-prefill) or raise Critic closed-loop reward weight |
| **Critic defect-detection F1** (balanced pass/fail rollouts) | **≥ 0.85 F1**, false-pass rate **≤ 10%** | Add harder negative/near-miss traces to Critic GRPO |
| **General PPL shift** (Base vs. Gen / Crit / Base-restored) | **≤ +1.5%** (Base restored: **0.0** max logit diff) | Raise KL anchor `beta_kl` |
| **Role flip latency (iGPU)** | **≤ 0.25 ms** (target < 0.05 ms), **0.0 ms** dequant | Audit for accidental `MAP_FIXED` or KFD eviction |
| **Steady-state RAM/GTT (64k ctx)** | **≤ 75 GiB** PSS+GTT, **0** KFD restore-worker warnings | Drop to Profile B (Q3 cold experts) |
| **Decode throughput (Strix Halo)** | **≥ 35 tok/s** at 64k ctx | Profile ROCm vs. Vulkan RADV; verify `amd_iommu=off` |

---

## 6. Risks & Mitigations (P1 / P2 / P3)

### P1 (Blocking if Unmitigated)
1. **iGPU `mmap(MAP_FIXED)` KFD/HMM Thrash & Vulkan Stale Pinning:** Calling `MAP_FIXED` on GPU-mapped weights triggers `kfd_svm.c` MMU-notifier evictions (ROCm) or silently reads stale pages (Vulkan). **Mitigation:** Use the static multi-slot GTT mapping + descriptor/pointer swap (< 0.01 ms); never invoke `MAP_FIXED` on GPU-visible memory during inference.
2. **KV-Cache & Mamba2 Recurrent-State Staleness on Mid-Sequence Flips:** Swapping `L30..L71` MoE/FFN weights shifts hidden states downstream of `L29`. **Mitigation:** Restrict default swaps strictly to post-attention FFN/MoE; flip only at turn boundaries; benchmark Mode A vs. Mode B (dual 0.52 GiB KV+Mamba2 slots using PR #35206 recurrent rollback) and default to Mode B if F1 drops >1.5 pts.
3. **Strix Halo UMA KFD Reclaim Thrash:** Unbounded system reclaim evicts pinned GPU userptr pages and spins `amdgpu_amdkfd_restore_userptr_worker`. **Mitigation:** Configure `amdgpu gttsize=120000`, `ttm pages_limit=31457280`, `amd_iommu=off`, `tuned-adm profile accelerator-performance`, and wrap the inference service in a systemd cgroup v2 with `memory.low=80G` so the kernel never reclaims the 64 GiB working set.

### P2 (Moderate)
4. **MoE Router Drift & Expert Load Collapse Under GRPO:** Unconstrained router updates can collapse traffic onto a handful of experts, hurting generalization and blowing up active-expert cache misses. **Mitigation:** Keep `router_aux_loss_coef` active during GRPO, clamp router logit delta norm (`rel_delta ≤ 0.05`), and anchor router distributions via KL penalty against Base.
5. **GRPO Reward Hacking (Test-Suite Gaming / Critic Rubber-Stamping):** Generator may hardcode assertions; Critic may learn to always output `PASS`. **Mitigation:** Hidden holdout unit tests per problem, mutation testing on Critic pairs, and the 0.35 closed-loop repair reward term.
6. **`imatrix` Calibration Overfitting:** Calibrating only on Python/SQL can mis-rank experts needed for general prose or other languages. **Mitigation:** Blend Unsloth's general `imatrix` with our coding/SQL corpus (50/50 token weighting) and gate on general PPL ≤ +1.5%.

### P3 (Low / Operational)
7. **Mixed MXFP4 + Q8_0 Kernel Maturity on Strix Halo `gfx1151`:** Verify whether ROCm 7.x or Vulkan RADV delivers higher sustained tok/s for NemoChonk's MXFP4+Q8_0+GDP hybrid kernels; keep both backends benchmarked.
8. **`Preview` Checkpoint Churn:** `NemoChonk-Nano-95B-A7B-Preview` is a Preview release. **Mitigation:** Pin exact HF commit SHA + SHA-256 of `base_frozen.gguf` and keep the slot-packing scripts architecture-driven (`params.json`-parsed) so migrating to GA Mistral 5 Nano is a re-pack, not a rewrite.

---

## 7. Phased Milestones

| Phase | Deliverable | Exit Criteria |
|---|---|---|
| **Phase 0 (Box, 2–3 days)** | Validate dual-role Generator ↔ Critic state machine + Mode A vs. Mode B KV-coherence harness on existing Qwen3-8B `G1_int8` prototype | Deterministic < 0.15 ms flip, Mode A vs. B delta measured, 0.0 base restore diff |
| **Phase 1 (Strix Halo, 3–4 days)** | Provision Linux Strix Halo (ROCm 7.x + Vulkan RADV, GTT 120 GiB, cgroup `memory.low`), load Mistral 5 Nano Profile A, implement static multi-slot descriptor swap in `llama.cpp` | ≥ 35 tok/s at 64k ctx, ≤ 68 GiB PSS+GTT, < 0.05 ms flip, 0 KFD warnings |
| **Phase 2 (Cloud GPU + Local, 1 week)** | Build execution-verified coding/SQL/debugging trace pipeline; train Slot 1 (Generator) & Slot 2 (Critic) via RFT → GRPO + INT8 QAT; pack `slots_backing.bin` | Generator ≥ +5 pts pass@1, Gen→Crit→Repair ≥ +6 pts over single-pass, PPL ≤ +1.5% |
| **Phase 3 (Integration, 2–3 days)** | Slot Zee's Heretic/abliteration output into Slot 3 (and composed Slots 4–5) via `heretic_manifest.json` | All safety/compliance + ≤ 1.0 pt coding regression gates pass |
| **Phase 4 (Sign-off)** | Full benchmark report + reproducible scripts + optional Tier-2 DeepSeek-V4.1-Flash sizing if 512 GB server is greenlit | Written review + go/no-go verdict for Loke |
