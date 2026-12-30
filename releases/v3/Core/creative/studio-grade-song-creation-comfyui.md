---
id: "studio-grade-song-creation-comfyui"
title: "Studio-Grade Song Creation with ComfyUI (Concept to Release)"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "studio-grade-song-creation-comfyui.flow.json"
tags: ["playbook", "creative"]
confidence: "medium"
reviewed_by: ""
---

# Studio-Grade Song Creation with ComfyUI Playbook (Concept to Release)

> **Researched December 29, 2026 (PT).** A granular guide for making a studio-quality song with ComfyUI and open tools: concept, lyrics and structure, music generation with open models, vocals and voice conversion, stem separation, DAW arrangement, mixing, mastering to streaming loudness, and metadata, licensing, disclosure and distribution. The earlier ComfyUI filmmaking playbook covered soundtracks only as part of a film; this is the standalone song flow.

---

## 1. End-to-End Flowchart (64 Nodes)

```mermaid
flowchart TD
  s1(["s1: Start a song project: write a one-line concept with genre, mood, tempo range, vocal or ..."])
  s2["s2: P1 Setup: update ComfyUI to a version with native audio nodes (YuE2 needs v0.36.0 or la..."]
  s3["s3: P1 References: pick 2-3 reference tracks, and note their structure, tempo, key, instrum..."]
  s4["s4: P2 Structure: write a section map with bar counts (e.g. intro 4, verse 8, pre-chorus 4,..."]
  s5{"s5: Does the song have lyrics?"}
  s6["s6: Write lyrics to fit the section map: count syllables per line, keep stresses on strong ..."]
  s7["s7: Read the lyrics aloud with a metronome at the target tempo; rewrite lines that rush, dr..."]
  s8["s8: Instrumental: write a motif and arrangement plan instead of lyrics, listing lead instru..."]
  s9["s9: P2 Style prompt: describe genre, vocal type and language, BPM, key and instruments in t..."]
  s10{"s10: Which generator fits the song and your license needs?"}
  s11["s11: ACE-Step 1.5 (native ComfyUI, MIT license): tags plus lyrics, with BPM, key, time signa..."]
  s12["s12: YuE2 (native ComfyUI): full songs with vocals and an editable ABC notation plan for mel..."]
  s13["s13: Stable Audio for instrumentals, loops and textures: Stable Audio Open 1.0 (Community Li..."]
  s14["s14: Alternatives: DiffRhythm (Apache-2.0, community ComfyUI node) for fast full-length song..."]
  s15["s15: P3 Generate a batch of 8-16 candidates with different seeds, fixed style prompt and lyr..."]
  s16["s16: P3 Audition: score each candidate 1-5 on melody, groove, vocal clarity, lyric intelligi..."]
  s17{"s17: Does at least one candidate score 4 or higher on melody, vocal clarity and structure?"}
  s18["s18: Change one thing at a time: style tags, lyric phrasing, BPM or key, or switch model; re..."]
  s19[/"s19: Go back to batch generation after revision, up to 5 rounds"/]
  s20["s20: Pick the best take, or the best sections from several takes, and note timestamps of wea..."]
  s21{"s21: Does the chosen take need section repairs, an extension or a style change?"}
  s22["s22: Use ACE-Step editing (repaint a time range, cover or restyle) or YuE2's editable ABC pl..."]
  s23["s23: Keep the take unchanged and export it as 48 kHz WAV for editing"]
  s24{"s24: Do the vocals need a different voice, tuning or replacement?"}
  s25["s25: Consent first: only clone or convert to a voice you own or have written permission to u..."]
  s26["s26: Convert the vocal timbre with RVC (MIT), trained on consented recordings, through a com..."]
  s27["s27: Keep the generated vocals and note any words that need re-singing or editing in the DAW"]
  s28["s28: P4 Stem separation: split the song into vocals, drums, bass and other with Demucs (htde..."]
  s29["s29: P4 Check stems for bleed and artifacts by soloing each one; re-separate with another mo..."]
  s30{"s30: Which DAW fits your platform and budget?"}
  s31["s31: Arrange in Ardour: import stems on separate tracks at 48 kHz, set tempo map and markers..."]
  s32["s32: Arrange in LMMS when you also want built-in synths, beat and bassline editors for addin..."]
  s33["s33: Arrange in Reaper, a low-cost commercial DAW with flexible routing, on Windows, macOS o..."]
  s34["s34: P5 Arrangement: align sections to the structure map, comp the best phrases across takes..."]
  s35["s35: P5 Editing: tune or re-time problem vocal notes, crossfade every cut, remove clicks, an..."]
  s36[["s36: P6 Mix the stems in parallel groups, then balance them together"]]
  s37["s37: Gain staging: set track peaks around -18 dBFS so plugins and the master bus keep headroom"]
  s38["s38: Drums and bass: high-pass rumble, carve space so kick and bass do not mask each other, ..."]
  s39["s39: Vocals: high-pass below about 80-100 Hz, cut harsh resonances with EQ, compress in 2 ge..."]
  s40["s40: Harmony and texture: pan supporting parts wide, EQ them around the vocal's presence ran..."]
  s41["s41: P6 Mix bus: balance all groups, use gentle bus compression for glue, check on headphone..."]
  s42{"s42: Does the mix translate on all three playback systems with clear vocals and no masking o..."}
  s43["s43: Revise the mix: fix the specific problem (level, EQ, dynamics, stereo), take notes per ..."]
  s44[/"s44: Go back to mix bus review after revision, up to 4 rounds"/]
  s45["s45: Approve the mix and export the pre-master WAV plus instrumental and a cappella versions"]
  s46["s46: P7 Master: apply corrective EQ, gentle compression or limiting, and measure integrated ..."]
  s47["s47: P7 Targets: aim for about -14 LUFS integrated with true peak at or below -1 dBTP for st..."]
  s48{"s48: Is the master within 1 LU of the target loudness, with true peak at or below -1 dBTP an..."}
  s49["s49: Adjust limiter ceiling, gain or dynamics, re-measure, and compare loudness-matched agai..."]
  s50[/"s50: Go back to loudness check after adjustment, up to 4 rounds"/]
  s51["s51: Approve the master; export 24-bit WAV for distribution and a 16-bit version with dither..."]
  s52[["s52: P8 Prepare release assets in parallel"]]
  s53["s53: Metadata: title, artist, credits, ISRC per recording, and tags written with MusicBrainz..."]
  s54["s54: Rights: record who wrote lyrics, melody and arrangement, and keep project files and see..."]
  s55["s55: Licenses: re-check each model's license for your use (ACE-Step 1.5 MIT; YuE2 weights no..."]
  s56["s56: Disclosure: answer distributor AI questions truthfully, e.g. DistroKid asks whether lyr..."]
  s57["s57: Artwork and lyrics: prepare cover art at the distributor's required size, a synced or p..."]
  s58["s58: P8 Final QC: listen to the master start to finish on two systems, check for clicks, dro..."]
  s59{"s59: Where will the song be released?"}
  s60["s60: Upload to a distributor for streaming platforms, set the release date, and verify the s..."]
  s61["s61: Publish directly on your own site, Bandcamp-style store or self-hosted media server, wi..."]
  s62["s62: Archive the master, stems, session and workflow JSONs for personal use"]
  s63["s63: Archive the project: DAW session, stems, masters, workflow JSONs with seeds, prompts, l..."]
  s64(["s64: Studio-grade song written, generated, edited, mixed, mastered, documented and ready for..."])
  s1 --> s2
  s2 --> s3
  s3 --> s4
  s4 --> s5
  s6 --> s7
  s5 -->|"Yes: write lyrics"| s6
  s5 -->|"No: instrumental"| s8
  s7 --> s9
  s8 --> s9
  s9 --> s10
  s10 -->|"ACE-Step 1.5"| s11
  s10 -->|"YuE2"| s12
  s10 -->|"Stable Audio (instrumental)"| s13
  s10 -->|"DiffRhythm or MusicGen"| s14
  s11 --> s15
  s12 --> s15
  s13 --> s15
  s14 --> s15
  s15 --> s16
  s16 --> s17
  s18 --> s19
  s17 -->|"No: revise and regenerate"| s18
  s17 -->|"Yes: pick the take"| s20
  s20 --> s21
  s21 -->|"Yes: edit in model"| s22
  s21 -->|"No: keep as is"| s23
  s22 --> s24
  s23 --> s24
  s25 --> s26
  s24 -->|"Yes: voice work"| s25
  s24 -->|"No: keep vocals"| s27
  s26 --> s28
  s27 --> s28
  s28 --> s29
  s29 --> s30
  s30 -->|"Ardour (open source)"| s31
  s30 -->|"LMMS (open source)"| s32
  s30 -->|"Reaper (paid license)"| s33
  s31 --> s34
  s32 --> s34
  s33 --> s34
  s34 --> s35
  s35 --> s36
  s37 --> s38
  s36 -->|"Rhythm section"| s37
  s36 -->|"Vocals"| s39
  s36 -->|"Harmony & texture"| s40
  s38 --> s41
  s39 --> s41
  s40 --> s41
  s41 --> s42
  s43 --> s44
  s42 -->|"No: revise mix"| s43
  s42 -->|"Yes: approve mix"| s45
  s45 --> s46
  s46 --> s47
  s47 --> s48
  s49 --> s50
  s48 -->|"No: adjust master"| s49
  s48 -->|"Yes: approve master"| s51
  s51 --> s52
  s53 --> s54
  s52 -->|"Metadata & rights"| s53
  s55 --> s56
  s52 -->|"Licenses & disclosure"| s55
  s52 -->|"Artwork & lyrics"| s57
  s54 --> s58
  s56 --> s58
  s57 --> s58
  s58 --> s59
  s59 -->|"Streaming distributor"| s60
  s59 -->|"Direct / self-hosted"| s61
  s59 -->|"Not releasing"| s62
  s60 --> s63
  s61 --> s63
  s62 --> s63
  s63 --> s64
  s19 -.->|loop| s15
  s44 -.->|loop| s41
  s50 -.->|loop| s48
```

