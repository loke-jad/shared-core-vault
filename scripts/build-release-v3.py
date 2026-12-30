#!/usr/bin/env python3
"""Build releases/v3 from v2 plus the December 29 flows and the abstraction engine."""
from __future__ import annotations

import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC_V2 = ROOT / "releases" / "v2"
DEST = ROOT / "releases" / "v3"
FLOWS = ROOT / "flows"

NOTES = [
    {
        "id": "modern-web-app-design",
        "title": "Modern Web & App Design (PWA and Web App, Research to Launch)",
        "group": "design",
        "flow": FLOWS / "design" / "modern-web-app-design.flow.json",
        "page": FLOWS / "design" / "modern-web-app-design.md",
        "tags": ["playbook", "design"],
    },
    {
        "id": "meaning-preserving-document-translation",
        "title": "Meaning-Preserving Document Translation (Source Analysis to Delivery)",
        "group": "language",
        "flow": FLOWS / "language" / "meaning-preserving-document-translation.flow.json",
        "page": FLOWS / "language" / "meaning-preserving-document-translation.md",
        "tags": ["playbook", "language"],
    },
    {
        "id": "code-translation-with-function-map",
        "title": "Code Translation with Function Map (Parse, Explain, Translate, Verify)",
        "group": "code",
        "flow": FLOWS / "code" / "code-translation-with-function-map.flow.json",
        "page": FLOWS / "code" / "code-translation-with-function-map.md",
        "tags": ["playbook", "code"],
    },
    {
        "id": "studio-grade-song-creation-comfyui",
        "title": "Studio-Grade Song Creation with ComfyUI (Concept to Release)",
        "group": "creative",
        "flow": FLOWS / "creative" / "studio-grade-song-creation-comfyui.flow.json",
        "page": FLOWS / "creative" / "studio-grade-song-creation-comfyui.md",
        "tags": ["playbook", "creative"],
    },
    {
        "id": "abstraction-engine",
        "title": "Abstraction engine",
        "group": "privacy",
        "flow": FLOWS / "privacy" / "abstraction-engine.flow.json",
        "page": None,
        "tags": ["playbook", "privacy"],
    },
]


def scrub_core_text(text: str) -> str:
    return (
        text.replace("the owner's", "the owner's")
        .replace("the owner", "the owner")
        .replace("the organization", "the organization")
        .replace("the organization", "the organization")
        .replace("\u0000", "\\0")
    )


def frontmatter(note: dict, source_name: str) -> str:
    return (
        "---\n"
        f'id: {json.dumps(note["id"])}\n'
        f'title: {json.dumps(note["title"])}\n'
        'type: "note"\n'
        'status: "staged"\n'
        'created: "2026-12-29"\n'
        'updated: "2026-12-29"\n'
        f"source: {json.dumps(source_name)}\n"
        f'tags: {json.dumps(note["tags"])}\n'
        'confidence: "medium"\n'
        'reviewed_by: ""\n'
        "---\n\n"
    )


def page_from_flow(title: str, doc: dict, flow_file: str) -> str:
    lines = [
        f"# {title}",
        "",
        "Readable page generated from the Flow Builder file. Open the Flow tab to step through it, or load the JSON in Flow Builder.",
        "",
        f"Source: `{flow_file}`",
        "",
    ]
    flows = doc["flows"] if doc.get("format") == "flow-set/1" and isinstance(doc.get("flows"), list) else [doc]
    for flow in flows:
        lines.append(f"## {flow.get('name') or title}")
        lines.append("")
        for node in flow.get("nodes") or []:
            branch = ""
            if node.get("parent"):
                branch = f" ({node['parent']}{'' if node.get('branch') is None else ' / ' + str(node['branch'])})"
            lines.append(f"- **{node.get('type')}**{branch}: {str(node.get('text', '')).replace(chr(0), '\\0')}")
        lines.append("")
    return "\n".join(lines)


def walk(directory: Path) -> list[Path]:
    out: list[Path] = []
    for entry in sorted(directory.rglob("*")):
        if entry.is_file() and entry.name != "manifest.json":
            out.append(entry)
    return out


def main() -> None:
    if DEST.exists():
        shutil.rmtree(DEST)
    shutil.copytree(SRC_V2, DEST)
    manifest = json.loads((DEST / "manifest.json").read_text(encoding="utf-8"))
    manifest["version"] = "v3"

    (DEST / "_Attachments" / "flows").mkdir(parents=True, exist_ok=True)
    (DEST / "_Attachments" / "bundles").mkdir(parents=True, exist_ok=True)

    for note in NOTES:
        raw = note["flow"].read_bytes()
        flow_name = note["flow"].name
        flow_rel = f"_Attachments/flows/{flow_name}"
        page_rel = f"Core/{note['group']}/{note['id']}.md"
        (DEST / flow_rel).write_bytes(raw)
        (DEST / "Core" / note["group"]).mkdir(parents=True, exist_ok=True)
        if note["page"]:
            companion = note["page"].read_text(encoding="utf-8")
            body = scrub_core_text(companion)
        else:
            body = scrub_core_text(page_from_flow(note["title"], json.loads(raw.decode("utf-8")), flow_name))
        (DEST / page_rel).write_text(frontmatter(note, flow_name) + body.lstrip("\n"), encoding="utf-8")
        manifest["notes"][note["id"]] = {
            "title": note["title"],
            "group": note["group"],
            "path": page_rel,
            "flow": flow_rel,
            "related": ["comfyui-filmmaking"] if note["id"] == "studio-grade-song-creation-comfyui" else [],
        }

    bundle_src = FLOWS / "bundles" / "new-flows-dec29-all.flow.json"
    (DEST / "_Attachments" / "bundles" / bundle_src.name).write_bytes(bundle_src.read_bytes())

    home_path = DEST / "Home.md"
    home = home_path.read_text(encoding="utf-8")
    if "modern-web-app-design" not in home:
        home = home.rstrip() + """

## Design

- [[Core/design/modern-web-app-design|Modern Web & App Design (PWA and Web App, Research to Launch)]]

## Language

- [[Core/language/meaning-preserving-document-translation|Meaning-Preserving Document Translation (Source Analysis to Delivery)]]

## Code

- [[Core/code/code-translation-with-function-map|Code Translation with Function Map (Parse, Explain, Translate, Verify)]]

## Creative Work (song)

- [[Core/creative/studio-grade-song-creation-comfyui|Studio-Grade Song Creation with ComfyUI (Concept to Release)]]

## Privacy

- [[Core/privacy/abstraction-engine|Abstraction engine]]
"""
        home = home.replace(
            "- `_Attachments/bundles/operational-playbooks-all.flow.json`\n",
            "- `_Attachments/bundles/operational-playbooks-all.flow.json`\n- `_Attachments/bundles/new-flows-dec29-all.flow.json`\n",
        )
        home_path.write_text(home + "\n", encoding="utf-8")

    files = {}
    for file in walk(DEST):
        rel = file.relative_to(DEST).as_posix()
        files[rel] = hashlib.sha256(file.read_bytes()).hexdigest()
    manifest["files"] = files
    (DEST / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Built v3 with {len(manifest['notes'])} notes and {len(files)} files")


if __name__ == "__main__":
    main()
