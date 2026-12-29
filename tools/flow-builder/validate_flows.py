#!/usr/bin/env python3
"""Validate Flow Builder JSON files against the import assumptions of flow-builder.html.

Usage: python3 validate_flows.py [files...]   (default: every *.flow.json in this folder and manuals/)
Exit code 0 only if every file passes with no errors. Warnings are reported but do not fail.
See ../flow-builder-schema.md for how each rule was established.
"""
from __future__ import annotations
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
KINDS = {"trigger", "step", "decision", "parallel", "wait", "end", "goto"}
FMT = re.compile(r"^flow/[12]$")
LIMIT_RE = re.compile(r"\d+\s*(times|tries|attempts|retries)|max|up to|limit", re.I)
VAGUE = re.compile(r"\b(handle|deal with|sort out|process it|manage it|something|stuff|etc|somehow|figure out|take care of)\b", re.I)
JUDGE = re.compile(r"\b(good|bad|okay|ok|nice|enough|suitable|appropriate|maybe)\b", re.I)
CALL_RE = re.compile(r"^run (?:the )?[\u201c\"']([^\u201d\"']+)[\u201d\"'] flow\b|^run the (.+?) flow\b", re.I)


def call_name(n):
    if n.get("type") != "step":
        return None
    m = CALL_RE.search(str(n.get("text", "")))
    return (m.group(1) or m.group(2)).strip() if m else None


class Report:
    def __init__(self, fname):
        self.fname, self.errors, self.warnings = fname, [], []
    def err(self, msg): self.errors.append(msg)
    def warn(self, msg): self.warnings.append(msg)


