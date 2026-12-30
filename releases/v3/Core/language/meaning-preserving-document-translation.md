---
id: "meaning-preserving-document-translation"
title: "Meaning-Preserving Document Translation (Source Analysis to Delivery)"
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: "meaning-preserving-document-translation.flow.json"
tags: ["playbook", "language"]
confidence: "medium"
reviewed_by: ""
---

# Meaning-Preserving Document Translation Playbook (Source Analysis to Delivery)

> **Researched December 29, 2026 (PT).** A granular guide for translating documents so the target reader gets the same intended meaning, tone and register as the source reader: source analysis, glossary and style guide, choosing human, machine or hybrid production (self-hosted and hosted), layout and formats, back-translation and intent checks, MQM quality evaluation, native-speaker review, certification and delivery.

---

## 1. End-to-End Flowchart (47 Nodes)

```mermaid
flowchart TD
  s1(["s1: Start a document translation: record source and target languages and locales, document ..."])
  s2["s2: P1 Inventory: collect the source files, note formats (DOCX, PDF, XLIFF, Markdown, HTML,..."]
  s3[["s3: P1 Analyze the source on three tracks before translating a single sentence"]]
  s4["s4: Audience and purpose: write a one-paragraph translation brief stating the intended effe..."]
  s5["s5: Domain: identify the subject field (legal, medical, technical, marketing, literary) and..."]
  s6["s6: Language: mark idioms, metaphors, humor, wordplay, tone markers, ambiguous sentences an..."]
  s7["s7: Culture: list cultural references, units, currencies, dates, names, honorifics and loca..."]
  s8["s8: Risk: flag legal, medical, financial or safety-critical content, personal data, and con..."]
  s9["s9: Check whether the recipient requires a certified translation, e.g. USCIS requires a com..."]
  s10{"s10: Are there source passages whose intended meaning is ambiguous, contradictory or unclear?"}
  s11["s11: Send a written query list to the author or requester, record the answers in the brief, ..."]
  s12["s12: Record in the brief that the source was reviewed and no open meaning questions remain"]
  s13["s13: P2 Termbase: build a glossary with source term, approved target term, definition, conte..."]
  s14["s14: P2 Style guide: fix register, tone, form of address, spelling variant, number and date ..."]
  s15{"s15: May the text leave your own machines, given confidentiality, personal data and contract..."}
  s16["s16: Local route: self-host LibreTranslate (AGPL-3.0, built on Argos Translate) or Argos Tra..."]
  s17["s17: Note license limits: NLLB-200 covers 200 languages but its weights are CC-BY-NC-4.0, so..."]
  s18["s18: Hosted route: use DeepL or another provider's API with glossary support, after checking..."]
  s19{"s19: Which production method fits the risk, volume and budget?"}
  s20["s20: Human route: assign a translator working into their native language, give them the brie..."]
  s21["s21: Hybrid route: produce a machine or LLM draft with the glossary and brief in the prompt,..."]
  s22["s22: Machine-only route: restrict to internal understanding (gisting), label the output as m..."]
  s23{"s23: Which CAT environment fits the files and team?"}
  s24["s24: Use OmegaT, a free desktop CAT tool with translation memory, glossary and segmentation,..."]
  s25["s25: Use self-hosted Weblate for ongoing or multi-translator projects, software strings and ..."]
  s26["s26: For short plain-text or Markdown files, translate in place and keep a bilingual review ..."]
  s27["s27: P3 Prepare files: extract translatable text while protecting tags, placeholders and lay..."]
  s28["s28: P3 Translate segment by segment for meaning, not word for word: carry over intent, tone..."]
  s29["s29: P3 Untranslatables: for terms with no target equivalent, choose one strategy per term (..."]
  s30["s30: P3 Layout: rebuild the target file in its original format, check text expansion in tabl..."]
  s31[["s31: P4 Check meaning and quality in parallel before human review"]]
  s32["s32: Back-translate key passages (title, claims, instructions, warnings, calls to action) in..."]
  s33["s33: Intent check: for each section, write in one sentence what the source asks the reader t..."]
  s34["s34: Automated QA: check glossary consistency, numbers, dates, units, missing or extra segme..."]
  s35["s35: P4 Quality evaluation: annotate errors with the MQM typology (accuracy, fluency, termin..."]
  s36{"s36: Does the document depend on tone, humor, cultural references or persuasion that only a ..."}
  s37["s37: Ask a native speaker of the target locale who knows the domain to read the translation ..."]
  s38["s38: Have a second linguist revise the translation against the source (bilingual revision), ..."]
  s39{"s39: Does the translation meet the MQM threshold with no critical accuracy errors and no unr..."}
  s40["s40: Fix the flagged segments, update the glossary with new decisions, and re-run QA and the..."]
  s41[/"s41: Go back to MQM evaluation after revision, up to 3 rounds"/]
  s42["s42: Approve the final translation and lock the glossary and translation memory for reuse in..."]
  s43{"s43: Is a certified translation required by the receiving authority?"}
  s44["s44: Attach the translator's signed certification statement and the complete translation; us..."]
  s45["s45: Prepare the delivery package without certification: final files in the original formats..."]
  s46["s46: P5 Deliver: send final files, bilingual review copy, glossary, style guide and a short ..."]
  s47(["s47: Translation delivered with intended meaning, tone and register preserved and quality ev..."])
  s1 --> s2
  s2 --> s3
  s4 --> s5
  s3 -->|"Audience & purpose"| s4
  s6 --> s7
  s3 -->|"Language & culture"| s6
  s8 --> s9
  s3 -->|"Risk & sensitivity"| s8
  s5 --> s10
  s7 --> s10
  s9 --> s10
  s10 -->|"Yes: clarify first"| s11
  s10 -->|"No: source is clear"| s12
  s11 --> s13
  s12 --> s13
  s13 --> s14
  s14 --> s15
  s16 --> s17
  s15 -->|"No: local tools only"| s16
  s15 -->|"Yes: hosted allowed"| s18
  s17 --> s19
  s18 --> s19
  s19 -->|"Human translation"| s20
  s19 -->|"Machine or LLM draft + human edit"| s21
  s19 -->|"Machine only (internal use)"| s22
  s20 --> s23
  s21 --> s23
  s22 --> s23
  s23 -->|"OmegaT (desktop)"| s24
  s23 -->|"Weblate (self-hosted web)"| s25
  s23 -->|"Plain files"| s26
  s24 --> s27
  s25 --> s27
  s26 --> s27
  s27 --> s28
  s28 --> s29
  s29 --> s30
  s30 --> s31
  s32 --> s33
  s31 -->|"Back-translation & intent"| s32
  s31 -->|"Automated QA"| s34
  s33 --> s35
  s34 --> s35
  s35 --> s36
  s36 -->|"Yes: native review"| s37
  s36 -->|"No: reviser only"| s38
  s37 --> s39
  s38 --> s39
  s40 --> s41
  s39 -->|"No: revise"| s40
  s39 -->|"Yes: approve"| s42
  s42 --> s43
  s43 -->|"Yes: certify"| s44
  s43 -->|"No: deliver"| s45
  s44 --> s46
  s45 --> s46
  s46 --> s47
  s41 -.->|loop| s35
```