---

## 2. Music Generation Models Usable in ComfyUI (December 2026)

| Model | ComfyUI support | Output | License (checked) | Best for |
|---|---|---|---|---|
| **ACE-Step 1.5** | Native ([tutorial](https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1-5)) | Full songs with or without lyrics, 10 s to 10 min; BPM, key, time signature; repaint, cover, stems | MIT ([repo](https://github.com/ACE-Music/ACE-Step-1.5)) | Default choice, including commercial releases |
| **ACE-Step 1.0** | Native ([tutorial](https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1)) | Text-to-music and audio editing | Apache-2.0 | Older workflows |
| **YuE2** | Native, ComfyUI v0.36.0+ ([tutorial](https://docs.comfy.org/tutorials/audio/yue2/yue2)) | Full songs with vocals; editable ABC melody/chord plan; melody-preserving covers | Code Apache-2.0; weights CC BY-NC 4.0 with extra terms ([repo](https://github.com/multimodal-art-projection/yue)) | Songs where you want to edit the composition plan |
| **Stable Audio 3** | Native ([tutorial](https://docs.comfy.org/tutorials/audio/stable-audio/stable-audio-3)) | Stereo music, instruments, SFX; Medium up to about 6:20 | Code MIT; check model license | Instrumentals and textures |
| **Stable Audio Open 1.0** | Native ([tutorial](https://docs.comfy.org/tutorials/audio/stable-audio/stable-audio-1)) | Clips up to about 47 s | Stability AI Community License | Loops, beds, sound design |
| **DiffRhythm** | Community node ([ComfyUI_DiffRhythm](https://github.com/billwuhao/ComfyUI_DiffRhythm)) | Full-length songs | Apache-2.0 ([repo](https://github.com/ASLP-lab/DiffRhythm)) | Fast alternatives |
| **MusicGen** | Community node ([ComfyUI-MusicGen-HF](https://github.com/ebrinz/ComfyUI-MusicGen-HF)) | Instrumental music | Code MIT; weights CC-BY-NC-4.0 | Non-commercial sketches |

Hosted services (for example Suno or Udio) can also draft songs, but they are closed and their terms govern commercial use; the flow favors local open models.

---

## 3. Vocals, Stems, DAW, Mix and Master

- **Vocals:** generated with the song by ACE-Step 1.5 or YuE2. For a different timbre, voice conversion with [RVC](https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI) (MIT), via community nodes such as [ComfyUI-RVC](https://github.com/Aero-Ex/ComfyUI-RVC). **Consent rule:** only use a voice you own or have written permission to use.
- **Stems:** [Demucs](https://github.com/adefossez/demucs) (htdemucs, MIT; the original facebookresearch repo is archived and points to this fork) or [Ultimate Vocal Remover](https://github.com/Anjok07/ultimatevocalremovergui); separation nodes also exist for ComfyUI ([audio-separation-nodes-comfyui](https://github.com/christian-byrne/audio-separation-nodes-comfyui)).
- **DAW:** [Ardour](https://ardour.org/) or [LMMS](https://lmms.io/) (open source), [Reaper](https://www.reaper.fm/) (low-cost commercial).
- **Mixing:** gain staging around -18 dBFS peaks, EQ for space, gentle compression, sends for reverb and delay, bus glue, checks on headphones, small speakers and mono.
- **Mastering:** measure with [ffmpeg loudnorm](https://ffmpeg.org/ffmpeg-filters.html#loudnorm) or [libebur128](https://github.com/jiixyj/libebur128) against [EBU R128](https://tech.ebu.ch/publications/r128). Target about -14 LUFS integrated and true peak at or below -1 dBTP. [Spotify](https://support.spotify.com/us/artists/article/loudness-normalization/) normalizes playback to -14 dB LUFS and leaves 1 dB headroom for lossy encoding. Apple Music uses [Sound Check](https://support.apple.com/en-us/109331); Apple does not publish a LUFS number on that page, so check each distributor's current delivery spec.

---

## 4. Rights, Licensing and Disclosure

- **Model licenses:** re-check before release; YuE2 weights and MusicGen weights are non-commercial.
- **Copyright:** the US Copyright Office says copyright protects human authorship in AI-assisted works, and that prompts alone do not give enough control ([Copyright Office AI page](https://www.copyright.gov/ai/)). Keep lyrics drafts, arrangement edits, session files and seeds as evidence of human contribution.
- **Disclosure:** distributors ask about AI use; [DistroKid](https://support.distrokid.com/hc/en-us/articles/50784709021971-How-to-Fill-Out-AI-Credits) asks whether lyrics, music, all audio or part of the audio was AI-generated.
- **Metadata:** ISRC per recording ([US ISRC agency](https://usisrc.org/)), tags with [MusicBrainz Picard](https://picard.musicbrainz.org/).
- **Provenance:** optional [Content Credentials](https://c2pa.org/).

### Quality gates and loops

1. Generation gate: at least one candidate scores 4/5 or higher on melody, vocal clarity and structure (up to 5 rounds).
2. Mix gate: the mix translates on headphones, small speakers and mono (up to 4 rounds).
3. Master gate: within 1 LU of target, true peak <= -1 dBTP, no audible limiting distortion (up to 4 rounds).
4. Final QC: full listen on two systems plus metadata check.

### Notable recommendations

- Use ACE-Step 1.5 as the default generator for releasable songs because it is native in ComfyUI and MIT-licensed; treat YuE2 as a strong creative option whose weights are non-commercial.
- Generate batches of 8-16 seeds and score them on a fixed rubric instead of judging one take.
- Separate stems before mixing so vocals, drums and bass can be EQ'd and compressed independently.
- Master to about -14 LUFS integrated and -1 dBTP, and compare loudness-matched against references.
- Get written consent for any cloned or converted voice, keep license copies, and disclose AI use to distributors.

---

## 5. Complete 64-Node Step-by-Step Playbook Reference

| ID | Type | Where | Step |
|---|---|---|---|
| s1 | trigger | main line | Start a song project: write a one-line concept with genre, mood, tempo range, vocal or instrumental, target length, intended use (personal, release, sync) and deadline ([https://docs.comfy.org/](https://docs.comfy.org/)) |
| s2 | step | main line | P1 Setup: update ComfyUI to a version with native audio nodes (YuE2 needs v0.36.0 or later), and download the audio workflow templates for ACE-Step 1.5, YuE2 and Stable Audio ([https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1-5](https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1-5)) |
| s3 | step | main line | P1 References: pick 2-3 reference tracks, and note their structure, tempo, key, instrumentation, vocal style and loudness; use them as a target, not as material to copy |
| s4 | step | main line | P2 Structure: write a section map with bar counts (e.g. intro 4, verse 8, pre-chorus 4, chorus 8, verse 8, chorus 8, bridge 8, final chorus 8, outro 4) and mark where energy rises and falls |
| s5 | decision | main line | Does the song have lyrics? |
| s6 | step | s5 → Yes: write lyrics | Write lyrics to fit the section map: count syllables per line, keep stresses on strong beats, make the chorus hook short and repeatable, and tag sections as [Verse], [Chorus], [Bridge], [Outro] |
| s7 | step | s5 → Yes: write lyrics | Read the lyrics aloud with a metronome at the target tempo; rewrite lines that rush, drag or force unnatural stress |
| s8 | step | s5 → No: instrumental | Instrumental: write a motif and arrangement plan instead of lyrics, listing lead instruments per section |
| s9 | step | main line | P2 Style prompt: describe genre, vocal type and language, BPM, key and instruments in tags (e.g. 'English, warm female vocal, indie pop, 104 BPM, electric guitar, bass, drums'); keep musical directions out of the lyrics field ([https://docs.comfy.org/tutorials/audio/yue2/yue2](https://docs.comfy.org/tutorials/audio/yue2/yue2)) |
| s10 | decision | main line | Which generator fits the song and your license needs? |
| s11 | step | s10 → ACE-Step 1.5 | ACE-Step 1.5 (native ComfyUI, MIT license): tags plus lyrics, with BPM, key, time signature and duration controls, 10 s to 10 min; use the all-in-one turbo checkpoint to start ([https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1-5](https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1-5)) |
| s12 | step | s10 → YuE2 | YuE2 (native ComfyUI): full songs with vocals and an editable ABC notation plan for melody and chords; weights are CC BY-NC 4.0 with extra terms, so get a commercial license before selling ([https://docs.comfy.org/tutorials/audio/yue2/yue2](https://docs.comfy.org/tutorials/audio/yue2/yue2)) |
| s13 | step | s10 → Stable Audio (instrumental) | Stable Audio for instrumentals, loops and textures: Stable Audio Open 1.0 (Community License) or Stable Audio 3 Medium for tracks up to about 6:20 ([https://docs.comfy.org/tutorials/audio/stable-audio/stable-audio-3](https://docs.comfy.org/tutorials/audio/stable-audio/stable-audio-3)) |
| s14 | step | s10 → DiffRhythm or MusicGen | Alternatives: DiffRhythm (Apache-2.0, community ComfyUI node) for fast full-length songs, or MusicGen (weights CC-BY-NC-4.0) for non-commercial sketches ([https://github.com/ASLP-lab/DiffRhythm](https://github.com/ASLP-lab/DiffRhythm)) |
| s15 | step | main line | P3 Generate a batch of 8-16 candidates with different seeds, fixed style prompt and lyrics; save each workflow JSON with its seed so any take can be reproduced |
| s16 | step | main line | P3 Audition: score each candidate 1-5 on melody, groove, vocal clarity, lyric intelligibility, structure and artifacts (metallic tone, smeared consonants, clipping); shortlist the best 2-3 |
| s17 | decision | main line | Does at least one candidate score 4 or higher on melody, vocal clarity and structure? |
| s18 | step | s17 → No: revise and regenerate | Change one thing at a time: style tags, lyric phrasing, BPM or key, or switch model; regenerate a new batch; limit to 5 generation rounds before rethinking the concept |
| s19 | goto | s17 → No: revise and regenerate | Go back to batch generation after revision, up to 5 rounds (loops to s15) |
| s20 | step | s17 → Yes: pick the take | Pick the best take, or the best sections from several takes, and note timestamps of weak spots to repair |
| s21 | decision | main line | Does the chosen take need section repairs, an extension or a style change? |
| s22 | step | s21 → Yes: edit in model | Use ACE-Step editing (repaint a time range, cover or restyle) or YuE2's editable ABC plan to fix weak sections while keeping the rest; regenerate only the problem area ([https://github.com/ACE-Music/ACE-Step-1.5](https://github.com/ACE-Music/ACE-Step-1.5)) |
| s23 | step | s21 → No: keep as is | Keep the take unchanged and export it as 48 kHz WAV for editing |
| s24 | decision | main line | Do the vocals need a different voice, tuning or replacement? |
| s25 | step | s24 → Yes: voice work | Consent first: only clone or convert to a voice you own or have written permission to use; never imitate a real singer without consent, and keep the consent record with the project |
| s26 | step | s24 → Yes: voice work | Convert the vocal timbre with RVC (MIT), trained on consented recordings, through a community ComfyUI node or the RVC WebUI; check consonants and breaths for artifacts ([https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI](https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI)) |
| s27 | step | s24 → No: keep vocals | Keep the generated vocals and note any words that need re-singing or editing in the DAW |
| s28 | step | main line | P4 Stem separation: split the song into vocals, drums, bass and other with Demucs (htdemucs, MIT; maintained fork) or the Ultimate Vocal Remover GUI, or use a ComfyUI separation node ([https://github.com/adefossez/demucs](https://github.com/adefossez/demucs)) |
| s29 | step | main line | P4 Check stems for bleed and artifacts by soloing each one; re-separate with another model or settings if vocals leak into the instrumental |
| s30 | decision | main line | Which DAW fits your platform and budget? |
| s31 | step | s30 → Ardour (open source) | Arrange in Ardour: import stems on separate tracks at 48 kHz, set tempo map and markers for each section ([https://ardour.org/](https://ardour.org/)) |
| s32 | step | s30 → LMMS (open source) | Arrange in LMMS when you also want built-in synths, beat and bassline editors for adding parts ([https://lmms.io/](https://lmms.io/)) |
| s33 | step | s30 → Reaper (paid license) | Arrange in Reaper, a low-cost commercial DAW with flexible routing, on Windows, macOS or Linux ([https://www.reaper.fm/](https://www.reaper.fm/)) |
| s34 | step | main line | P5 Arrangement: align sections to the structure map, comp the best phrases across takes, tighten timing, add transitions, fills, risers or live instruments, and cut dead air |
| s35 | step | main line | P5 Editing: tune or re-time problem vocal notes, crossfade every cut, remove clicks, and clean noise between phrases without dulling breaths |
| s36 | parallel | main line | P6 Mix the stems in parallel groups, then balance them together |
| s37 | step | s36 → Rhythm section | Gain staging: set track peaks around -18 dBFS so plugins and the master bus keep headroom |
| s38 | step | s36 → Rhythm section | Drums and bass: high-pass rumble, carve space so kick and bass do not mask each other, compress for punch, and check mono compatibility |
| s39 | step | s36 → Vocals | Vocals: high-pass below about 80-100 Hz, cut harsh resonances with EQ, compress in 2 gentle stages, de-ess sibilance, and add reverb and delay on sends |
| s40 | step | s36 → Harmony & texture | Harmony and texture: pan supporting parts wide, EQ them around the vocal's presence range (about 1-4 kHz), and automate levels so the chorus lifts |
| s41 | step | main line | P6 Mix bus: balance all groups, use gentle bus compression for glue, check on headphones, small speakers and in mono, and export a 24-bit WAV mix with headroom |
| s42 | decision | main line | Does the mix translate on all three playback systems with clear vocals and no masking or clipping? |
| s43 | step | s42 → No: revise mix | Revise the mix: fix the specific problem (level, EQ, dynamics, stereo), take notes per system, and rest; limit to 4 mix rounds |
| s44 | goto | s42 → No: revise mix | Go back to mix bus review after revision, up to 4 rounds (loops to s41) |
| s45 | step | s42 → Yes: approve mix | Approve the mix and export the pre-master WAV plus instrumental and a cappella versions |
| s46 | step | main line | P7 Master: apply corrective EQ, gentle compression or limiting, and measure integrated loudness and true peak with an EBU R128 meter such as ffmpeg loudnorm or libebur128 ([https://ffmpeg.org/ffmpeg-filters.html#loudnorm](https://ffmpeg.org/ffmpeg-filters.html#loudnorm)) |
| s47 | step | main line | P7 Targets: aim for about -14 LUFS integrated with true peak at or below -1 dBTP for streaming; Spotify normalizes playback to -14 dB LUFS and leaves 1 dB headroom for lossy encoding ([https://support.spotify.com/us/artists/article/loudness-normalization/](https://support.spotify.com/us/artists/article/loudness-normalization/)) |
| s48 | decision | main line | Is the master within 1 LU of the target loudness, with true peak at or below -1 dBTP and no audible limiting distortion? |
| s49 | step | s48 → No: adjust master | Adjust limiter ceiling, gain or dynamics, re-measure, and compare loudness-matched against a reference track; limit to 4 mastering rounds |
| s50 | goto | s48 → No: adjust master | Go back to loudness check after adjustment, up to 4 rounds (loops to s48) |
| s51 | step | s48 → Yes: approve master | Approve the master; export 24-bit WAV for distribution and a 16-bit version with dither if required |
| s52 | parallel | main line | P8 Prepare release assets in parallel |
| s53 | step | s52 → Metadata & rights | Metadata: title, artist, credits, ISRC per recording, and tags written with MusicBrainz Picard ([https://picard.musicbrainz.org/](https://picard.musicbrainz.org/)) |
| s54 | step | s52 → Metadata & rights | Rights: record who wrote lyrics, melody and arrangement, and keep project files and seeds as evidence of your human contribution ([https://www.copyright.gov/ai/](https://www.copyright.gov/ai/)) |
| s55 | step | s52 → Licenses & disclosure | Licenses: re-check each model's license for your use (ACE-Step 1.5 MIT; YuE2 weights non-commercial; Stable Audio Community License; MusicGen weights non-commercial) and keep copies |
| s56 | step | s52 → Licenses & disclosure | Disclosure: answer distributor AI questions truthfully, e.g. DistroKid asks whether lyrics, music, all audio or part of the audio was AI-generated ([https://support.distrokid.com/hc/en-us/articles/50784709021971-How-to-Fill-Out-AI-Credits](https://support.distrokid.com/hc/en-us/articles/50784709021971-How-to-Fill-Out-AI-Credits)) |
| s57 | step | s52 → Artwork & lyrics | Artwork and lyrics: prepare cover art at the distributor's required size, a synced or plain lyric sheet, and optional Content Credentials ([https://c2pa.org/](https://c2pa.org/)) |
| s58 | step | main line | P8 Final QC: listen to the master start to finish on two systems, check for clicks, dropouts, clipping and wrong metadata, and confirm file format and sample rate |
| s59 | decision | main line | Where will the song be released? |
| s60 | step | s59 → Streaming distributor | Upload to a distributor for streaming platforms, set the release date, and verify the store pages after delivery |
| s61 | step | s59 → Direct / self-hosted | Publish directly on your own site, Bandcamp-style store or self-hosted media server, with license terms stated on the page |
| s62 | step | s59 → Not releasing | Archive the master, stems, session and workflow JSONs for personal use |
| s63 | step | main line | Archive the project: DAW session, stems, masters, workflow JSONs with seeds, prompts, lyrics, license copies and consent records |
| s64 | end | main line | Studio-grade song written, generated, edited, mixed, mastered, documented and ready for its release path |

---

## 6. Links Index (17 links used in the flow)

- https://docs.comfy.org/
- https://docs.comfy.org/tutorials/audio/ace-step/ace-step-v1-5
- https://docs.comfy.org/tutorials/audio/yue2/yue2
- https://docs.comfy.org/tutorials/audio/stable-audio/stable-audio-3
- https://github.com/ASLP-lab/DiffRhythm
- https://github.com/ACE-Music/ACE-Step-1.5
- https://github.com/RVC-Project/Retrieval-based-Voice-Conversion-WebUI
- https://github.com/adefossez/demucs
- https://ardour.org/
- https://lmms.io/
- https://www.reaper.fm/
- https://ffmpeg.org/ffmpeg-filters.html#loudnorm
- https://support.spotify.com/us/artists/article/loudness-normalization/
- https://picard.musicbrainz.org/
- https://www.copyright.gov/ai/
- https://support.distrokid.com/hc/en-us/articles/50784709021971-How-to-Fill-Out-AI-Credits
- https://c2pa.org/
