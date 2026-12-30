#!/usr/bin/env python3
"""Fill guide templates with Mermaid charts, step tables and link indexes, then write bundle and READMEs."""
import json, re, shutil, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from flowgen import Flow, mermaid, step_table, links_in

HERE = Path(__file__).resolve().parent
FLOWS = [
    ("modern-web-app-design", "guide1.md", "Modern Web & App Design (PWA and Web App)"),
    ("meaning-preserving-document-translation", "guide2.md", "Meaning-Preserving Document Translation"),
    ("code-translation-with-function-map", "guide3.md", "Code Translation with Function Map"),
    ("studio-grade-song-creation-comfyui", "guide4.md", "Studio-Grade Song Creation with ComfyUI"),
]

class F: pass

def load(slug):
    d = json.loads((HERE / slug / f"{slug}.flow.json").read_text(encoding="utf-8"))
    f = F(); f.name = d["name"]; f.nodes = d["nodes"]; f.edges = d["edges"]; f.start = d["start"]
    return d, f

summary = []
flows_json = []
for slug, guide, title in FLOWS:
    d, f = load(slug)
    flows_json.append(d)
    links = links_in(f)
    text = (HERE / "_research" / guide).read_text(encoding="utf-8")
    text = text.replace("{{NODES}}", str(len(d["nodes"])))
    text = text.replace("{{MERMAID}}", mermaid(f))
    text = text.replace("{{TABLE}}", step_table(f))
    text = text.replace("{{LINKS_COUNT}}", str(len(links)))
    text = text.replace("{{LINKS}}", "\n".join(f"- {u}" for u in links))
    (HERE / slug / f"{slug}.md").write_text(text, encoding="utf-8")
    types = {}
    for n in d["nodes"]:
        types[n["type"]] = types.get(n["type"], 0) + 1
    summary.append((slug, title, d["name"], len(d["nodes"]), len(d["edges"]), len(links), types))

bundle = {"format": "flow-set/1", "flows": flows_json}
(HERE / "new-flows-dec29-all.flow.json").write_text(json.dumps(bundle, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
for s in summary:
    print(s)
