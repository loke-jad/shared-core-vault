---
id: "comfyui-filmmaking"
title: "ComfyUI End-to-End Filmmaking (>5-Min Movie)"
type: "note"
status: "staged"
created: "2026-12-28"
updated: "2026-12-28"
source: "comfyui-filmmaking.flow.json"
tags: ["playbook", "creative"]
confidence: "medium"
reviewed_by: ""
---

# ComfyUI End-to-End Filmmaking Playbook (Concept to >5-Minute Master)

> **2025–2026 Open-Weight Production Stack** — A granular, start-to-finish guide for making a finished >5-minute movie with [ComfyUI](https://github.com/comfyanonymous/ComfyUI): from screenplay and locked animatic to persistent characters, multi-shot chaining, lip-synced dialogue, foley, original soundtrack, upscaling, and NLE mastering.

---

## 1. End-to-End Pipeline Flowchart (8 Phases, 44 Nodes)

```mermaid
flowchart TD
  S1([Start: >5-Min ComfyUI Movie Project]) --> S2[P1: Logline, Script & 50-90 Shot Budget]
  S2 --> S3[P1: Shot List SC01_SH004_v01 + Frame Counts]
  S3 --> S4[P2: Character Turnaround Sheets - Flux.1 Kontext]
  S4 --> S5{Lead in 5+ scenes?}
  S5 -->|Yes| S6[Train Character LoRA - ai-toolkit / kohya-ss]
  S5 -->|No| S7[Zero-Shot Lock - Wan VACE / Kontext / Phantom]
  S6 --> S8[P2: World Stills, Blender Depth & Show LUT]
  S7 --> S8
  S8 --> S9{Holds across 5 seeds?}
  S9 -->|Fail - max 3 rounds| S4
  S9 -->|Pass| S10B[Freeze Character & World Bible]
  S10B --> S11[P3: Voice-First Dialogue Stems - Chatterbox/Kokoro/F5-TTS]
  S11 --> S12[P3: Generate Keyframes for Every Shot]
  S12 --> S13[P3: Cut Locked >5-Min Animatic in DaVinci Resolve]
  S13 --> S14{Pacing & runtime locked?}
  S14 -->|Re-cut - max 3 rounds| S12
  S14 -->|Locked| S15A[Export Frame-Accurate EDL/CSV Shot Sheet]
  S15A --> S16[P4: Install ComfyUI Core + Video/Audio/Upscale Packs]
  S16 --> S17{Compute Tier?}
  S17 -->|Local 12-24GB| S18[GGUF/FP8 + SageAttention + TeaCache + Block-Swap]
  S17 -->|Cloud 48-80GB| S19[Full BF16/FP8 Wan 2.2 14B + LTX-2.5 DFR + Partner API]
  S18 --> S20[P4: Template API JSON Workflows & Headless Queue]
  S19 --> S20
  S20 --> S21[[P5: Parallel Shot Generation by Lane]]
  S21 --> S22[3-8s Shots: Wan 2.2 14B I2V / LTX-2.5 Multishot]
  S21 --> S23[>8s Takes: Wan 2.2 FLF2V / FramePack Extension]
  S21 --> S24[Multi-Subject/VFX: Wan 2.1 VACE / Phantom / Hunyuan]
  S22 --> S25{Visual QC Pass?}
  S23 --> S25
  S24 --> S25
  S25 -->|Drift/Glitch - max 3 rounds| S21
  S25 -->|Pass| S26[Lock _HERO Takes + Archive Seeds]
  S26 --> S28[[P6: Parallel Audio & Performance Pipeline]]
  S28 --> S29[Lip-Sync: Wan InfiniteTalk / S2V / LatentSync]
  S28 --> S30[Foley V2A: MMAudio / HunyuanVideo-Foley]
  S28 --> S31[Score & Leitmotifs: ACE-Step in ComfyUI]
  S29 --> S32{Audio & Sync QC?}
  S30 --> S32
  S31 --> S32
  S32 -->|Fix - max 3 rounds| S28
  S32 -->|Pass| S33[Export 48kHz/24-bit WAV Stems]
  S33 --> S35[P7: Upscale 1080p/4K - SeedVR2 / FlashVSR]
  S35 --> S36[P7: Conform 24fps RIFE + Lossless VHS Export]
  S36 --> S37[P7: Deflicker, Color Grade & Unified 35mm Grain]
  S37 --> S38[P8: Fairlight Mix, Sidechain Ducking, -14/-24 LUFS]
  S38 --> S39{Full Watch-Through QC?}
  S39 -->|Patch - max 2 rounds| S38
  S39 -->|Pass| S40[Master ProRes + H.264/H.265 + Archive Workflows]
  S40 --> S42([Finished >5-Minute Movie Ready for Release])
```

---

## 2. What Workflow Works Best For What (2025–2026 Ecosystem Matrix)

| Job / Shot Archetype | Best Tool / Model | ComfyUI Integration | Why It Wins | Primary Link |
|---|---|---|---|---|
| **Hero 3–8s Dramatic / Action Shots (I2V / T2V)** | **Wan 2.2 14B MoE** (high-noise + low-noise experts; Apache 2.0) | Native ComfyUI + [ComfyUI-WanVideoWrapper](https://github.com/kijai/ComfyUI-WanVideoWrapper) | Best open-weight cinematic lighting, camera language, and complex motion | [Wan 2.2 Docs](https://docs.comfy.org/tutorials/video/wan/wan2_2) |
| **Low-VRAM Fast I2V / Previs (12–16 GB)** | **Wan 2.2 5B TI2V** or **LTX-2.5 Distilled** | Native ComfyUI + [ComfyUI-LTXVideo](https://github.com/Lightricks/ComfyUI-LTXVideo) | High-compression VAE; fast iteration on consumer GPUs | [Wan 2.2 Docs](https://docs.comfy.org/tutorials/video/wan/wan2_2) |
| **Multi-Cut Scene Continuity + Synced Audio** | **LTX-2.5** (Lightricks; Gemma 4 12B encoder, DFR, up to 4K HDR) | Native ComfyUI Templates | Generates connected multishot cuts holding character, lighting, and synced audio | [LTX-2.5 Docs](https://docs.comfy.org/tutorials/video/ltx/ltx-2-5) |
| **Continuous Bridge Between Two Keyframes** | **Wan 2.2 FLF2V** or **LTX-2.5 FLF2V** | Native ComfyUI | Locks exact start and end frames for seamless shot chaining | [Wan 2.2 Docs](https://docs.comfy.org/tutorials/video/wan/wan2_2) |
| **Long Continuous Takes (15–60s) on Low VRAM** | **FramePack** (lllyasviel autoregressive context compression) | [ComfyUI-FramePackWrapper](https://github.com/kijai/ComfyUI-FramePackWrapper) | Extends video autoregressively with tiny VRAM footprint | [FramePack Repo](https://github.com/lllyasviel/FramePack) |
| **Reference-to-Video, Inpainting & Wardrobe Swap** | **Wan 2.1 VACE** & **Phantom** (multi-subject) | Native VACE + [WanVideoWrapper](https://github.com/kijai/ComfyUI-WanVideoWrapper) | Injects subject/prop/mask references directly into video generation | [Wan VACE Docs](https://docs.comfy.org/tutorials/video/wan/vace) |
| **Alternative High-Realism I2V / Motion** | **HunyuanVideo / HunyuanVideo-I2V** | Native ComfyUI | Strong photorealistic texture and human motion fallback | [HunyuanVideo Docs](https://docs.comfy.org/tutorials/video/hunyuan/hunyuan-video) |
| **Hero Keyframes & Turnaround Sheets** | **Flux.1 Kontext Dev** | Native ComfyUI | Multi-round character-consistent still editing without losing face/wardrobe | [Flux Kontext Docs](https://docs.comfy.org/tutorials/flux/flux-1-kontext-dev) |
| **Character LoRA Training** | **ai-toolkit** (Ostris) / **kohya-ss** | External trainer → ComfyUI LoRA Loader | Locks lead actor identity across 50+ shots and wildly different lighting | [ai-toolkit](https://github.com/ostris/ai-toolkit) / [sd-scripts](https://github.com/kohya-ss/sd-scripts) |
| **Full-Body Talking & Multi-Character Lip-Sync** | **Wan 2.1 InfiniteTalk** (`WanInfiniteTalkToVideo`) & **Wan 2.2-S2V** | Native ComfyUI | Syncs mouth + head + body posture to WAV stems (single & dual character) | [InfiniteTalk Docs](https://docs.comfy.org/tutorials/video/wan/wan-infinitetalk) / [Wan 2.2-S2V](https://docs.comfy.org/tutorials/video/wan/wan2-2-s2v) |
| **Close-Up Dubbing / Existing Video Lip-Sync** | **LatentSync** (ByteDance) | ComfyUI custom node / CLI | Crisp phoneme accuracy on tight close-ups without re-rendering whole scene | [LatentSync Repo](https://github.com/bytedance/LatentSync) |
| **Voice & Dialogue Generation (TTS / Cloning)** | **Chatterbox**, **Kokoro-82M**, **F5-TTS** | Local CLI / ComfyUI TTS nodes | Expressive voice cloning (Chatterbox/F5-TTS) and ultra-fast clean narration (Kokoro) | [Chatterbox](https://github.com/resemble-ai/chatterbox) / [Kokoro](https://github.com/hexgrad/kokoro) / [F5-TTS](https://github.com/SWivid/F5-TTS) |
| **Video-to-Audio Foley & Ambience** | **MMAudio** / **HunyuanVideo-Foley** | [ComfyUI-MMAudio](https://github.com/kijai/ComfyUI-MMAudio) | Watches video frames + prompt to synthesize timed footsteps, doors, rain, cloth | [MMAudio](https://github.com/hkchengrex/MMAudio) / [Hunyuan-Foley](https://github.com/Tencent-Hunyuan/HunyuanVideo-Foley) |
| **Original Soundtrack & Leitmotifs** | **ACE-Step** | Native ComfyUI Audio Nodes | Open-weight full-song & instrumental score generation directly in ComfyUI | [ACE-Step Docs](https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1) / [Repo](https://github.com/ace-step/ACE-Step) |
| **Conservative Quality Video Upscaling** | **SeedVR2** | ComfyUI Upscale Workflows | Best character-safe realism and temporal stability for 1080p/4K finishing | [Video Upscale Docs](https://docs.comfy.org/tutorials/utility/video-upscale) |
| **Fast Local Video Upscaling** | **FlashVSR** (GGUF available) | ComfyUI Upscale Workflows | Fastest local video upscaler for batch 50–90 shot pipelines | [Video Upscale Docs](https://docs.comfy.org/tutorials/utility/video-upscale) |
| **Frame Cadence & Export** | **RIFE** + **VideoHelperSuite (VHS)** | [Frame-Interpolation](https://github.com/Fannovel16/ComfyUI-Frame-Interpolation) + [VHS](https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite) | Clean 16→24 fps cadence normalization and lossless ProRes/FFV1 output | [VHS Repo](https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite) |
| **Hard Physics / Crowd Hero Shots (Hybrid)** | **ComfyUI Partner API Nodes** | Native ComfyUI API Nodes | Burst a handful of impossible-physics shots to cloud models inside the same graph | [Partner Nodes Docs](https://docs.comfy.org/tutorials/partner-nodes/overview) |

---

## 3. Character, Wardrobe & World Persistence Playbook

The #1 reason AI short films fall apart past 60 seconds is **identity drift**: a character's face, jacket, or room layout mutates every cut. Solve it with a **Keyframe-First + Bible Lock** workflow:

1. **Keyframe-First Always Beats Text-to-Video:** Generate and approve every shot's hero first frame (and end frame for bridges) as a still image using [Flux.1 Kontext Dev](https://docs.comfy.org/tutorials/flux/flux-1-kontext-dev) before running I2V. Still-image iteration takes seconds; video re-rolls take minutes.
2. **Decision Rule — LoRA vs Zero-Shot Reference:**
   - **Train a Character LoRA** when a lead appears in **5+ scenes**, multiple lighting setups (daylight, neon, tungsten), or emotional close-ups.
   - **Use Zero-Shot Reference** ([Wan 2.1 VACE](https://docs.comfy.org/tutorials/video/wan/vace), Flux.1 Kontext, or Phantom in [WanVideoWrapper](https://github.com/kijai/ComfyUI-WanVideoWrapper)) for side characters, single-scene extras, or props.
3. **Character LoRA Dataset Recipe ([ostris/ai-toolkit](https://github.com/ostris/ai-toolkit) or [kohya-ss/sd-scripts](https://github.com/kohya-ss/sd-scripts)):**
   - **15–30 images** total: 40% close-up/head-and-shoulders (front, 3/4, profile, 3–4 expressions), 40% medium shots, 20% full-body shots.
   - Vary lighting and backgrounds while keeping **facial structure and hair constant**; if wardrobe is fixed across the film, keep the exact outfit in 80%+ of images.
   - **Captioning rule:** Use a unique trigger token (e.g., `ohwx_maya`) and describe *everything that changes* (lighting, angle, background, expression) while omitting permanent facial traits so the LoRA absorbs identity into the trigger token.
   - **Rank & steps:** Rank 16–32, learning rate `1e-4` (AdamW8bit), test checkpoints every 250 steps across 5 random seeds to catch overfitting early.
4. **World & Camera Continuity:**
   - Lock recurring sets with a 4-angle Location Reference sheet (wide, reverse, left, right).
   - For complex blocking or exact camera moves, block simple graybox geometry in [Blender](https://www.blender.org/) and export depth/canny passes to drive ControlNet/VACE.
   - Apply one consistent **Show LUT** and color palette prompt across all keyframes.
5. **Shot-to-Shot Repair:**
   - If a 6-second I2V shot drifts slightly on the face in frames 90–144, run targeted face restoration via [ComfyUI-Impact-Pack](https://github.com/ltdrdata/ComfyUI-Impact-Pack) (FaceDetailer) or bridge back to a clean reference frame with Wan 2.2 FLF2V.

---

## 4. Making Something Longer Than 5 Minutes (300–600s) Without Chaos

**Core Filmmaking Truth:** Real cinema is *edited*, not single-take generated. A 6-minute (360-second) movie is **60–80 distinct shots** averaging **4.5–6 seconds** each.

### Shot-Budget Math (Example: 6-Minute Film)
- **Target runtime:** 360 seconds (8,640 frames at 24 fps)
- **Average shot length:** 5.0 seconds → **72 hero shots**
- **Realistic retry ratio:** 2.5× takes per hero shot → **~180 video renders**
- **Compute estimate:**
  - Local RTX 4090 (24 GB, FP8/GGUF + SageAttention + TeaCache, ~2.5 min/shot): **~7.5 hours** total render time (easy overnight batch via ComfyUI API).
  - 80 GB Cloud GPU (A100/H100 burst, ~0.8 min/shot): **~2.4 hours** total render time.

### The 4 Rules of >5-Minute Production
1. **Lock a Frame-Accurate Animatic First:** Cut every still keyframe + voice-first dialogue WAV + temp music in [DaVinci Resolve](https://www.blackmagicdesign.com/products/davinciresolve). Never render video for a shot that might get cut in the edit.
2. **Continuous Takes >8 Seconds:** When a scene truly needs a 12–30s unbroken take, use:
   - **Wan 2.2 FLF2V Chaining:** Generate Keyframe A → Keyframe B (5s), then extract exact last frame B → Keyframe C (5s). Avoid chaining >3 segments without a fresh reference anchor to prevent color/contrast accumulation.
   - **FramePack** ([lllyasviel/FramePack](https://github.com/lllyasviel/FramePack)): Autoregressive extension that compresses older frames so VRAM stays flat even for 30–60s takes.
   - **Editorial Seam Hiding:** Cut to a 2-second reaction close-up, insert shot (hands, clock, doorway), or L-cut over dialogue whenever motion starts to soften.
3. **Strict Shot Naming & Folder Hygiene:**
```text
project_root/
  00_bible/        # character LoRAs, turnarounds, LUTs, prompt tokens
  01_animatic/     # Resolve project, locked EDL/CSV shot sheet
  02_audio_stems/  # SC01_SH004_DLG.wav, _FOLEY.wav, _SCORE.wav
  03_keyframes/    # SC01_SH004_K0.png, SC01_SH004_K1.png
  04_renders/      # SC01_SH004_v01.mp4 ... SC01_SH004_HERO.mp4
  05_upscaled/     # SC01_SH004_4K_ProRes.mov
  06_workflows/    # API JSON templates + per-shot seed logs
```
4. **Headless Batch Queueing:** Export ComfyUI workflows in **API Format** and drive batch renders through the [ComfyUI Server Comms API](https://docs.comfy.org/development/comfyui-server/comms_overview) from your CSV shot sheet, logging prompt + seed + model hash for every take.

---

## 5. Audio Pipeline: Voice-First Dialogue, Lip-Sync, Foley & Soundtrack

Audio sells 50%+ of perceived realism. **Never bolt audio on as an afterthought.**

1. **Voice-First Dialogue Stems (Phase 3):**
   - Generate clean mono **48 kHz / 24-bit WAV** dialogue lines *before* rendering talking shots so speech cadence determines exact shot duration.
   - **Expressive acting / voice cloning:** [Chatterbox](https://github.com/resemble-ai/chatterbox) or [F5-TTS](https://github.com/SWivid/F5-TTS) (lock one 10–15s reference clip per actor so their voice stays identical across all scenes).
   - **Fast clean narration / temp scratch:** [Kokoro-82M](https://github.com/hexgrad/kokoro).
2. **Lip-Sync & Performance (Phase 6):**
   - **Medium / Full-Body / Dual-Character Dialogue:** [Wan 2.1 InfiniteTalk](https://docs.comfy.org/tutorials/video/wan/wan-infinitetalk) (native `WanInfiniteTalkToVideo` node) or [Wan 2.2-S2V](https://docs.comfy.org/tutorials/video/wan/wan2-2-s2v) — drives mouth, head, and body gesture together from a reference image + WAV stem.
   - **Tight Close-Up Re-Sync / Dubbing Existing Video:** [LatentSync](https://github.com/bytedance/LatentSync) — replaces only the mouth region on an already-approved video take.
   - **Synced Audio-Video Multishot:** [LTX-2.5](https://docs.comfy.org/tutorials/video/ltx/ltx-2-5) generates synchronized dialogue/ambient audio directly alongside video when you want fast native A/V cohesion.
3. **Foley & Ambience (Video-to-Audio):**
   - Feed each silent hero clip into [MMAudio](https://github.com/hkchengrex/MMAudio) (via [ComfyUI-MMAudio](https://github.com/kijai/ComfyUI-MMAudio)) or [HunyuanVideo-Foley](https://github.com/Tencent-Hunyuan/HunyuanVideo-Foley) with short physical prompts (e.g., `wet gravel footsteps, distant rain, leather jacket rustle`).
   - Always render foley **separate from music** so you can mix and duck cleanly in the NLE.
4. **Original Soundtrack & Musical Leitmotifs:**
   - Generate scene-coherent instrumental score stems directly inside ComfyUI using [ACE-Step](https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1) ([ace-step/ACE-Step](https://github.com/ace-step/ACE-Step)).
   - **Leitmotif trick:** Keep the same key signature, BPM, and 3–4 core instrument tags (e.g., `D minor, 84 BPM, solo cello, warm analog synth pad, subtle felt piano`) across scenes, varying only intensity (`sparse tension` vs `swelling climax`).
5. **Mixing & Loudness Mastering:**
   - Conform all 48 kHz WAV stems into [DaVinci Resolve](https://www.blackmagicdesign.com/products/davinciresolve) Fairlight (or [FFmpeg filters](https://ffmpeg.org/ffmpeg-filters.html) `loudnorm` / `sidechaincompress`).
   - Sidechain-duck music by 4–6 dB under dialogue, high-pass dialogue at 80 Hz, and master to **-14 LUFS** (YouTube/web) or **-24 LUFS** (cinema/broadcast), true peak ≤ -1.0 dBTP.

---

## 6. Post-Production, Upscaling & Hardware/VRAM Reality

### Post-Production Finishing Stack
- **Upscaling ([Official ComfyUI Video Upscale Guide](https://docs.comfy.org/tutorials/utility/video-upscale)):**
  - **SeedVR2** for conservative, character-safe 1080p/4K realism (preserves face identity without hallucinating new features).
  - **FlashVSR** (GGUF supported) when speed across 70+ shots matters most.
- **Frame Rate Cadence:** Keep narrative cinema at **24 fps** (natural motion blur). Use RIFE ([ComfyUI-Frame-Interpolation](https://github.com/Fannovel16/ComfyUI-Frame-Interpolation)) only to convert 16 fps native Wan outputs cleanly to 24 fps—avoid 60 fps soap-opera interpolation.
- **Unifying AI Shots:** Export lossless/ProRes via [ComfyUI-VideoHelperSuite](https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite), then apply temporal deflicker, shot-to-shot color matching, and a single **35mm film grain overlay** across the whole timeline in DaVinci Resolve.

### Hardware & VRAM Optimization Tiers (Home Fleet + Cloud Burst)

| Tier | VRAM | Recommended Models & Quantization | Must-Have Speedups | Best Role in Movie |
|---|---|---|---|---|
| **Entry Local** | 12–16 GB | Wan 2.2 5B TI2V (FP8/GGUF Q4–Q6), LTX-2.5 Distilled, FramePack, Flux.1 Kontext (GGUF) | [ComfyUI-GGUF](https://github.com/city96/ComfyUI-GGUF), VAE tiling, block-swapping | Keyframes, previs, FramePack extensions, audio (MMAudio, ACE-Step, Chatterbox) |
| **Prosumer Local** | 24 GB (3090/4090) | Wan 2.2 14B I2V/FLF2V (GGUF Q6–Q8 or FP8), Wan VACE, InfiniteTalk, SeedVR2 / FlashVSR | [SageAttention](https://github.com/thu-ml/SageAttention), TeaCache, [KJNodes](https://github.com/kijai/ComfyUI-KJNodes) block-swap, `torch.compile` | Full end-to-end 5–10 min movie via overnight headless API batches |
| **Cloud Burst (Hetzner / GCP)** | 48–80 GB (A100/H100/L40S) | Full BF16/FP8 Wan 2.2 14B MoE, LTX-2.5 DFR 4K, multi-shot parallel workers + [Partner API Nodes](https://docs.comfy.org/tutorials/partner-nodes/overview) | Multi-GPU batch queue, zero block-swapping overhead | Heavy LoRA training, fast 720p/1080p batch renders, SeedVR2 4K upscale sprint |

---

## 7. Complete 44-Node Step-by-Step Playbook Reference

| ID | Type | Step Description |
|---|---|---|
| `s1` | trigger | Start a new >5-minute ComfyUI movie project with a target runtime (300-600s), visual style, and GPU/cloud budget (https://github.com/comfyanonymous/ComfyUI) |
| `s2` | step | Write logline, 1-page treatment, and formatted screenplay; budget 50-90 distinct shots of 3-8s each rather than single long takes |
| `s3` | step | Break script into a shot list spreadsheet with strict IDs (SC01_SH004_v01), camera moves, duration in frames (at 24fps), cast, and audio cues |
| `s4` | step | Generate character turnaround sheets (front, 3/4, profile, expressions, wardrobe) via Flux.1 Kontext Dev in ComfyUI (https://docs.comfy.org/tutorials/flux/flux-1-kontext-dev) |
| `s5` | decision | Does a lead character appear across 5+ scenes or varied lighting where zero-shot references might drift? |
| `s6` | step | Curate 15-30 multi-angle/lighting views, caption cleanly, and train a character LoRA (rank 16-32) with ai-toolkit or kohya-ss (https://github.com/ostris/ai-toolkit) |
| `s7` | step | Lock zero-shot identity via Wan 2.1 VACE reference-to-video, Flux.1 Kontext edits, or Phantom multi-subject nodes (https://docs.comfy.org/tutorials/video/wan/vace) |
| `s8` | step | Lock recurring locations with reference stills, optional 3D/depth blocking in Blender, and a shared show LUT/color palette (https://www.blender.org/) |
| `s9` | decision | Do character face, wardrobe, and location hold steady across 5 random seeds and lighting setups? |
| `s10` | goto | Prune bad turnaround views, adjust LoRA steps/captions or VACE reference weight, and re-test (max 3 rounds) |
| `s10b` | step | Freeze Character & World Bible (LoRA safetensors, turnaround PNGs, color LUT, prompt tokens) in a versioned assets folder |
| `s11` | step | Generate clean mono voice-first dialogue stems (48kHz WAV) with Chatterbox, Kokoro, or F5-TTS so speech drives exact shot lengths (https://github.com/resemble-ai/chatterbox) |
| `s12` | step | Generate hero first-frame (and last-frame for bridges) keyframes for every shot using locked LoRAs and Flux.1 Kontext (https://docs.comfy.org/tutorials/flux/flux-1-kontext-dev) |
| `s13` | step | Cut all keyframes, dialogue stems, and temp music in DaVinci Resolve into a >5-minute animatic locked to the exact frame (https://www.blackmagicdesign.com/products/davinciresolve) |
| `s14` | decision | Do story pacing, scene transitions, and >5-minute runtime land cleanly in the animatic before GPU rendering? |
| `s15a` | step | Export frame-accurate EDL/CSV shot sheet listing exact duration, keyframe paths, audio stems, and model lane per shot |
| `s15b` | goto | Trim dead air, replace weak keyframes, or reorder beats in the animatic before rendering video (max 3 rounds) |
| `s16` | step | Update ComfyUI and install Manager, VideoHelperSuite, KJNodes, WanVideoWrapper, LTXVideo, GGUF, Frame-Interpolation, and Impact Pack (https://github.com/Comfy-Org/ComfyUI-Manager) |
| `s17` | decision | Which compute tier is running this batch: local 12-24GB GPU or 48-80GB cloud burst (Hetzner/GCP)? |
| `s18` | step | Enable GGUF Q4-Q8 or FP8 weights, SageAttention, TeaCache, VAE tiling, and block-swapping for Wan 2.2 5B/14B or LTX-2.5 distilled (https://github.com/city96/ComfyUI-GGUF) |
| `s19` | step | Provision 48-80GB GPU for full BF16/FP8 Wan 2.2 14B MoE, LTX-2.5 DFR, and optional ComfyUI Partner API nodes on hero physics shots (https://docs.comfy.org/tutorials/partner-nodes/overview) |
| `s20` | step | Export API-format JSON workflow templates and queue shots headlessly via ComfyUI server API with seed and metadata logging (https://docs.comfy.org/development/comfyui-server/comms_overview) |
| `s21` | parallel | Render each shot on the workflow lane matched to its camera and continuity needs |
| `s22` | step | Generate 3-8s narrative shots via Wan 2.2 14B I2V MoE or LTX-2.5 native multishot + synced audio for multi-cut continuity (https://docs.comfy.org/tutorials/video/ltx/ltx-2-5) |
| `s23` | step | Extend continuous takes past 8s via Wan 2.2 FLF2V keyframe bridging, FramePack autoregressive chaining, or sliding context windows (https://github.com/lllyasviel/FramePack) |
| `s24` | step | Run multi-character, wardrobe swap, or prop-inpaint shots with Wan 2.1 VACE, WanVideoWrapper Phantom, or HunyuanVideo-I2V (https://github.com/kijai/ComfyUI-WanVideoWrapper) |
| `s25` | decision | Do rendered takes pass visual QC with no severe face morphing, limb physics breaks, or color drift? |
| `s26` | step | Tag approved hero takes (`_HERO.mp4`) and archive winning seeds, prompts, and workflow JSONs per shot |
| `s27` | goto | Repair faces via Impact Pack FaceDetailer, add an intermediate FLF2V bridge frame, or mask seams with a reaction cutaway (max 3 rounds) |
| `s28` | parallel | Build all three synchronized audio-visual tracks from the locked shots and dialogue stems |
| `s29` | step | Run Wan 2.1 InfiniteTalk (native WanInfiniteTalkToVideo) or Wan 2.2-S2V for full-body talking shots and LatentSync for close-up dubs (https://docs.comfy.org/tutorials/video/wan/wan-infinitetalk) |
| `s30` | step | Generate video-synced footsteps, cloth, and ambient SFX stems per shot via MMAudio or HunyuanVideo-Foley (https://github.com/hkchengrex/MMAudio) |
| `s31` | step | Compose recurring scene leitmotifs and score stems in ComfyUI with ACE-Step using consistent key, BPM, and instrumentation prompts (https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1) |
| `s32` | decision | Are lip-sync phonemes tight, dialogue intelligible, and foley/music stems free of mud or artifacts? |
| `s33` | step | Export separate 48kHz/24-bit WAV stems (Dialogue, SFX/Foley, Ambience, Music) aligned to animatic timecode |
| `s34` | goto | Adjust TTS pacing (Kokoro/F5-TTS), swap InfiniteTalk vs LatentSync on problem close-ups, or re-prompt MMAudio/ACE-Step (max 3 rounds) |
| `s35` | step | Upscale approved hero shots to 1080p/4K with SeedVR2 (conservative character-safe detail) or FlashVSR (fast GGUF mode) (https://docs.comfy.org/tutorials/utility/video-upscale) |
| `s36` | step | Conform mixed frame rates (16fps/24fps) cleanly to 24fps via RIFE where needed and export lossless ProRes/FFV1 masters with VideoHelperSuite (https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite) |
| `s37` | step | Apply temporal deflicker, shot-to-shot color grade, and a unified 35mm film grain overlay in DaVinci Resolve to bind all AI shots visually |
| `s38` | step | Assemble final picture and mix stems in DaVinci Resolve Fairlight: sidechain-duck music under dialogue and master to -14 LUFS web / -24 LUFS cinema (https://www.blackmagicdesign.com/products/davinciresolve) |
| `s39` | decision | Does a full end-to-end watch-through pass QC (continuity, A/V sync, loudness, titles/subtitles, zero dropped frames)? |
| `s40` | step | Deliver ProRes 422 HQ archive master plus H.264/H.265 web encode via Resolve or FFmpeg, and archive workflows, LoRAs, and seeds (https://ffmpeg.org/ffmpeg-filters.html) |
| `s41` | goto | Slip out-of-sync audio by frames, fix loudness peaks, or swap a glitchy shot in the NLE timeline (max 2 rounds) |
| `s42` | end | Finished >5-minute ComfyUI movie mastered, QC-verified, archived with reproducible workflows, and ready for release |

---

## 8. Verified Primary Links Index

- **ComfyUI Core & Ecosystem:** [ComfyUI](https://github.com/comfyanonymous/ComfyUI) · [ComfyUI-Manager](https://github.com/Comfy-Org/ComfyUI-Manager) · [Server Comms API](https://docs.comfy.org/development/comfyui-server/comms_overview) · [Partner Nodes](https://docs.comfy.org/tutorials/partner-nodes/overview)
- **Video Models:** [Wan 2.2 Docs](https://docs.comfy.org/tutorials/video/wan/wan2_2) · [Wan 2.1 VACE](https://docs.comfy.org/tutorials/video/wan/vace) · [Wan 2.2-S2V](https://docs.comfy.org/tutorials/video/wan/wan2-2-s2v) · [Wan 2.1 InfiniteTalk](https://docs.comfy.org/tutorials/video/wan/wan-infinitetalk) · [LTX-2.5 Docs](https://docs.comfy.org/tutorials/video/ltx/ltx-2-5) · [LTX-2 Docs](https://docs.comfy.org/tutorials/video/ltx/ltx-2) · [HunyuanVideo Docs](https://docs.comfy.org/tutorials/video/hunyuan/hunyuan-video) · [FramePack](https://github.com/lllyasviel/FramePack)
- **Essential Video Custom Nodes:** [ComfyUI-WanVideoWrapper](https://github.com/kijai/ComfyUI-WanVideoWrapper) · [ComfyUI-LTXVideo](https://github.com/Lightricks/ComfyUI-LTXVideo) · [ComfyUI-FramePackWrapper](https://github.com/kijai/ComfyUI-FramePackWrapper) · [ComfyUI-VideoHelperSuite](https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite) · [ComfyUI-KJNodes](https://github.com/kijai/ComfyUI-KJNodes) · [ComfyUI-GGUF](https://github.com/city96/ComfyUI-GGUF) · [SageAttention](https://github.com/thu-ml/SageAttention)
- **Character & Keyframe Persistence:** [Flux.1 Kontext Dev](https://docs.comfy.org/tutorials/flux/flux-1-kontext-dev) · [ostris/ai-toolkit](https://github.com/ostris/ai-toolkit) · [kohya-ss/sd-scripts](https://github.com/kohya-ss/sd-scripts) · [ComfyUI-Impact-Pack](https://github.com/ltdrdata/ComfyUI-Impact-Pack) · [Blender](https://www.blender.org/)
- **Audio, Lip-Sync & Soundtrack:** [Chatterbox](https://github.com/resemble-ai/chatterbox) · [Kokoro](https://github.com/hexgrad/kokoro) · [F5-TTS](https://github.com/SWivid/F5-TTS) · [LatentSync](https://github.com/bytedance/LatentSync) · [MMAudio](https://github.com/hkchengrex/MMAudio) · [ComfyUI-MMAudio](https://github.com/kijai/ComfyUI-MMAudio) · [HunyuanVideo-Foley](https://github.com/Tencent-Hunyuan/HunyuanVideo-Foley) · [ACE-Step Docs](https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1) · [ACE-Step Repo](https://github.com/ace-step/ACE-Step)
- **Upscaling & NLE Mastering:** [ComfyUI Video Upscale Guide](https://docs.comfy.org/tutorials/utility/video-upscale) · [ComfyUI-Frame-Interpolation (RIFE)](https://github.com/Fannovel16/ComfyUI-Frame-Interpolation) · [DaVinci Resolve](https://www.blackmagicdesign.com/products/davinciresolve) · [FFmpeg Filters](https://ffmpeg.org/ffmpeg-filters.html)

---

## Related playbooks

- [[Core/operational/marketing-campaign|Running a Successful Marketing Campaign]]

[[Home|Back to all playbooks]]

Flow Builder source: `_Attachments/flows/comfyui-filmmaking.flow.json`
