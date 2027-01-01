#!/usr/bin/env python3
"""Assemble the existing playbooks into a new, versioned Obsidian core release."""
import argparse, hashlib, json, shutil, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent

RELATED = {
 "app-release": ["how-to-gcp", "how-to-supabase", "marketing-campaign", "cross-surface-adaptation"],
 "marketing-campaign": ["app-release", "cross-surface-adaptation"],
 "cross-surface-adaptation": ["app-release", "marketing-campaign"],
 "how-to-supabase": ["how-to-gcp", "app-release"],
 "how-to-notion": ["obsidian-agentic-second-brain"],
 "how-to-gcp": ["how-to-supabase", "app-release"],
 "us-taxes-101": ["starting-a-business-us", "american-bureaucracy-101"],
 "starting-a-business-us": ["us-taxes-101", "american-bureaucracy-101"],
 "identity-and-vital-records": ["american-bureaucracy-101", "us-taxes-101"],
 "american-bureaucracy-101": ["identity-and-vital-records", "starting-a-business-us"],
 "comfyui-filmmaking": ["marketing-campaign"],
 "obsidian-agentic-second-brain": ["how-to-notion"],
}

def cell(s):
 return str(s).replace("|", "\\|").replace("\n", " ")

def render_flow(d):
 lines = [f"# {d['name']}", "", "## Flowchart", "", "```mermaid", "flowchart TD"]
 ids = {n["id"]: f"n{i}" for i, n in enumerate(d["nodes"])}
 for n in d["nodes"]:
  label = re.sub(r"\s+", " ", n["text"])
  if len(label) > 90:
   label = label[:87].rstrip() + "..."
  label = (label.replace("&", "#amp;").replace('"', "#quot;").replace("<", "#lt;").replace(">", "#gt;"))
  ids_label = f'{n["id"]}: {label}'
  if n["type"] == "decision":
   lines.append(f'  {ids[n["id"]]}{{"{ids_label}"}}')
  else:
   lines.append(f'  {ids[n["id"]]}["{ids_label}"]')
 for e in d["edges"]:
  arrow = "-.->" if e["type"] == "loop" else "-->"
  label = e.get("label")
  if label:
   clean = label.replace('"', "#quot;").replace("<", "#lt;").replace(">", "#gt;")
   lines.append(f'  {ids[e["from"]]} {arrow}|"{clean}"| {ids[e["to"]]}')
  else:
   lines.append(f'  {ids[e["from"]]} {arrow} {ids[e["to"]]}')
 lines += ["```", "", "## Steps", "", "| Step | Type | Action | Next |", "|---|---|---|---|"]
 for n in d["nodes"]:
  nxt = []
  for e in d["edges"]:
   if e["from"] == n["id"]:
    nxt.append(e["to"] + (f' ({e["label"]})' if e.get("label") else f' ({e["type"]})' if e["type"] != "next" else ""))
  extra = []
  for k, v in n.items():
   if k not in ("id", "type", "text"):
    extra.append(f"{k}: {json.dumps(v, ensure_ascii=False) if not isinstance(v, str) else v}")
  text = n["text"] + (" [" + "; ".join(extra) + "]" if extra else "")
  lines.append(f'| `{n["id"]}` | {n["type"]} | {cell(text)} | {cell(", ".join(nxt)) or "-"} |')
 return "\n".join(lines) + "\n"

def frontmatter(meta):
 # JSON values are valid YAML.
 return "---\n" + "".join(f"{k}: {json.dumps(v, ensure_ascii=False)}\n" for k, v in meta.items()) + "---\n\n"

def build(source, dest):
 source, dest = Path(source), Path(dest)
 if dest.exists():
  raise SystemExit(f"Refusing to overwrite existing release: {dest}")
 groups = [
  ("operational", "Operations", source / "bundle/operational"),
  ("apps-and-infra", "Apps and Infrastructure", source / "bundle/apps-and-infra"),
  ("real-life-us", "Real-Life US", source / "bundle/real-life-us"),
  ("creative", "Creative Work", source / "comfyui-filmmaking"),
  ("knowledge", "Knowledge Management", source / "obsidian-second-brain"),
 ]
 entries = {}
 for group, label, folder in groups:
  for flow in sorted(folder.glob("*.flow.json")):
   d = json.loads(flow.read_text())
   if d.get("format") != "flow/2":
    continue
   slug = flow.name.removesuffix(".flow.json")
   md = folder / f"{slug}.md"
   if slug in entries:
    raise ValueError(f"Duplicate playbook: {slug}")
   entries[slug] = dict(group=group, label=label, flow=flow, data=d,
                        body=md.read_text() if md.exists() else render_flow(d))

 dest.mkdir(parents=True)
 manifest = {"version": dest.name, "notes": {}, "files": {}}
 index = ["# Core Playbooks", "", "A shared collection of playbooks and their original Flow Builder files.", ""]
 personal = []
 for group, label, _ in groups:
  index += [f"## {label}", ""]
  for slug, e in entries.items():
   if e["group"] != group:
    continue
   title = e["data"]["name"]
   note = f"Core/{group}/{slug}.md"
   attachment = f"_Attachments/flows/{slug}.flow.json"
   related = [r for r in RELATED.get(slug, []) if r in entries]
   body = e["body"]
   if body.startswith("---\n"):
    raise ValueError(f"Existing frontmatter in {slug}")
   meta = dict(id=slug, title=title, type="note", status="staged", created="2026-12-28",
               updated="2026-12-28", source=e["flow"].name, tags=["playbook", group],
               confidence="medium", reviewed_by="")
   footer = ["", "---", "", "## Related playbooks", ""]
   footer += [f'- [[Core/{entries[r]["group"]}/{r}|{entries[r]["data"]["name"]}]]' for r in related]
   footer += ["", "[[Home|Back to all playbooks]]", "",
              f"Flow Builder source: `{attachment}`", ""]
   p = dest / note
   p.parent.mkdir(parents=True, exist_ok=True)
   p.write_text(frontmatter(meta) + body.rstrip() + "\n" + "\n".join(footer))
   a = dest / attachment
   a.parent.mkdir(parents=True, exist_ok=True)
   shutil.copyfile(e["flow"], a)
   index.append(f'- [[{note[:-3]}|{title}]]')
   manifest["notes"][slug] = dict(title=title, group=group, path=note, flow=attachment, related=related)
  index.append("")
 (dest / "Home.md").write_text(frontmatter(dict(id="home", type="moc", status="staged")) + "\n".join(index))
 for p in sorted(dest.rglob("*")):
  if p.is_file():
   manifest["files"][p.relative_to(dest).as_posix()] = hashlib.sha256(p.read_bytes()).hexdigest()
 (dest / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
 print(f"Built {len(entries)} playbooks in {dest}")

if __name__ == "__main__":
 ap = argparse.ArgumentParser()
 ap.add_argument("--source", default=str(Path(__file__).resolve().parent.parent / "flows"))
 ap.add_argument("--version", default="v1")
 a = ap.parse_args()
 if not re.fullmatch(r"[A-Za-z0-9_-]+", a.version):
  ap.error("Invalid version")
 build(a.source, ROOT / "releases" / a.version)
