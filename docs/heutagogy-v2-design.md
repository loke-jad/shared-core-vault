# Heutagogical PTE v2: principles, v1 audit, and code-level design

**Author:** technical reviewer · **For:** the owner and reviewers · **Date:** Dec 24, 2026 (PT)
**Scope:** Qwen3-8B `G1_int8` closed-loop Learner PTE experiment (`base` / `critic_pte` / `learner_pte` slots), 15 GiB RAM, CPU only.
**Status:** Design proposal only. I read the repo without changing it. The only file I created is this one.

---

## 0. Summary

- **Round 2 of v1 has not finished, and it is not running.** `q4-runs/closed_loop_r2_eval_1024.json` has `"stage3_complete": false`. It stopped after **23 of 36** held-out tasks, and the file was last written at **07:17 PT today**. No closed-loop process is running. Of the 23 tasks done, **9 passed**. On the same 23 tasks, the earlier Regime #4 run at 1024 tokens, which had no `learner_pte`, scored **10**. So far the closed loop is **−1 task**: `js_04` and `c_01` were lost and `log_01` was gained. `learner_pte` was picked on **23 of 23** solve turns. 13 tasks are still undone: `sh_03`, `sh_04`, `sys_04`, `org_01`–`org_04`, `ext_03`, `ext_04`, `bet_01`–`bet_04`.
- **The four failures the reviewer listed are real, and the code shows why.** Three more problems add to them:
  1. **Coding repair got no help and failed every time.** `critic_pte` was picked for all 14 Round 2 repairs so far and fixed 5, none of them coding. In Round 1 it failed all 3 coding repairs.
  2. **Failed attempts teach nothing.** `curate_pass_memories()` keeps only memories from PASS turns, so every coding failure lesson was thrown away.
  3. **The Round 2 default is biased.** When the picker's JSON fails to parse, the fallback is `learner_pte`. That happened on 3 turns (`c_03`, `sh_01`, `sh_02`).
- **v2 design in one paragraph.** The learner keeps choosing, but its choices now run inside evidence gates:
  - An offline **"instruction manual"**, requested through a metered `consult_manual(domain, query)` action, with availability that fades.
  - A **"buddy"**: a 3-rung hint ladder run on the `critic_pte` slot that is already loaded, so it costs **0 extra RAM**. Hints come only after an independent attempt fails, and the buddy is **off in Round 2**.
  - A **Capability Ledger / Slot Manifest**. It is shown in the router prompt and enforced by a hard domain-eligibility gate, so `learner_pte` can't be chosen for a domain where it has too few traces or no measured gain.
  - **Domain-partitioned memory** with a similarity cutoff. It returns nothing rather than an off-domain memory, and it stores failure anti-patterns.
  - A **nonlinear practice curriculum** with per-domain trace quotas (≥4–6 per domain key, with each coding language counted separately). It uses generated, verified practice variants and fading manual and buddy support. `learner_pte` is trained only after the quotas are met, with domain-balanced sampling.

  All of this costs well under 0.1 GiB of RAM and adds no new model weights.
- **Leakage:** the 36 eval tasks stay firewalled. Manuals, buddy micro-patterns, generated variants and ledger calibration all come from practice, train-debug, or generic reference text. An automated n-gram and AST overlap check runs against `EVAL_TASKS` before anything is used.

---

## 1. Heutagogy grounding (short synthesis and primary sources)

**What heutagogy is.** Hase & Kenyon (2000) define heutagogy as *the study of self-determined learning*. They build it on capability theory: capable people "know how to learn; are creative; have a high degree of self-efficacy; can apply competencies in novel as well as familiar situations". They also build it on Argyris & Schön's double-loop learning, which "involves the challenging of our theories in use, our values and our assumptions rather than simply reacting to problems with strategies found in single loop learning." Blaschke & Hase list five principles: **learner agency**, **self-efficacy and capability**, **metacognition and reflection (double-loop learning)**, **non-linear learning**, and **learning how to learn**. On resources they write that these "may be relatively comprehensive at the start but will taper off as the learner pursues their own interest". They also describe the pedagogy–andragogy–heutagogy (PAH) continuum as "a form of scaffolding, but it is aimed more at releasing the inherent agency in those who have become passive learners".

**How this applies to our pipeline.** v1 gave the model *agency* (it picks the task, slot, strategy and memories) but none of the *supports and feedback loops* that make agency productive. In heutagogy, agency is negotiated and scaffolded, and the scaffolding fades. The learner also gets resources, peers or mentors, and reflection on its own process. v1 had a self-directed loop with no manual, no buddy, no record of what it was actually good at, and no way to question its own routing policy.