def validate_flow(f, rep: Report, all_names: set[str], defined_here: set[str]):
    fname = f.get("name")
    if not isinstance(fname, str) or not fname.strip():
        rep.err("flow has no name"); fname = "<unnamed>"
    elif len(fname) > 80:
        rep.err(f"{fname}: name longer than 80 chars")
    if not FMT.match(str(f.get("format"))):
        rep.err(f"{fname}: format must be flow/1 or flow/2, got {f.get('format')!r}")
    nodes = f.get("nodes")
    if not isinstance(nodes, list) or not nodes:
        rep.err(f"{fname}: nodes must be a non-empty array"); return
    if len(nodes) > 500:
        rep.err(f"{fname}: {len(nodes)} nodes; importer keeps only the first 500")

    ids, pos = {}, {}
    for i, n in enumerate(nodes):
        if not isinstance(n, dict):
            rep.err(f"{fname}: node #{i} is not an object"); continue
        nid = n.get("id")
        if not isinstance(nid, str) or not nid:
            rep.err(f"{fname}: node #{i} has no string id"); continue
        if nid in ids:
            rep.err(f"{fname}: duplicate id {nid}")
        ids[nid] = n; pos[nid] = i
        t = n.get("type")
        if t not in KINDS:
            rep.err(f"{fname}: {nid} has invalid type {t!r} (importer would silently turn it into step)")
        txt = n.get("text")
        if not isinstance(txt, str) or not txt.strip():
            rep.err(f"{fname}: {nid} has empty text")
        elif len(txt) > 400:
            rep.err(f"{fname}: {nid} text is {len(txt)} chars (importer cuts at 400)")
        if "automation" in n and len(str(n["automation"])) > 80:
            rep.err(f"{fname}: {nid} automation longer than 80 chars")
        if t in ("decision", "parallel"):
            b = n.get("branches")
            if not isinstance(b, list) or not all(isinstance(x, str) for x in b):
                rep.err(f"{fname}: {nid} branches must be an array of strings")
            else:
                if len(b) < 2:
                    rep.warn(f"{fname}: {nid} has {len(b)} branch labels; importer pads to 2")
                if t == "decision" and len(b) > 6:
                    rep.err(f"{fname}: {nid} decision has {len(b)} branches (max 6)")
                if t == "parallel" and len(b) > 10:
                    rep.err(f"{fname}: {nid} parallel has {len(b)} paths (max 10)")
                if any(len(x) > 90 for x in b):
                    rep.err(f"{fname}: {nid} branch label longer than 90 chars")
        elif "branches" in n:
            rep.warn(f"{fname}: {nid} ({t}) carries branches; importer ignores them")
        cn = call_name(n)
        if cn and cn.lower() not in all_names:
            rep.err(f"{fname}: {nid} runs flow \u201c{cn}\u201d but no flow with that name is in the file set")

    # structure: parents exist, appear earlier, branch index valid
    children = {}
    for n in nodes:
        if not isinstance(n, dict) or "parent" not in n:
            continue
        p = n["parent"]
        if p not in ids:
            rep.err(f"{fname}: {n.get('id')} parent {p!r} does not exist"); continue
        if pos[p] > pos[n["id"]]:
            rep.err(f"{fname}: {n.get('id')} appears before its parent {p}; importer would move it to the top level")
        pn = ids[p]
        if pn.get("type") in ("decision", "parallel"):
            b = n.get("branch")
            try:
                bi = int(b)
            except (TypeError, ValueError):
                rep.err(f"{fname}: {n.get('id')} is under {p} but has no valid branch index"); continue
            if not (0 <= bi < len(pn.get("branches") or [])):
                rep.err(f"{fname}: {n.get('id')} branch {b} out of range for {p}")
            children.setdefault((p, bi), []).append(n)
        elif pn.get("type") == "step":
            if "branch" in n:
                rep.warn(f"{fname}: {n.get('id')} has branch but parent {p} is a step")
            children.setdefault((p, None), []).append(n)
        else:
            rep.err(f"{fname}: {n.get('id')} parent {p} is a {pn.get('type')}, which cannot contain children")

    # goto targets via loop edges
    edges = f.get("edges", [])
    if not isinstance(edges, list):
        rep.err(f"{fname}: edges must be an array"); edges = []
    goto_targets = {}
    for e in edges:
        if not isinstance(e, dict):
            rep.err(f"{fname}: edge is not an object"); continue
        if e.get("from") not in ids or e.get("to") not in ids:
            rep.err(f"{fname}: edge {e} references a missing node"); continue
        if e.get("type") == "loop":
            src = ids[e["from"]]
            if src.get("type") != "goto":
                rep.warn(f"{fname}: loop edge from non-goto node {e['from']} is ignored on import")
                continue
            if e["from"] in goto_targets:
                rep.warn(f"{fname}: goto {e['from']} has more than one loop edge; last one wins")
            goto_targets[e["from"]] = e["to"]
    for n in nodes:
        if isinstance(n, dict) and n.get("type") == "goto":
            tgt = goto_targets.get(n["id"])
            if tgt is None:
                rep.err(f"{fname}: goto {n['id']} has no loop edge; importer ignores nodes[].goto, so it would point nowhere")
            elif ids[tgt].get("type") in ("goto", "end"):
                rep.warn(f"{fname}: goto {n['id']} targets a {ids[tgt].get('type')} node, which resolve() would not pick for text refs")
            elif n.get("goto") not in (None, tgt):
                rep.warn(f"{fname}: goto {n['id']} field goto={n.get('goto')} disagrees with its loop edge -> {tgt}")

    # trigger placement
    tops = [n for n in nodes if isinstance(n, dict) and "parent" not in n]
    if not tops or tops[0].get("type") != "trigger":
        rep.warn(f"{fname}: first top-level node is not a trigger (checker: 'Nothing starts this flow')")
    trig = [n for n in nodes if isinstance(n, dict) and n.get("type") == "trigger"]
    if len(trig) > 1:
        rep.warn(f"{fname}: {len(trig)} triggers")

    # rebuild tree lists to check terminal paths and empty branches
    def lst(parent, branch):
        if parent is None:
            return tops
        return children.get((parent, branch), [])
    def stops(l):
        if not l: return False
        s = l[-1]
        if s.get("type") in ("end", "goto"): return True
        if s.get("type") in ("decision", "parallel"):
            return all(stops(lst(s["id"], j)) for j in range(len(s.get("branches") or [])))
        if (s["id"], None) in children:
            return stops(lst(s["id"], None))
        return False
    if not stops(tops):
        rep.warn(f"{fname}: main line does not end in end/goto")
    for n in nodes:
        if not isinstance(n, dict): continue
        if n.get("type") == "decision":
            bs = n.get("branches") or []
            ends_goto = any((lst(n["id"], j) or [{}])[-1].get("type") == "goto" for j in range(len(bs)))
            for j, lab in enumerate(bs):
                if not lst(n["id"], j) and not (ends_goto or len(bs) > 2):
                    rep.warn(f"{fname}: decision {n['id']} has nothing under '{lab}' (checker loose end)")
            if JUDGE.search(n.get("text", "")):
                rep.warn(f"{fname}: decision {n['id']} uses a judgement word")
        if n.get("type") == "parallel":
            for j, lab in enumerate(n.get("branches") or []):
                if not lst(n["id"], j):
                    rep.warn(f"{fname}: parallel {n['id']} lane '{lab}' is empty")
        if n.get("type") == "step" and (n["id"], None) not in children and not call_name(n):
            tx = n.get("text", "")
            if not re.search(r"\s", tx) or VAGUE.search(tx):
                rep.warn(f"{fname}: step {n['id']} may be flagged as vague")

    # loop-limit warning: approximate by requiring limit wording somewhere in the flow for each backward goto
    order = {n["id"]: i for i, n in enumerate(nodes) if isinstance(n, dict)}
    for gid, tgt in goto_targets.items():
        if order.get(tgt, 0) <= order.get(gid, 0):
            cyc_text = " ".join(str(n.get("text", "")) + " " + " ".join(n.get("branches") or []) for n in nodes
                                if isinstance(n, dict) and order.get(tgt, 0) <= order.get(n["id"], 0) <= order.get(gid, 0))
            if not LIMIT_RE.search(cyc_text):
                rep.warn(f"{fname}: loop {gid} -> {tgt} has no limit wording (checker: 'This loop has no limit')")
    return fname


