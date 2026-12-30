# New Flow Playbooks (December 29, 2026)

Four new granular, researched playbook flows in the Flow Builder format, each with a companion Markdown guide and README.

## Contents

| Playbook | Folder | Flow name in Flow Builder | Nodes |
|---|---|---|---:|
| **Modern Web & App Design Playbook** | [`modern-web-app-design/`](modern-web-app-design/) | Modern Web & App Design (PWA and Web App, Research to Launch) | 55 |
| **Meaning-Preserving Document Translation Playbook** | [`meaning-preserving-document-translation/`](meaning-preserving-document-translation/) | Meaning-Preserving Document Translation (Source Analysis to Delivery) | 47 |
| **Code Translation with Function Map Playbook** | [`code-translation-with-function-map/`](code-translation-with-function-map/) | Code Translation with Function Map (Parse, Explain, Translate, Verify) | 55 |
| **Studio-Grade Song Creation with ComfyUI Playbook** | [`studio-grade-song-creation-comfyui/`](studio-grade-song-creation-comfyui/) | Studio-Grade Song Creation with ComfyUI (Concept to Release) | 64 |

- `new-flows-dec29-all.flow.json` — bundle of all four flows (format `flow-set/1`). Import it once to load all four.
- Generator scripts: `flowgen.py` (outline to flow/2, Mermaid and step tables), `build.py`, `assemble.py`, and one outline per flow (`flow1_web.py` ... `flow4_song.py`).

## How to Use

1. Read the `.md` guide in each folder (Mermaid chart, tables, step reference, links).
2. Import a single `<slug>.flow.json`, or import `new-flows-dec29-all.flow.json` to load all four.
3. All files validate with `validate_flows.py` with 0 errors and 0 warnings.