| Principle | What it means | v1 failure it explains | v2 mechanism |
|---|---|---|---|
| **Learner-negotiated resources; resources "taper off"** (Blaschke & Hase, *So, You Want to Do Heutagogy*; Blaschke 2012) | The learner can ask for reference material, and the material is rich early and reduced later. | No reference material at all. Several coding failures were API, spec or edge-case mistakes: `flatten_dict` dropped empty dicts even though the prompt said to keep them, JS CSV quoting, Bash `10#`, C `strtok_r` implicit declaration, JS `size is not defined`. | **A. Instruction manual**: domain-scoped offline docs, pulled with `consult_manual(domain, query)`. Full access in early practice, faded later, off or costed in Round 2. |
| **Scaffolding and fading support** (PAH continuum, Blaschke 2012; Wood, Bruner & Ross 1976 on contingent tutoring) | Support depends on need and is withdrawn as competence grows. | No "buddy". After a failure the model chose repair, defer or move on alone, and repair ran with only the raw verifier error. | **B. Buddy**: a 3-rung hint ladder on `critic_pte`, used only after a failed independent attempt. It fades across practice and is off in Round 2. |
| **Double-loop learning / metacognition** (Argyris & Schön 1996 via Hase & Kenyon 2000; Blaschke & Hase) | Reflect on the *governing policy*, not only on the answer. | The router never looked at its own record: `learner_pte` 23/23, and `plan_then_solve` went from 12/36 in the earlier R4 run to 15/23. | **C. Capability Ledger** shown in the prompt, plus a hard eligibility gate and a strategy penalty based on accuracy per second. |
| **Capability vs competence; capability = competence in novel situations** (Stephenson 1992, cited by Hase & Kenyon 2000) | Separate domain skill from transferable "knowing how to learn". | One flat memory pool. Sports-betting memories M11/M12 were pulled into `js_01`, `js_03`, `js_04`, `ext_01` and `ext_02`. | **D. Domain-partitioned memory** with a cutoff, plus reflection cards split into *domain competence* and *cross-domain capability*. |
| **Self-efficacy** (Bandura 1977; Hase & Kenyon 2000) | Belief in one's ability, built from mastery experiences and calibrated to real performance. | The model was confident but miscalibrated. It gave reasons like "Leverage Devig and Kelly Criterion knowledge for LRU cache design". Coding practice went 1/4. | **C + E.** The ledger records measured per-domain pass rates, so confidence is checked against evidence. Extra practice goes to low-mastery domains. |
| **Non-linear learning; learner-directed path** (Hase & Kenyon 2007; Blaschke & Hase) | The path is not fixed or sequential. The learner revisits and goes deeper where needed. | Round 1 gave one shot per sub-skill (4 coding tasks, 1 per language). Python, JS and Bash failed and were never retried, which left 1 of 25 traces from coding. | **E. Nonlinear curriculum**: extra practice and repair cycles, verified variants, and per-domain quotas before the weight update. |
| **Learner agency** (Blaschke & Hase) | The learner decides what and how to learn. | Agency without information: the model chose slots with no data on what each slot had learned. | Keep agency, but **within evidence gates**. The model still picks, and the harness vetoes choices the evidence rules out and logs each veto. |