def load_files(paths):
    flows = []  # (file, flow)
    for p in paths:
        try:
            j = json.loads(Path(p).read_text(encoding="utf-8"))
        except Exception as ex:
            yield p, None, f"invalid JSON: {ex}"; continue
        if isinstance(j, dict) and j.get("format") == "flow-set/1" and isinstance(j.get("flows"), list):
            if len(j["flows"]) > 100:
                yield p, None, "flow-set has more than 100 flows"
            for fl in j["flows"]:
                flows.append((p, fl))
        elif isinstance(j, dict):
            flows.append((p, j))
        else:
            yield p, None, "top level is not an object"
    for p, fl in flows:
        yield p, fl, None


def main(argv):
    paths = [Path(a) for a in argv] or sorted(HERE.glob("*.flow.json")) + sorted((HERE / "manuals").glob("*.flow.json"))
    loaded = list(load_files(paths))
    ok = True
    # names available per file, plus global set for information
    names_by_file = {}
    for p, fl, err in loaded:
        if fl is not None:
            names_by_file.setdefault(p, set()).add(str(fl.get("name", "")).strip().lower())
    total_flows = 0
    for p, fl, err in loaded:
        rep = Report(str(p))
        if err:
            rep.err(err)
        else:
            total_flows += 1
            validate_flow(fl, rep, names_by_file.get(p, set()), set())
        status = "PASS" if not rep.errors else "FAIL"
        ok &= not rep.errors
        label = f"{Path(p).relative_to(HERE) if Path(p).is_absolute() and HERE in Path(p).parents else p}"
        print(f"[{status}] {label} :: {fl.get('name') if fl else '-'} :: nodes={len(fl.get('nodes', [])) if fl else 0} errors={len(rep.errors)} warnings={len(rep.warnings)}")
        for m in rep.errors: print("    ERROR", m)
        for m in rep.warnings: print("    warn ", m)
    print(f"\n{len(paths)} files, {total_flows} flows, overall: {'PASS' if ok else 'FAIL'}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
