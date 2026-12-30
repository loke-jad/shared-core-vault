#!/usr/bin/env python3
"""Generate flow/2 playbooks, Mermaid charts and step tables from one nested outline per flow.

Outline items (tuples):
  ("trigger", key, text)
  ("step", key, text[, automation])
  ("decision", key, text, [(label, [items]), ...])
  ("parallel", key, text, [(label, [items]), ...])
  ("wait", key, text, amount, unit)
  ("goto", key, text, target_key)
  ("end", key, text)
Keys are local names used only to aim goto nodes; emitted ids are s1..sN in document order,
with parents always listed before their children.
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


class Flow:
    def __init__(self, name, outline):
        self.name, self.outline = name, outline
        self.nodes, self.edges, self.keymap = [], [], {}
        self.n = 0
        exits = self._emit(outline, None, None)
        # goto loop edges
        for node, tgt in self.gotos:
            self.edges.append({"from": node, "to": self.keymap[tgt], "type": "loop"})
        self.start = self.nodes[0]["id"]

    def _new(self, key, typ, text, parent, branch, **kw):
        self.n += 1
        nid = f"s{self.n}"
        d = {"id": nid, "type": typ, "text": text}
        d.update(kw)
        if parent is not None:
            d["parent"] = parent
            if branch is not None:
                d["branch"] = branch
        self.nodes.append(d)
        if key:
            assert key not in self.keymap, f"duplicate key {key}"
            self.keymap[key] = nid
        return nid

    def _emit(self, items, parent, branch):
        """Emit items; return (first_id, list of open exits[(id, edge_type_from_prev)])."""
        if not hasattr(self, "gotos"):
            self.gotos = []
        first = None
        prev_exits = []  # open exits of previous item
        prev_kind = None
        for it in items:
            kind = it[0]
            if kind in ("trigger", "step", "wait", "end", "goto"):
                key, text = it[1], it[2]
                kw = {}
                if kind == "trigger":
                    kw["starts_by"] = "manual"
                if kind == "step" and len(it) > 3:
                    kw["automation"] = it[3]
                if kind == "wait":
                    kw["wait"] = {"amount": it[3], "unit": it[4]}
                if kind == "goto":
                    kw["goto"] = None  # filled later
                nid = self._new(key, kind, text, parent, branch, **kw)
                if kind == "goto":
                    self.gotos.append((nid, it[3]))
                    self.nodes[-1]["goto"] = it[3]  # placeholder key, replaced below
            elif kind in ("decision", "parallel"):
                key, text, branches = it[1], it[2], it[3]
                labels = [b[0] for b in branches]
                kw = {"branches": labels}
                if kind == "parallel":
                    kw["join"] = "all"
                nid = self._new(key, kind, text, parent, branch, **kw)
            else:
                raise ValueError(kind)
            if first is None:
                first = nid
            etype = "branch" if prev_kind == "decision_edge" else "next"
            for pid, ptype in prev_exits:
                self.edges.append({"from": pid, "to": nid, "type": ptype})
            # connect container to its lanes
            if kind in ("decision", "parallel"):
                lane_exits = []
                for j, (label, sub) in enumerate(branches):
                    f, ex = self._emit(sub, nid, j)
                    self.edges.append({"from": nid, "to": f, "type": "branch" if kind == "decision" else "parallel", "label": label})
                    lane_exits += [(e, "rejoin") for e, _ in ex]
                prev_exits = lane_exits
            elif kind in ("end", "goto"):
                prev_exits = []
            else:
                prev_exits = [(nid, "next")]
            prev_kind = kind
        # replace goto placeholder keys with ids
        for nd in self.nodes:
            if nd["type"] == "goto" and nd.get("goto") in self.keymap:
                nd["goto"] = self.keymap[nd["goto"]]
        return first, prev_exits

    def json(self):
        return {"format": "flow/2", "name": self.name, "start": self.start, "nodes": self.nodes, "edges": self.edges}


def mermaid(flow):
    nodes = {n["id"]: n for n in flow.nodes}
    def lab(n):
        t = n["text"].replace('"', "'").replace("[", "(").replace("]", ")")
        t = re.sub(r"\s*\(https?://[^)]*\)", "", t)
        if len(t) > 90:
            t = t[:87] + "..."
        return f'{n["id"]}: {t}'
    out = ["flowchart TD"]
    for n in flow.nodes:
        l = lab(n)
        if n["type"] == "trigger":
            out.append(f'  {n["id"]}(["{l}"])')
        elif n["type"] == "end":
            out.append(f'  {n["id"]}(["{l}"])')
        elif n["type"] == "decision":
            out.append(f'  {n["id"]}{{"{l}"}}')
        elif n["type"] == "parallel":
            out.append(f'  {n["id"]}[["{l}"]]')
        elif n["type"] == "goto":
            out.append(f'  {n["id"]}[/"{l}"/]')
        else:
            out.append(f'  {n["id"]}["{l}"]')
    for e in flow.edges:
        lab_ = e.get("label")
        if e["type"] == "loop":
            out.append(f'  {e["from"]} -.->|loop| {e["to"]}')
        elif lab_:
            out.append(f'  {e["from"]} -->|"{lab_.replace(chr(34), chr(39))}"| {e["to"]}')
        else:
            out.append(f'  {e["from"]} --> {e["to"]}')
    return "\n".join(out)


def step_table(flow):
    nodes = {n["id"]: n for n in flow.nodes}
    loops = {e["from"]: e["to"] for e in flow.edges if e["type"] == "loop"}
    rows = ["| ID | Type | Where | Step |", "|---|---|---|---|"]
    for n in flow.nodes:
        where = "main line"
        if "parent" in n:
            p = nodes[n["parent"]]
            if "branch" in n and p.get("branches"):
                where = f'{p["id"]} → {p["branches"][n["branch"]]}'
            else:
                where = f'inside {p["id"]}'
        text = n["text"].replace("|", "\\|")
        text = re.sub(r"(https?://[^\s)]+)", r"[\1](\1)", text)
        if n["type"] == "goto":
            text += f' (loops to {loops.get(n["id"])})'
        rows.append(f'| {n["id"]} | {n["type"]} | {where.replace("|", "/")} | {text} |')
    return "\n".join(rows)


def links_in(flow):
    seen = []
    for n in flow.nodes:
        for u in re.findall(r"https?://[^\s)]+", n["text"]):
            u = u.rstrip(".,;")
            if u not in seen:
                seen.append(u)
    return seen