**Primary sources (checked):**
- Hase, S. & Kenyon, C. (2000). *From andragogy to heutagogy*. ultiBASE. Archived copy: http://web.archive.org/web/20111008093300/http://ultibase.rmit.edu.au/Articles/dec00/hase2.htm (I read the capability and double-loop passages there).
- Hase, S. & Kenyon, C. (2007). *Heutagogy: A child of complexity theory*. Complicity 4(1). https://doi.org/10.29173/cmplct8766
- Blaschke, L. M. (2012). *Heutagogy and lifelong learning: A review of heutagogical practice and self-determined learning*. IRRODL 13(1), 56. https://doi.org/10.19173/irrodl.v13i1.1076
- Blaschke, L. M. (2021). *The dynamic mix of heutagogy and technology: Preparing learners for lifelong learning*. BJET 52, 1629–1645. https://doi.org/10.1111/bjet.13105
- Blaschke, L. M. & Hase, S. *So, You Want to Do Heutagogy: Principles and Practice*, ch. 2 in *Unleashing the Power of Learner Agency* (EdTechBooks). PDF: https://edtechbooks.s3.us-west-2.amazonaws.com/pdfs/275/4294.pdf. I couldn't confirm the book's year, so I cite it without one. It cites Blaschke & Hase (2015), *Heutagogy: A holistic framework for creating twenty-first-century self-determined learners*, in *The Future of Ubiquitous Learning*, Springer, https://doi.org/10.1007/978-3-662-47724-3_2.
- Argyris, C. & Schön, D. (1996). *Organizational Learning II: Theory, Method, and Practice*. Addison-Wesley. Also Argyris (1977), *Double loop learning in organizations*, HBR, https://hbsp.harvard.edu/product/77502-PDF-ENG.
- Stephenson, J. & Weil, S. (1992), *Quality in Learning: A Capability Approach in Higher Education*, and Stephenson, J. (ed.), *Capability and Quality in Higher Education* (Kogan Page, 1992; Routledge reissue https://doi.org/10.4324/9781315042046). I cite these as Hase & Kenyon (2000) cite them.
- Bandura, A. (1977). *Self-efficacy: Toward a unifying theory of behavioral change*. Psychological Review 84(2), 191–215. https://doi.org/10.1037/0033-295X.84.2.191
- Wood, D., Bruner, J. & Ross, G. (1976). *The role of tutoring in problem solving*. J. Child Psychol. Psychiatry 17(2), 89–100. https://doi.org/10.1111/j.1469-7610.1976.tb00381.x

---

## 2. Audit of v1, grounded in the actual files

**Files inspected (read-only):**
- `work/02-pte-tuning/run_heutagogical_closed_loop.py` (1,120 lines; commit `42b27ef`)
- `work/02-pte-tuning/heutagogical_practice_tasks.py` (24 `PRACTICE_TASKS`, `check_zero_overlap_all()`)
- `work/02-pte-tuning/bench_heutagogical_multidomain.py` (prompt builders, `generate_text`)
- `work/02-pte-tuning/multidomain_bench_data.py` (`EVAL_TASKS` ×36, `TRAIN_DEBUG_ITEMS` ×37, `make_critic_repair_prompt`, `extract_code_block`)
- Results: `q4-runs/closed_loop_r1_practice.json`, `q4-runs/closed_loop_r2_eval_1024.json` (partial), `q4-runs/heutagogical_closed_loop.log`, `q4-runs/qwen3_8b_wg_heutagogical_learner.meta.json`, `q4-runs/bench_heutagogical_r4_1024.json` (baseline)

**Slots.** `ZeroCopyThreeSlotViews` maps a 12-slot backing file: slots 0–7 are base layers `[12,15,18,21,24,27,30,33]`, 8–9 are `critic_pte` L30/L33, and 10–11 are `learner_pte` L30/L33. Each layer is 96 MiB of BF16.

### 2.1 Coding trace starvation (1 of 25)
- **Practice set.** `PRACTICE_TASKS` has 4 coding tasks, **one per language**: `pr_py_01`, `pr_js_01`, `pr_c_01`, `pr_sh_01`.
- **Round 1 results.** Python, JS and Bash failed on the first attempt, and the `critic_pte` repair failed on all three. Only C passed. Round 1 finished 17/24.
- **Harvesting rules** (`run_stage1`):
  - A first-attempt pass adds 1 `direct_pass` trace.
  - A successful repair adds 2 traces, `repair_pass` and `distilled_solve`.
  - A failed task adds **nothing**.
- **Result.** `harvested_traces` holds 25 traces, and the only coding one is `direct_pass pr_c_01`.
- **Failed tasks can't be retried.** Once a task fails it leaves the "remaining" menu, because `rem_ids` only includes `unattempted` and `deferred`. The one deferred task, `pr_org_03`, was revisited and passed.
- **Training sees the imbalance.** `run_stage2` samples uniformly: `batch = rng.sample(tr_cached, min(args.batch_size, len(tr_cached)))`. About 4% of what `learner_pte` learned was coding.
- **This was predictable.** In every earlier regime, coding was the weakest area (R4 at 1024 tokens: 4/16).

### 2.2 Cross-domain memory pollution
- **No retrieval filter.** The model picks `recall_ids` from a flat "Saved Memory Index" in `make_3slot_picker_prompt()`. The code only checks that each ID exists (`valid_mem_map`). It never checks domain, language or similarity.
- **Round 2 so far:** 46 recalls, **14 of them cross-domain**, spread over 8 of 23 turns.
  - `js_01` and `js_04` recalled M11 (Devig) and M12 (Kelly). The stated reason for `js_04`: "Leverage Devig and Kelly Criterion knowledge for LRU cache design".
  - `js_03` recalled M10 (logic) plus M11 and M12.
  - `ext_01` and `ext_02` recalled M11 and M12. The stated reason for `ext_01`: "about handling vague briefs, which I have experience with from M11 and M12".
- **Round 1 seeding made it worse.** `curate_pass_memories(memories, max_items=12)` keeps the first 12 PASS memories in time order. It dropped the 3 organization PASS memories (M21, M24, M25), and **none of the 12 seeded memories is from organization**. Meanwhile 2 of the 12 are sports betting.
- **Failure lessons are discarded.** The same function drops every FAIL memory, including the useful coding failure notes: M1 "Preserve empty dicts as keys…", M2 "Use RFC-4180 for CSV parsing…", M9 "Use double quotes for variables in bash…".

### 2.3 Router collapse (100% `learner_pte`)
- **Every solve used `learner_pte`.** That covers all 23 Round 2 solve turns.
- **The prompt encourages it.** `make_3slot_picker_prompt()` lists `learner_pte` **first** and describes it as "your own self-learned PTE slot distilled from Round 1 verified wins & repairs". It says nothing about which domains those wins came from.
- **The fallback defaults to it.** When the picker output doesn't parse, the default is `"slot": "learner_pte"`. `_normalize_slot(..., default)` returns the same default. This decided `c_03`, `sh_01` and `sh_02`.
- **Nothing checks eligibility.** No code compares the choice with per-domain evidence, and the Round 1 record for coding was 1/4 with 1 trace.
- **Session framing primes it.** The start-of-session summary says "…and your trained learner_pte slot."

### 2.4 Strategy drift (`plan_then_solve`)
- **More planning in Round 2.** It was chosen on **15 of 23** turns, against 12/36 in the earlier R4 run at 1024 tokens.
- **Planning is slow.** `plan_s` totals **1,676 s**, compared with 2,103 s of solve time. Planning added about 80% on top of solving.
- **Planning did not help coding.** All 4 JS tasks and `py_04`, `c_01` and `c_02` used `plan_then_solve` and failed.
- **Nothing pushes back.** Strategy choice has no measured cost or accuracy attached, and the failed plans were never reflected on.

### 2.5 No manual, no buddy
- **Prompts carry no reference material.** `make_direct_prompt`, `make_plan_prompt` and `mdb.make_critic_repair_prompt` contain only the task, recalled lessons, an optional plan, and the verifier error.
- **The picker has no "consult" action.** Its only actions are pick, skip and stop.
- **Repair is unaided and weak on coding.** Repair uses `critic_pte` and the raw error. In Round 2 so far, 5 of 19 repairs passed, all on `critic_pte`, and **0 coding repairs passed**. In Round 1, 0 of 3 coding repairs passed.
- **Verifier errors can mislead.** Node's stack trace puts the test harness frames first, so the 260-character `verifier_error[:260]` shown at recovery is mostly `node:internal/modules/...` lines. For `pr_sh_01`, the repair ran to the 1024-token cap and ended in prose.

### 2.6 Other findings
- **P2: Round 2 is unfinished** (see §0). Before anyone draws conclusions about v1, resume it with `--resume` or report it as partial.
- **P3: Round 1 wall time looks wrong.** `stage1_seconds` is **78,025 s (21.7 h)**, but the recorded solve, plan and repair time adds up to about 2,152 s. Either the process was paused or suspended, or timing includes something else. Check this before using Round 1 time for planning.
- **P3: eval prompt used as a probe.** `run_stage2` and `run_stage3` use `mdb.EVAL_TASKS[0]["prompt"]` for the 1-thread base-restore logit check. It is a forward pass only, with no generation and no training, so this is not training leakage. Still, for strict hygiene, v2 should probe with a fixed neutral string.
- **P3: memories written during eval.** Memories written during Round 2 (`origin="round2_eval"`) can be recalled by later eval tasks, for example `py_03` recalled `py_01`/`py_02` memories. That is within-session transfer, not train/eval leakage, but it makes task order matter. Keep it, but apply the domain filter to it.
- **Overlap check is shallow.** `check_zero_overlap_all()` compares IDs, titles and exact normalized prompt hashes. It would miss paraphrases, which matters once v2 generates variants (§4).

---

## 3. v2 code-level architecture

**Proposed new modules.** These would sit beside the v1 files, and the v1 files stay unchanged:
- `heutagogy_v2_manual.py`
- `heutagogy_v2_buddy.py`
- `heutagogy_v2_ledger.py`
- `heutagogy_v2_memory.py`
- `heutagogy_v2_curriculum.py`
- `run_heutagogical_closed_loop_v2.py`, which imports `bhm`, `mdb`, `hpt` and `plg` the same way v1 does.

**Domain key.** Use `domain_key(task) = task["sub"] if task["domain"] == "coding" else task["domain"]`. That gives 9 keys: `python`, `javascript`, `c`, `bash`, `sysadmin`, `organization`, `logic`, `extrapolation`, `sports_betting`. v1 treated all of coding as one domain, which hid that its single coding trace was C.

### 3.A "Instruction manual": learner-requested offline reference, with fading

**Content.** `manuals/<domain_key>.jsonl` holds generic reference snippets, each 80–250 tokens:
- Python stdlib notes (`dict`, sorting keys, `functools.cmp_to_key`)
- Node.js notes (`assert.deepStrictEqual`, string comparison, `Map`)
- C notes (feature-test macros such as `_POSIX_C_SOURCE`, `strtok_r`, `strdup`, integer limits)
- Bash notes (`read -r`, `IFS`, `10#`, `mapfile`, quoting)
- sysadmin config syntax, logic heuristics, JSON-output rules, and betting formulas stated generically

**Sources:** upstream documentation text, or snippets written by hand from it. **Never** from any task, verifier, or `ref_solution`.

```python
@dataclass
class ManualEntry:
    id: str            # "c.feature_test_macros"
    domain_key: str    # "c"
    title: str
    text: str          # <= 250 tokens, generic
    tags: list[str]
    source: str        # "man 3 strtok", "MDN", ...

class Manual:
    def __init__(self, root: Path): ...
    def search(self, domain_key: str, query: str, k: int = 2) -> list[ManualEntry]:
        # search ONLY manuals/<domain_key>.jsonl (+ "general" bucket); BM25 over title+tags+text
        ...

@dataclass
class ManualBudget:
    phase: str                  # "practice_early" | "practice_late" | "eval"
    per_task_consults: int      # early 3, late 1, eval 0 (or 1 costed)
    session_consults: int
    def allow(self, task_id: str) -> bool: ...
```

**Learner negotiation.** Add `"consult_manual"` to the picker's action list, and add `manual_query` to the recovery decision after a failure:
```
- action: "pick" | "skip" | "stop" | "consult_manual"
- manual_query: short search phrase (only for consult_manual)
```
- A consult returns at most 2 entries, which are put in front of the next solve or repair prompt for that task as `Reference (manual):`.
- The consult costs one turn of the budget, so the learner has to weigh it.
- Log every consult as `{"task_id", "domain_key", "query", "entry_ids", "phase"}`.

**Fading schedule:**

| Phase | Manual access |
|---|---|
| Practice rounds P1–P2 (including repair) | Up to 3 consults per task, and the harness may *offer* one after a failure ("manual available for c: feature-test macros?") |
| Practice rounds P3+ | 1 consult per task, on request only |
| **Round 2 held-out eval (primary metric)** | **Off.** This measures what the weights and memories learned. |
| Round 2 "open-book" arm (secondary, reported separately) | 1 costed consult per task, logged, so we can see how much the manual helps at inference |

**Why this targets v1:** several coding failures were knowledge gaps a manual would cover. Examples: C `strtok_r` implicit declaration (missing `_POSIX_C_SOURCE` or header), Bash `10#`, JS `ReferenceError: size is not defined` (a self-inflicted bug that a manual helps with only indirectly; the buddy localization hint fits better), and RFC-4180 quoting.

### 3.B "Buddy": fading 3-rung hint ladder on the loaded `critic_pte` slot (0 extra RAM)

**Slot choice.** The buddy runs on `critic_pte`, which is already mapped in `ZeroCopyThreeSlotViews`. A flip costs about 0.007 ms median. No new weights are loaded. The buddy **never writes the solution**. It writes a hint of 120 tokens or fewer, and the learner (on its chosen slot) then attempts the repair.

**Trigger.** Only after an **independent attempt fails** verification, meaning the first solve was unaided apart from allowed manual consults. It replaces the unaided `make_critic_repair_prompt` call during *practice* only.

```python
RUNGS = {
  1: "Locate the fault: name the line/construct that caused the verifier error and ask ONE Socratic question "
     "that helps the solver find the fix. Do NOT give code.",
  2: "Give one API/edge-case nudge (e.g. which stdlib function, which boundary case is mishandled). "
     "At most one line of pseudo-code. Do NOT write the full solution.",
  3: "Show ONE analogous worked micro-pattern from the pattern library for this domain that is NOT this task. "
     "Then state how it differs from the current task.",
}

def buddy_hint(model, tok, views, gates, task, failing_output, verifier_error,
               rung: int, manual_hits: list[ManualEntry], pattern_lib: PatternLib) -> str:
    views.switch_and_bind("critic_pte", gates)
    err = clean_verifier_error(verifier_error)        # strip node:internal frames / tmp paths; keep assert diff
    prompt = build_buddy_prompt(task, failing_output[-1500:], err, RUNGS[rung],
                                manual_hits, pattern_lib.lookup(domain_key(task), err) if rung == 3 else None)
    hint, _, _ = bhm.generate_text(model, tok, prompt, max_new_tokens=120, stop_mode=None)
    return sanitize_hint(hint, task)                  # reject if it contains the task's function body verbatim
```

**Rung progression within a task.** Start at rung 1. If the repair still fails and budget remains, go to rung 2, then rung 3. Record `(task, rung_reached, repaired)`.

**Fading across practice:**

| Practice round | Max rung |
|---|---|
| P1 | 3 |
| P2 | 2 |
| P3+ | 1 |
| **Round 2 eval** | **Buddy OFF.** Repair goes back to the v1 unaided path, so results stay comparable with v1 and the R4 baselines. |

**Pattern library for rung 3.** `patterns/<domain_key>.jsonl` holds worked micro-patterns taken **only** from `TRAIN_DEBUG_ITEMS` fixed solutions (37 items, already disjoint from eval) and from generic idioms. Each pattern goes through the §4 overlap check.

**Trace harvesting from buddy-assisted repairs.** When a buddy-assisted repair passes, harvest it, but record `assisted_rung`. During training, down-weight assisted traces or rewrite them: the `distilled_solve` form pairs the *clean* direct prompt with the verified output, so the manual and buddy text never appear in training prompts. v1 already builds `direct_prompt_clean = bhm.make_direct_prompt(t, None, None)`, so reuse that.

**Optional frontier mentor (only if the owner wants it).** A stronger external model could review Round 1 practice failures offline and produce hint text. Conditions:
- It sees **practice tasks only**.
- Its outputs pass the §4 leakage check.
- It is never called during Round 2.
- Nothing is sent anywhere without the owner's explicit approval, because this would mean contacting an outside service.

Default: **off**. The local `critic_pte` buddy is enough to test the idea.

### 3.C Double-loop learning and a calibrated router

**Single loop vs double loop here.**
- Single loop: a task fails, so repair the answer. v1 did this.
- Double loop: ask whether the *policy* that chose the slot, strategy and memories is sound for this domain, then change the policy.

**Capability Ledger / Slot Manifest.** This is a small JSON file, `ledger.json`, written only from **practice** outcomes and practice validation probes.

```python
@dataclass
class DomainLedger:
    domain_key: str
    verified_traces: int = 0
    practice_attempts: int = 0
    practice_passes: int = 0
    # validation probes on held-back PRACTICE variants (never eval): pass counts per slot
    probe_n: int = 0
    probe_pass: dict = field(default_factory=lambda: {"base": 0, "critic_pte": 0, "learner_pte": 0})
    strat_n: dict = field(default_factory=lambda: {"direct": 0, "plan_then_solve": 0})
    strat_pass: dict = field(default_factory=lambda: {"direct": 0, "plan_then_solve": 0})
    strat_secs: dict = field(default_factory=lambda: {"direct": 0.0, "plan_then_solve": 0.0})
    kl_drift: float | None = None     # learner vs base KL on practice-domain prompts

    def posterior(self, slot: str, a0=1.0, b0=1.0) -> float:       # Beta(1,1) empirical-Bayes mean
        s = self.probe_pass[slot]; return (s + a0) / (self.probe_n + a0 + b0)

    def lift(self, slot: str) -> float:
        return self.posterior(slot) - self.posterior("base")

    def acc_per_min(self, strat: str) -> float:
        n = max(1, self.strat_n[strat]); secs = max(1.0, self.strat_secs[strat])
        return (self.strat_pass[strat] / n) / (secs / n / 60.0)
```

**Probe design.** Before Round 2, and after each weight update, run a small probe: for each domain key, 2–3 **held-back practice variants** (§3.E) are solved once on each of `base`, `critic_pte` and `learner_pte`, with `direct` and `plan_then_solve`. That is about 9 × 3 × 3 × 2 ≈ 160 short generations in the worst case. Run it with `direct` only to cut it to about 80. Greedy decoding makes this deterministic. The probe uses practice-derived tasks only.

**Router prompt injection.** Add a manifest block to `make_3slot_picker_prompt`:
```
Slot Manifest (measured on practice probes; you may choose only ELIGIBLE slots):
  javascript: traces=1  base 1/3  critic 0/3  learner 0/3  -> learner_pte NOT ELIGIBLE (insufficient evidence)
  sysadmin:   traces=5  base 2/3  critic 2/3  learner 3/3  -> learner_pte eligible
Strategy record: javascript direct 1/3 @42s avg; plan_then_solve 0/4 @118s avg
```

**Hard eligibility gate**, applied after parsing and before `switch_and_bind`:
```python
def gate_slot(requested: str, dk: str, ledger, parsed_ok: bool, K=4, min_lift=0.0) -> tuple[str, str | None]:
    L = ledger[dk]
    eligible = {"base", "critic_pte"}
    if L.verified_traces >= K and L.probe_n >= 2 and L.lift("learner_pte") >= min_lift:
        eligible.add("learner_pte")
    if not parsed_ok:
        # neutral fallback: best probe slot among eligible; ties -> base (never default to learner_pte)
        best = max(eligible, key=lambda s: (L.posterior(s), s == "base"))
        return best, f"parse_fail->{best}"
    if requested not in eligible:
        alt = "base" if L.posterior("base") >= L.posterior("critic_pte") else "critic_pte"
        return alt, f"veto {requested} in {dk}: traces={L.verified_traces}, lift={L.lift('learner_pte'):+.2f}"
    return requested, None
```
- **Log every veto.** The veto rate measures how well the model has calibrated its own routing. A falling veto rate across practice rounds is evidence of double-loop learning.
- **Repair slot.** Apply the same gate to the repair slot chosen in recovery.
- **Prompt order.** List slots in a neutral order, or rotate the order, so `learner_pte` isn't always first.

**Strategy check (anti-drift).** The learner still picks the strategy. If it picks `plan_then_solve` in a domain where `acc_per_min("plan_then_solve") < acc_per_min("direct")` and `strat_n["plan_then_solve"] >= 3`, the harness adds a one-line note to the *next* picker prompt: "In javascript, plan_then_solve: 0/4 at 118 s avg vs direct 1/3 at 42 s." Optionally, in eval, it can override the choice when the gap is large. I'd start with the note only, to keep agency, and test the override as an ablation.

**Double-loop reflection step.** At the end of each practice round, the model gets its ledger and writes 2–3 policy notes, for example "I over-use learner_pte in coding". These are stored as `capability`-scope memories (§3.D) and shown in later picker prompts. This is reflection on the governing policy, which is what double-loop learning means.

### 3.D Domain-scoped memory and negative reflections

**Memory schema:**
```python
@dataclass
class MemoryCard:
    id: int
    scope: str            # "competence" (domain-specific) | "capability" (cross-domain process)
    domain_key: str       # required for competence; "general" for capability
    kind: str             # "lesson" | "anti_pattern"
    title: str
    text: str             # <= 220 chars
    source_task: str
    origin: str           # "round1_practice" | "round2_eval"
    verified: bool        # True only if the source attempt PASSED, or the anti-pattern is tied to a verified failure cause
    tokens: set = field(default_factory=set)
```

**Retrieval.** The model may still *propose* `recall_ids`, but the harness filters them. As an option, the harness can *suggest* the top-2 in-domain cards.
```python
def retrieve(cards, task, proposed_ids, k_max=2, min_sim=0.12):
    dk = domain_key(task)
    pool = [c for c in cards if (c.scope == "competence" and c.domain_key == dk)
                             or (c.scope == "capability" and c.kind != "anti_pattern")]
    q = bm25_tokens(task["title"] + " " + task["prompt"])
    scored = sorted(((bm25(q, c.tokens), c) for c in pool), key=lambda x: -x[0])
    allowed = {c.id for s, c in scored if s >= min_sim}
    chosen = [c for c in cards if c.id in proposed_ids and c.id in allowed][:k_max]
    return chosen          # may be EMPTY: returning nothing beats injecting off-domain noise
```
- **Similarity.** Use BM25, implemented in pure Python, because `sentence_transformers` is not installed and an embedding model would cost RAM. Optionally, re-rank with mean-pooled Qwen hidden states. That uses the model already loaded and costs only compute, so try it only if BM25 proves too crude.
- **Language key.** Competence cards are keyed by `domain_key`, so a C memory is not injected into a JS task unless it is tagged `capability`.

**Writing memories.**
- Change `bhm.make_memory_write_prompt` so it asks for `scope`, `kind` and one line.
- **Keep verified failure anti-patterns.** For example: "Anti-pattern (python): recursing into nested dicts without keeping empty dict leaves drops {} values". Mark them `verified=True` only when the failure cause is visible in the verifier output.
- Replace `curate_pass_memories()`. The new version keeps PASS lessons **and** verified anti-patterns, and it fills **per-domain quotas** (for example up to 3 per domain key) instead of "first 12 in time order". That fixes the dropped organization memories.

### 3.E Nonlinear practice curriculum and balanced trace harvesting

**Goal.** Every domain key reaches a minimum number of verified traces **before** `learner_pte` is trained, with extra effort going where mastery is low.

**Practice pools.**
- Keep the 24 `PRACTICE_TASKS`.
- Add **generated variants**: `practice_variants/<domain_key>.py`. A variant is a new task built from a practice task's *template*, with changed parameters, data and identifiers. It comes with its own verifier, built with the same helpers (`mdb._run_python_tests`, `_run_node_tests`, `_run_c_tests`, `_run_bash_tests`).
- Optionally, let the model propose variants in practice. Keep a proposal only if its **reference solution passes its own verifier** and a garbage output fails, which is the same check as `hpt.self_test()`. Then run the §4 leakage check.
- Hold back 2–3 variants per domain key as **ledger probes** (§3.C). They are never used for training traces.

**Curriculum loop:**
```python
QUOTA = 5          # verified traces per domain key (tune 4..6)
MAX_ROUNDS = 4
for rnd in range(1, MAX_ROUNDS + 1):
    deficits = {dk: QUOTA - ledger[dk].verified_traces for dk in ledger}
    pool = [t for t in practice_pool(rnd) if deficits[domain_key(t)] > 0 and not solved(t)]
    if not pool: break
    # learner negotiates order within pool; harness guarantees weak domains stay on the menu
    run_practice_round(pool, manual=budget_for(rnd), buddy_max_rung=rung_for(rnd), ledger=ledger)
    retry_failed_with_fading_support(pool, rnd)      # failed tasks may be retried in later rounds
    double_loop_reflect(ledger)
train_learner_pte(balanced_sampler(traces, ledger))
run_probe_for_ledger(held_back_variants)
```

**Changes from v1:**
1. **Failed tasks can come back in later rounds**, with less support each time. In v1 a failed task left the menu for good.
2. **Coding gets more practice items.** Give each language at least 4–6 practice or variant tasks instead of 1.
3. **Domain-balanced sampling in Stage 2.** Replace `rng.sample(tr_cached, ...)` with sampling by domain key:
   ```python
   def balanced_batch(tr_by_dk: dict[str, list], bs: int, rng) -> list:
       dks = [d for d, v in tr_by_dk.items() if v]
       out = []
       while len(out) < bs:
           dk = rng.choice(dks)                  # uniform over domain keys, not over traces
           out.append(rng.choice(tr_by_dk[dk]))
       return out
   ```
   Optionally weight traces by `1/(1 + assisted_rung)`.
4. **Per-domain micro-slots (optional).** Each extra slot adds 2 × 96 MiB = 192 MiB to the backing file. Coding-only and non-coding slots would mean 14 slots, about 1.31 GiB mapped. That is feasible at inference, where load PSS was about 7.7 GiB. It is **not** recommended for v2.0, because one balanced slot plus the ledger gate is simpler and easier to attribute in ablations. Revisit if the balanced slot still hurts coding.

**Training guard.** Stage 2 refuses to train, or trains only the domain keys that qualify, if any domain key has fewer than 2 verified traces. It logs the gap instead of quietly training a 1/25 coding mix.

---

## 4. Zero-leakage and 15 GiB RAM / CPU-only checks

### 4.1 Leakage firewall for the 36 held-out `EVAL_TASKS`
1. **Eval tasks are read only in Stage 3.** Practice, variant generation, manual building, buddy pattern building, ledger probes, Stage 2 training and reflection never load `mdb.EVAL_TASKS`. Enforce this by passing task lists explicitly, and add an assertion that logs which task IDs each stage touched.
2. **Extend the overlap check.** `hpt.check_zero_overlap_all()` compares IDs, titles and exact hashes. Add `leak_check(artifact_text)` for every new artifact: manual entries, buddy patterns, generated variants and their reference solutions, ledger probe tasks, and harvested traces. It flags:
   - any eval task ID or title appearing;
   - 8-gram Jaccard ≥ 0.3, or a longest common token run ≥ 12, against any eval prompt, verifier harness or `ref_solution`;
   - for code, shared normalized AST or identifier patterns above a threshold.
   Any hit blocks the artifact and is logged.
3. **Manuals are generic.** They are written or copied from upstream docs before any eval contact, then frozen and hashed. The hash is recorded in the results.
4. **Buddy off in Round 2**, and the manual off in the primary Round 2 metric. The optional open-book arm is reported separately and never mixed into the headline number.
5. **Ledger and policy notes come from practice only.** Nothing observed during Round 2 updates the ledger, the gates, the manual budget or the memory store used by *later* eval tasks, except the within-session eval memories, which v1 already allowed. Keep those domain-filtered. For the cleanest ablation, also run a "no within-eval memory" arm.
6. **Probe string.** Replace `mdb.EVAL_TASKS[0]["prompt"]` in the base-restore checks with a fixed neutral string.
7. **Frozen eval protocol.** Fix decoding (greedy, as now), token caps (1024/1024/256), turn limit (40) and seed before running. Report the partial v1 Round 2 as partial.

### 4.2 RAM and CPU budget

| Item | v1 measured | v2 added |
|---|---|---|
| Model load (Stage 3) | PSS 7,681 MiB at load | 0 (same 12-slot backing, 1.21 GB mapped) |
| Stage 2 training peak | RSS 14,229 MiB (about 13.9 GiB) | about 0. More traces means more cached L30 prefix states. Each cached prefix is roughly seq_len × 4096 × 2 bytes, about 6 MiB at 768 tokens. 60 traces ≈ 0.37 GiB, against about 0.15 GiB for 25. Stage 2 is the tight phase, so **cap cached traces at about 64, or cache prefixes to disk and reload per batch** if the peak goes above 14.6 GiB. |
| Manuals + patterns + memory cards | – | Text, well under 5 MiB |
| BM25 index | – | Under 1 MiB |
| Ledger JSON | – | Negligible |
| Buddy hints | – | At most 120 generated tokens per hint, and only in practice |
| Manual consults | – | At most about 500 extra prompt tokens, which adds prefill time only |

**Time cost.**
- CPU decode is the limit. In Round 2 so far, solve time averaged about 90 s per task.
- Extra practice rounds: each added verified coding trace costs roughly 1–3 generations of 30–200 s. Budget **+2 to 4 h** of practice.
- The ledger probe costs about 80 generations, roughly **1.5–2.5 h**.
- Buddy hints are short, roughly **+10–20 min** per practice round.
- Stage 2 stays about 15 min.
- Keep 8 threads, as in v1.

---

## 5. Recommended build order and A/B ablation plan

### Build order
0. **Finish or label v1.** Resume Round 2 with `--resume`, or record it as 9/23 partial. Without a complete v1 baseline, v2 can't be compared fairly.
1. **Instrumentation and hygiene (no behavior change).** Add `domain_key`, per-stage touched-ID logging, the `leak_check()`, a neutral probe string, and logging of vetoes and fallbacks.
2. **Router gate and neutral fallback (§3.C), memory filter and new curation (§3.D).** These are cheap, deterministic harness changes. They directly fix router collapse, the biased fallback, memory pollution and the dropped organization memories.
3. **Curriculum, variants and balanced sampling (§3.E).** Fixes the 1/25 coding starvation. Retrain `learner_pte` as `learner_pte_v2` in a **new** backing file, and keep the v1 file untouched.
4. **Manual (§3.A) and buddy (§3.B)** in practice only, with fading.
5. **Double-loop reflection notes** and the strategy note.
6. Optional: per-domain micro-slots, the open-book eval arm, the frontier mentor (only with the owner's approval).

### Ablations
Run each arm on the same 36 eval tasks with the same decoding, caps and turn limit. Because greedy decoding is deterministic, a single run per arm is repeatable on this box. Run-to-run differences seen earlier (for example `org_02` and `bet_01` flipping between the 240 and 1024 runs) came from changed prompts or caps, so keep prompts identical across arms except for the feature under test.

| Arm | Manual (practice) | Buddy (practice) | Router gate | Memory filter | Quotas + balanced sampling | Purpose |
|---|---|---|---|---|---|---|
| B0 | – | – | – | – | – | v1 closed loop (finish Round 2 first) |
| B1 | – | – | – | – | – | Earlier R4 @ 1024, no learner (13/36) |
| A1 | – | – | ✓ | ✓ | – | Harness-only fixes |
| A2 | – | – | ✓ | ✓ | ✓ | + balanced learner_v2 |
| A3 | ✓ | – | ✓ | ✓ | ✓ | + manual |
| A4 | – | ✓ | ✓ | ✓ | ✓ | + buddy |
| **A5 (full v2)** | ✓ | ✓ | ✓ | ✓ | ✓ | all four supports |
| A6 | ✓ (1 costed consult in eval) | – | ✓ | ✓ | ✓ | open-book, secondary |

### Metrics
- **Primary:** Round 2 passes out of 36, and **coding passes out of 16**, split into Python, JS, C and Bash (4 each).
- **Paired per-task table** against B0 and B1, listing gains and regressions by task ID.
- **Router:** share of `learner_pte` picks per domain key, veto count, parse-failure fallbacks, and probe lift per slot and domain.
- **Strategy:** share of `plan_then_solve` per domain, plan seconds, and accuracy per minute.
- **Memory:** cross-domain recall count (target 0 for competence cards), empty-recall count, and pass rate with vs without recall.
- **Manual and buddy (practice):** consults per domain, repairs passing by rung, and traces harvested per domain key (target ≥ 4–6 each).
- **Learning:** Stage 2 trace mix by domain key, trace NLL, general PPL drift for `learner_pte_v2` (v1: 4.5297 vs base 4.5348), and double-loop notes.
- **Resources:** peak RSS in Stage 2 (limit about 14.6 GiB), final PSS, flip latency, wall time per stage.
- **Integrity:** overlap and leak-check results, backing SHA-256 values, base-restore diff, slots 0–7 byte-identical.

**Success criteria for v2:**
- Coding in Round 2 beats both B0 and B1, by at least +2 of 16.
- Total score is at least B1's 13/36, with no domain losing more than 1 task.
- `learner_pte` is never used in a domain key where it is ineligible.
- Zero cross-domain competence-memory injections.
- Every domain key has at least 4 verified traces before training.

If A1 alone recovers most of the gap, the failures were mostly harness and routing problems rather than missing support. That is worth knowing before building the manual and buddy.