---

## 2. Choosing the Translation Engine

| Tool | Type | License | Best for | Watch out for |
|---|---|---|---|---|
| [LibreTranslate](https://github.com/LibreTranslate/LibreTranslate) | Self-hosted MT server/API (Argos Translate) | AGPL-3.0 | Private drafts, offline use, app integration | Draft quality varies by language pair; post-edit |
| [Argos Translate](https://github.com/argosopentech/argos-translate) | Local MT library | MIT | Scripted batch drafts | Same as above |
| [MADLAD-400](https://huggingface.co/google/madlad400-3b-mt) | Open MT model, 400+ languages | Apache-2.0 | Low-resource languages, commercial use allowed | Needs local GPU/CPU setup |
| [NLLB-200](https://huggingface.co/facebook/nllb-200-distilled-1.3B) | Open MT model, 200 languages | CC-BY-NC-4.0 | Research and non-commercial work | Non-commercial license |
| Local LLMs via [Ollama](https://ollama.com/) | Self-hosted LLM | Varies by model | Context-aware drafts with brief and glossary in the prompt | Can paraphrase or omit; always check completeness |
| [DeepL API](https://developers.deepl.com/docs) | Hosted MT | Commercial | High-quality drafts with glossaries | Text leaves your machines; check retention terms |
| Human translator | Professional | n/a | Legal, medical, literary, marketing, published text | Cost and turnaround |

**Method choice:** human translation or hybrid (machine/LLM draft plus human post-edit) for anything published or high-stakes; machine-only output only for internal understanding, labeled as machine-translated.

---

## 3. Meaning Preservation Techniques

1. **Translation brief (skopos):** audience, intended effect, register, domain. Every later decision refers back to it.
2. **Glossary / termbase:** approved terms, definitions, context, forbidden variants.
3. **Style guide:** register, form of address, spelling variant, formats for numbers, dates and units.
4. **Clarify ambiguity first:** query the author before translating unclear passages.
5. **Untranslatables:** keep and explain, use an established loan, substitute a cultural equivalent, or paraphrase; record the choice.
6. **Back-translation:** translate key passages back and compare meaning, not wording.
7. **Intent check:** state what each section asks the reader to understand or do, and confirm the translation does the same.
8. **MQM evaluation:** classify errors by type and severity ([MQM typology](https://themqm.org/)).
9. **Native-speaker cultural review:** for tone, humor, persuasion and cultural references.

---

## 4. Formats, CAT Tools and Certification

| Need | Tool or format | Link |
|---|---|---|
| Desktop CAT with translation memory | OmegaT | [OmegaT manual](https://omegat.sourceforge.io/manual-latest/en/) |
| Self-hosted web CAT, strings, review workflow | Weblate | [Weblate docs](https://docs.weblate.org/en/latest/) |
| Older self-hosted web translation platform | Pootle (little recent activity) | [Pootle repo](https://github.com/translate/pootle) |
| Interchange format | XLIFF 2.1 | [OASIS XLIFF 2.1](https://docs.oasis-open.org/xliff/xliff-core/v2.1/os/xliff-core-v2.1-os.html) |
| Extracting and converting formats | Okapi Framework, Translate Toolkit | [Okapi](https://okapiframework.org/), [Translate Toolkit](https://docs.translatehouse.org/projects/translate-toolkit/en/latest/) |
| Subtitles | Keep line length and timing readable; edit with Subtitle Edit | [Subtitle Edit](https://subtitleedit.github.io/subtitleedit/) |
| Right-to-left layout | Unicode bidi rules | [UAX #9](https://www.unicode.org/reports/tr9/) |
| Professional process | ISO 17100 (translation, revision by a second linguist) | [ISO 17100](https://www.iso.org/standard/59149.html) |
| US immigration filings | Complete translation plus translator certification | [USCIS Policy Manual](https://www.uscis.gov/policy-manual/volume-6-part-b-chapter-4) |
| Certified translators | ATA certification | [ATA certification](https://www.atanet.org/certification/) |

### Notable recommendations

- Write the translation brief before choosing tools; meaning is judged against the intended effect on the target audience.
- Keep confidential or personal documents on local tools (LibreTranslate, Argos, MADLAD-400, local LLMs); check licenses, since NLLB-200 is non-commercial.
- Use machine or LLM output as a draft for published or high-stakes text, followed by human post-editing and revision.
- Combine back-translation of key passages with an intent check and MQM scoring, then loop revisions up to 3 rounds.
- Check certification requirements early; they change who may sign and what must be attached.

---

## 5. Complete 47-Node Step-by-Step Playbook Reference

| ID | Type | Where | Step |
|---|---|---|---|
| s1 | trigger | main line | Start a document translation: record source and target languages and locales, document type, deadline, who will read it, and what the reader must be able to do or decide after reading |
| s2 | step | main line | P1 Inventory: collect the source files, note formats (DOCX, PDF, XLIFF, Markdown, HTML, subtitles), word count, embedded images or tables, and whether the source is editable text or a scan needing OCR |
| s3 | parallel | main line | P1 Analyze the source on three tracks before translating a single sentence |
| s4 | step | s3 → Audience & purpose | Audience and purpose: write a one-paragraph translation brief stating the intended effect (inform, persuade, instruct, legally bind), the audience's knowledge level, and the register (formal, neutral, casual) |
| s5 | step | s3 → Audience & purpose | Domain: identify the subject field (legal, medical, technical, marketing, literary) and collect reference texts already written in the target language for the same audience |
| s6 | step | s3 → Language & culture | Language: mark idioms, metaphors, humor, wordplay, tone markers, ambiguous sentences and terms with several possible meanings; note the intended meaning of each in the brief |
| s7 | step | s3 → Language & culture | Culture: list cultural references, units, currencies, dates, names, honorifics and locale conventions that may need adaptation for the target audience ([https://www.w3.org/International/](https://www.w3.org/International/)) |
| s8 | step | s3 → Risk & sensitivity | Risk: flag legal, medical, financial or safety-critical content, personal data, and confidentiality limits that restrict which tools may see the text |
| s9 | step | s3 → Risk & sensitivity | Check whether the recipient requires a certified translation, e.g. USCIS requires a complete translation with the translator's certification of accuracy and competence ([https://www.uscis.gov/policy-manual/volume-6-part-b-chapter-4](https://www.uscis.gov/policy-manual/volume-6-part-b-chapter-4)) |
| s10 | decision | main line | Are there source passages whose intended meaning is ambiguous, contradictory or unclear? |
| s11 | step | s10 → Yes: clarify first | Send a written query list to the author or requester, record the answers in the brief, and update the marked passages; limit to 2 query rounds, then translate the most likely meaning and flag it |
| s12 | step | s10 → No: source is clear | Record in the brief that the source was reviewed and no open meaning questions remain |
| s13 | step | main line | P2 Termbase: build a glossary with source term, approved target term, definition, context example, forbidden variants and domain; store it as TBX, CSV or a Weblate glossary ([https://docs.weblate.org/en/latest/](https://docs.weblate.org/en/latest/)) |
| s14 | step | main line | P2 Style guide: fix register, tone, form of address, spelling variant, number and date formats, quotation marks, heading style, and rules for names, trademarks and untranslatable terms |
| s15 | decision | main line | May the text leave your own machines, given confidentiality, personal data and contract terms? |
| s16 | step | s15 → No: local tools only | Local route: self-host LibreTranslate (AGPL-3.0, built on Argos Translate) or Argos Translate (MIT) for drafts, or run MADLAD-400 (Apache-2.0) or a local LLM through Ollama for context-aware drafts ([https://github.com/LibreTranslate/LibreTranslate](https://github.com/LibreTranslate/LibreTranslate)) |
| s17 | step | s15 → No: local tools only | Note license limits: NLLB-200 covers 200 languages but its weights are CC-BY-NC-4.0, so use it for research or non-commercial work only ([https://huggingface.co/facebook/nllb-200-distilled-1.3B](https://huggingface.co/facebook/nllb-200-distilled-1.3B)) |
| s18 | step | s15 → Yes: hosted allowed | Hosted route: use DeepL or another provider's API with glossary support, after checking its data-retention terms for the document's sensitivity ([https://developers.deepl.com/docs](https://developers.deepl.com/docs)) |
| s19 | decision | main line | Which production method fits the risk, volume and budget? |
| s20 | step | s19 → Human translation | Human route: assign a translator working into their native language, give them the brief, glossary and style guide, and plan a separate reviser ([https://www.iso.org/standard/59149.html](https://www.iso.org/standard/59149.html)) |
| s21 | step | s19 → Machine or LLM draft + human edit | Hybrid route: produce a machine or LLM draft with the glossary and brief in the prompt, then have a human post-edit for meaning, tone and terminology; never treat raw output as final for published text |
| s22 | step | s19 → Machine only (internal use) | Machine-only route: restrict to internal understanding (gisting), label the output as machine-translated, and do not use it for legal, medical or published material |
| s23 | decision | main line | Which CAT environment fits the files and team? |
| s24 | step | s23 → OmegaT (desktop) | Use OmegaT, a free desktop CAT tool with translation memory, glossary and segmentation, for documents such as DOCX, ODT, HTML and XLIFF ([https://omegat.sourceforge.io/manual-latest/en/](https://omegat.sourceforge.io/manual-latest/en/)) |
| s25 | step | s23 → Weblate (self-hosted web) | Use self-hosted Weblate for ongoing or multi-translator projects, software strings and Markdown or text formats, with glossaries, checks and review workflow ([https://weblate.org/en/](https://weblate.org/en/)) |
| s26 | step | s23 → Plain files | For short plain-text or Markdown files, translate in place and keep a bilingual review sheet; Pootle is an older self-hosted option with little recent activity ([https://github.com/translate/pootle](https://github.com/translate/pootle)) |
| s27 | step | main line | P3 Prepare files: extract translatable text while protecting tags, placeholders and layout; convert to XLIFF 2.1 for interchange between tools, using the Okapi Framework or Translate Toolkit where needed ([https://docs.oasis-open.org/xliff/xliff-core/v2.1/os/xliff-core-v2.1-os.html](https://docs.oasis-open.org/xliff/xliff-core/v2.1/os/xliff-core-v2.1-os.html)) |
| s28 | step | main line | P3 Translate segment by segment for meaning, not word for word: carry over intent, tone and register from the brief, apply glossary terms, and leave translator notes on any doubtful segment |
| s29 | step | main line | P3 Untranslatables: for terms with no target equivalent, choose one strategy per term (keep and explain, established loan, cultural substitute, descriptive paraphrase) and record it in the glossary |
| s30 | step | main line | P3 Layout: rebuild the target file in its original format, check text expansion in tables and slides, mirror right-to-left layout where needed, and keep subtitle line length and timing readable ([https://www.unicode.org/reports/tr9/](https://www.unicode.org/reports/tr9/)) |
| s31 | parallel | main line | P4 Check meaning and quality in parallel before human review |
| s32 | step | s31 → Back-translation & intent | Back-translate key passages (title, claims, instructions, warnings, calls to action) into the source language with a different tool or person, and compare meaning, not wording |
| s33 | step | s31 → Back-translation & intent | Intent check: for each section, write in one sentence what the source asks the reader to understand or do, and confirm the translation produces the same effect for the target audience |
| s34 | step | s31 → Automated QA | Automated QA: check glossary consistency, numbers, dates, units, missing or extra segments, leftover source text, tags and placeholders ([https://docs.translatehouse.org/projects/translate-toolkit/en/latest/](https://docs.translatehouse.org/projects/translate-toolkit/en/latest/)) |
| s35 | step | main line | P4 Quality evaluation: annotate errors with the MQM typology (accuracy, fluency, terminology, style, locale, design), rate severity, and score the sample against your pass threshold ([https://themqm.org/](https://themqm.org/)) |
| s36 | decision | main line | Does the document depend on tone, humor, cultural references or persuasion that only a native reader can judge? |
| s37 | step | s36 → Yes: native review | Ask a native speaker of the target locale who knows the domain to read the translation as a reader would, and report anything that sounds unnatural, confusing or culturally off |
| s38 | step | s36 → No: reviser only | Have a second linguist revise the translation against the source (bilingual revision), as ISO 17100 describes for professional translation services |
| s39 | decision | main line | Does the translation meet the MQM threshold with no critical accuracy errors and no unresolved reviewer comments? |
| s40 | step | s39 → No: revise | Fix the flagged segments, update the glossary with new decisions, and re-run QA and the intent check; limit to 3 revision rounds, then escalate to the requester |
| s41 | goto | s39 → No: revise | Go back to MQM evaluation after revision, up to 3 rounds (loops to s35) |
| s42 | step | s39 → Yes: approve | Approve the final translation and lock the glossary and translation memory for reuse in later updates |
| s43 | decision | main line | Is a certified translation required by the receiving authority? |
| s44 | step | s43 → Yes: certify | Attach the translator's signed certification statement and the complete translation; use a certified translator where the authority or client asks for one ([https://www.atanet.org/certification/](https://www.atanet.org/certification/)) |
| s45 | step | s43 → No: deliver | Prepare the delivery package without certification: final files in the original formats plus a PDF proof |
| s46 | step | main line | P5 Deliver: send final files, bilingual review copy, glossary, style guide and a short note of adaptation decisions; archive source, target and TM together |
| s47 | end | main line | Translation delivered with intended meaning, tone and register preserved and quality evidence recorded |

---

## 6. Links Index (15 links used in the flow)

- https://www.w3.org/International/
- https://www.uscis.gov/policy-manual/volume-6-part-b-chapter-4
- https://docs.weblate.org/en/latest/
- https://github.com/LibreTranslate/LibreTranslate
- https://huggingface.co/facebook/nllb-200-distilled-1.3B
- https://developers.deepl.com/docs
- https://www.iso.org/standard/59149.html
- https://omegat.sourceforge.io/manual-latest/en/
- https://weblate.org/en/
- https://github.com/translate/pootle
- https://docs.oasis-open.org/xliff/xliff-core/v2.1/os/xliff-core-v2.1-os.html
- https://www.unicode.org/reports/tr9/
- https://docs.translatehouse.org/projects/translate-toolkit/en/latest/
- https://themqm.org/
- https://www.atanet.org/certification/
