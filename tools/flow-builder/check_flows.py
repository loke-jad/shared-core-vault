#!/usr/bin/env python3
"""
Flow Builder flow/2 & flow-set/1 structural & semantic linter (CI-ready).
Reconstructs Flow Builder's exact execution graph from node array order + parent/branch
+ loop edges, and checks all Flow Builder import quirks, graph properties, and quality rules.
"""
import argparse
import glob
import json
import os
import re
import sys
from collections import defaultdict, deque

KNOWN_FLOW_KEYS = {"format", "name", "start", "nodes", "edges"}
KNOWN_NODE_KEYS = {
    "id", "type", "text", "starts_by", "automation", "branches",
    "rejoins_at", "parent", "branch", "goto", "join", "wait", "runs_flow",
    "suggested_automation", "asks_for"
}
KNOWN_EDGE_KEYS = {"from", "to", "type", "label"}
VALID_NODE_TYPES = {"trigger", "step", "decision", "parallel", "wait", "end", "goto"}

PURE_BUNDLE_NAMES = {
    "all-10-playbooks.flow.json",
    "apps-and-life-playbooks.flow.json",
    "operational-playbooks-all.flow.json",
    "manuals-all.flow.json",
}

VAGUE_RE = re.compile(r"\b(etc\.?|process it|handle it|do stuff|as needed|things|misc)\b", re.I)
JUDGEMENT_RE = re.compile(r"\b(good enough|looks good|is it good|is it ok|okay\?|clean enough|acceptable\?)\b", re.I)
LIMIT_RE = re.compile(r"(\d+\s*(times|tries|attempts|retries|rounds|passes|cycles|iterations)|max|up to|limit|at most|cap|budget|rung)", re.I)
TIMEOUT_RE = re.compile(r"(\b\d+\s*(s|sec|second|min|minute|hour|hr|day|week|month|business day|year)|timeout|deadline|max|up to|until\s+\d|escalat|follow[ -]?up|if no|after \d|within \d|for \d)", re.I)


def load_corpus(src_root):
    files = sorted(glob.glob(os.path.join(src_root, "**", "*.flow.json"), recursive=True))
    distinct_flows = []
    standalone_by_name = {}
    pure_bundles = {}
    all_flow_names = set()

    for fp in files:
        rel = os.path.relpath(fp, src_root)
        bname = os.path.basename(fp)
        with open(fp) as f:
            data = json.load(f)
        fmt = data.get("format")
        if fmt == "flow-set/1":
            flows = data.get("flows", [])
            if bname in PURE_BUNDLE_NAMES:
                pure_bundles[rel] = flows
                for fl in flows:
                    all_flow_names.add(fl.get("name", ""))
            else:
                for i, fl in enumerate(flows):
                    all_flow_names.add(fl.get("name", ""))
                    distinct_flows.append((f"{rel}#{i}", rel, fl))
        else:
            all_flow_names.add(data.get("name", ""))
            standalone_by_name[data.get("name", "")] = (rel, data)
            distinct_flows.append((rel, rel, data))

    return files, distinct_flows, standalone_by_name, pure_bundles, all_flow_names


def build_fb_graph(nodes, edges):
    """
    Reconstruct Flow Builder's execution graph from the node list + parent/branch + loop edges.
    In Flow Builder:
      - Nodes sharing the same (parent, branch) form a sequential list in array order.
      - A decision/parallel enters the first child of each non-empty branch; if a branch is empty,
        it skips directly to the parent's continuation.
      - A step with inside-children (parent=step, branch=None) runs its children sequentially,
        then continues to the step's next sibling.
      - A goto jumps ONLY to its loop edge target.
      - An end terminates the flow (or lane, if inside parallel).
    """
    id_to_node = {n["id"]: n for n in nodes}
    # Group siblings by (parent, branch)
    seq_lists = defaultdict(list)
    for n in nodes:
        key = (n.get("parent"), n.get("branch"))
        seq_lists[key].append(n["id"])

    loop_targets = defaultdict(list)
    for e in edges:
        if e.get("type") == "loop" and e.get("from") in id_to_node and e.get("to") in id_to_node:
            loop_targets[e["from"]].append(e["to"])

    # Next sibling in the same container
    next_sib = {}
    for key, seq in seq_lists.items():
        for i in range(len(seq) - 1):
            next_sib[seq[i]] = seq[i + 1]

    def continuation(nid):
        """Where control goes after nid finishes (if it doesn't end or goto)."""
        if nid in next_sib:
            return [next_sib[nid]]
        p = id_to_node[nid].get("parent")
        if p and p in id_to_node:
            return continuation(p)
        return []

    adj = defaultdict(set)
    for n in nodes:
        nid = n["id"]
        ntype = n["type"]
        if ntype == "end":
            continue
        if ntype == "goto":
            for t in loop_targets.get(nid, []):
                adj[nid].add(t)
            continue
        if ntype in ("decision", "parallel"):
            branches = n.get("branches") or []
            for bi in range(len(branches)):
                kids = seq_lists.get((nid, bi), [])
                if kids:
                    adj[nid].add(kids[0])
                else:
                    for c in continuation(nid):
                        adj[nid].add(c)
            continue
        # trigger, step, wait: check if step has inside children (parent=nid, branch=None)
        inside = seq_lists.get((nid, None), [])
        if inside:
            adj[nid].add(inside[0])
        else:
            for c in continuation(nid):
                adj[nid].add(c)

    return adj, seq_lists, loop_targets


def check_flow(key, fl, all_flow_names):
    issues = []
    name = fl.get("name", "")
    nodes = fl.get("nodes", [])
    edges = fl.get("edges", [])

    if fl.get("format") not in ("flow/1", "flow/2"):
        issues.append(("P1", "invalid_format", None, f"Format '{fl.get('format')}' not flow/1 or flow/2"))
    if not name or not name.strip():
        issues.append(("P1", "empty_name", None, "Flow name is empty"))
    elif len(name) > 80:
        issues.append(("P1", "name_too_long", None, f"Flow name {len(name)} chars > 80"))

    if len(nodes) > 500:
        issues.append(("P1", "node_limit", None, f"Node count {len(nodes)} > 500 (truncated on import)"))

    unk_fl = set(fl.keys()) - KNOWN_FLOW_KEYS
    if unk_fl:
        issues.append(("P3", "unknown_flow_keys", None, f"Unknown flow keys dropped on import: {sorted(unk_fl)}"))

    if not nodes:
        issues.append(("P1", "empty_flow", None, "Flow has 0 nodes"))
        return issues

    if nodes[0].get("type") != "trigger":
        issues.append(("P2", "trigger_not_first", nodes[0].get("id"), f"First node is '{nodes[0].get('type')}', not 'trigger'"))

    seen_ids = {}
    id_to_node = {}
    triggers = []

    for idx, n in enumerate(nodes):
        nid = n.get("id")
        if nid in seen_ids:
            issues.append(("P1", "duplicate_id", nid, f"Duplicate node id {nid} (importer keeps later)"))
        seen_ids[nid] = idx
        id_to_node[nid] = n

        ntype = n.get("type")
        if ntype == "trigger":
            triggers.append(nid)
        if ntype not in VALID_NODE_TYPES:
            issues.append(("P1", "invalid_type", nid, f"Invalid type '{ntype}' (becomes step)"))

        if "steps" in n:
            issues.append(("P1", "nested_steps", nid, "Nested 'steps' field rejected by Flow Builder"))

        unk_n = set(n.keys()) - KNOWN_NODE_KEYS
        if unk_n:
            issues.append(("P2", "unknown_node_keys", nid, f"Unknown node keys dropped on import: {sorted(unk_n)}"))

        text = n.get("text", "")
        if len(text) > 400:
            issues.append(("P1", "text_too_long", nid, f"Text len {len(text)} > 400 (truncated)"))
        if not text.strip():
            issues.append(("P2", "empty_text", nid, "Empty node text"))
        elif len(text.strip().split()) < 2 and ntype not in ("end",):
            issues.append(("P3", "one_word_step", nid, f"Single-word step text: '{text}'"))

        if VAGUE_RE.search(text):
            issues.append(("P3", "vague_wording", nid, f"Vague wording in text: '{text[:80]}'"))

        auto = n.get("automation")
        if auto is not None and len(str(auto)) > 80:
            issues.append(("P2", "automation_too_long", nid, f"automation len {len(str(auto))} > 80"))

        parent = n.get("parent")
        if parent is not None:
            if parent not in seen_ids:
                issues.append(("P1", "child_before_parent", nid, f"Parent '{parent}' does not precede child (silently moved to top level)"))
            elif parent == nid:
                issues.append(("P1", "self_parent", nid, "Self-parent"))
            else:
                pnode = id_to_node[parent]
                if pnode.get("type") in ("decision", "parallel"):
                    pbranches = pnode.get("branches") or []
                    br = n.get("branch")
                    if not isinstance(br, int) or br < 0 or br >= len(pbranches):
                        issues.append(("P1", "invalid_branch_idx", nid, f"branch={br} out of range for parent {parent}"))

        branches = n.get("branches")
        if ntype == "decision":
            if JUDGEMENT_RE.search(text):
                issues.append(("P3", "judgement_decision", nid, f"Judgement word in decision: '{text[:80]}'"))
            if not branches or len(branches) < 2:
                issues.append(("P1", "decision_few_branches", nid, f"Decision has {len(branches or [])} branches"))
            elif len(branches) > 6:
                issues.append(("P1", "decision_too_many_branches", nid, f"Decision has {len(branches)} > 6 branches"))
            for bi, b in enumerate(branches or []):
                if not isinstance(b, str):
                    issues.append(("P1", "non_string_branch", nid, f"Branch {bi} not string"))
                elif len(b) > 90:
                    issues.append(("P1", "branch_label_over_90", nid, f"Branch {bi} len {len(b)} > 90 (truncated)"))
                elif len(b) > 80:
                    issues.append(("P2", "branch_label_over_80", nid, f"Branch {bi} len {len(b)} > 80 (exceeds 80-char guideline)"))
                elif not b.strip():
                    issues.append(("P2", "empty_branch_label", nid, f"Branch {bi} empty"))
        elif ntype == "parallel":
            if not branches or len(branches) < 2:
                issues.append(("P2", "parallel_few_branches", nid, f"Parallel has {len(branches or [])} branches"))
            elif len(branches) > 10:
                issues.append(("P1", "parallel_too_many_branches", nid, f"Parallel has {len(branches)} > 10 branches"))
            for bi, b in enumerate(branches or []):
                if not isinstance(b, str):
                    issues.append(("P1", "non_string_branch", nid, f"Branch {bi} not string"))
                elif len(b) > 90:
                    issues.append(("P1", "branch_label_over_90", nid, f"Branch {bi} len {len(b)} > 90"))
                elif len(b) > 80:
                    issues.append(("P2", "branch_label_over_80", nid, f"Branch {bi} len {len(b)} > 80"))

        if ntype == "wait":
            has_wait_obj = isinstance(n.get("wait"), dict) and n["wait"].get("amount") is not None
            if not TIMEOUT_RE.search(text) and not has_wait_obj:
                issues.append(("P2", "wait_no_timeout", nid, f"Wait lacks timeout/escalation: '{text[:90]}'"))

        # Cross-references
        rf = n.get("runs_flow")
        if rf and rf not in all_flow_names:
            issues.append(("P1", "broken_runs_flow", nid, f"runs_flow '{rf}' not found in corpus"))
        for m in re.finditer(r'Run\s+(?:the\s+)?["\u201c]([^"\u201d]+)["\u201d](?:\s+flow)?', text, re.I):
            ref = m.group(1).strip()
            if ref not in all_flow_names:
                issues.append(("P1", "broken_flow_ref", nid, f"References unknown flow '{ref}'"))

    if len(triggers) > 1:
        issues.append(("P2", "multiple_triggers", triggers[1], f"Flow has {len(triggers)} triggers: {triggers}"))

    # Nesting depth & parallel-lane checks
    def ancestors(nid):
        res = []
        cur = id_to_node.get(nid)
        seen = set()
        while cur and cur.get("parent") in id_to_node and cur["parent"] not in seen:
            seen.add(cur["parent"])
            p = id_to_node[cur["parent"]]
            res.append(p)
            cur = p
        return res

    for n in nodes:
        nid = n["id"]
        anc = ancestors(nid)
        if len(anc) > 6:
            issues.append(("P1", "nesting_too_deep", nid, f"Nesting depth {len(anc)} > 6 (dropped by Flow Builder)"))
        if n["type"] == "end" and any(a["type"] == "parallel" for a in anc):
            issues.append(("P2", "end_inside_parallel", nid, "end node inside parallel lane (stops only that lane)"))

    # Edge checks
    non_loop_edges = 0
    for e in edges:
        unk_e = set(e.keys()) - KNOWN_EDGE_KEYS
        if unk_e:
            issues.append(("P3", "unknown_edge_keys", None, f"Edge unknown keys: {sorted(unk_e)}"))
        u, v = e.get("from"), e.get("to")
        if u not in id_to_node:
            issues.append(("P1", "dangling_edge_from", None, f"Edge from unknown node {u}"))
        if v not in id_to_node:
            issues.append(("P1", "dangling_edge_to", None, f"Edge to unknown node {v}"))
        if e.get("type") != "loop":
            non_loop_edges += 1
        lbl = e.get("label") or ""
        if len(lbl) > 90:
            issues.append(("P1", "edge_label_over_90", u, f"Edge label len {len(lbl)} > 90"))

    if len(nodes) > 1 and non_loop_edges == 0:
        issues.append(("P2", "missing_explicit_edges", None, "Flow omits non-loop edges (Flow Builder rebuilds them on import, but external JSON runners reading edges[] see a disconnected graph)"))

    # Build Flow Builder graph
    adj, seq_lists, loop_targets = build_fb_graph(nodes, edges)

    for key_pb, seq in seq_lists.items():
        if len(seq) > 60:
            issues.append(("P1", "container_over_60", seq[0], f"Container {key_pb} has {len(seq)} > 60 items (truncated by make())"))

    # Check empty branches
    for n in nodes:
        nid = n["id"]
        if n["type"] == "parallel":
            for bi, btxt in enumerate(n.get("branches") or []):
                if not seq_lists.get((nid, bi)):
                    issues.append(("P2", "empty_parallel_lane", nid, f"Parallel lane {bi} ('{btxt}') is empty"))
        elif n["type"] == "decision":
            branches = n.get("branches") or []
            for bi, btxt in enumerate(branches):
                if not seq_lists.get((nid, bi)):
                    # Flow Builder warns if 2-branch decision has an empty branch unless other branch is goto
                    issues.append(("P3", "empty_decision_branch", nid, f"Decision branch {bi} ('{btxt}') has no child steps (falls through)"))

    # Check goto nodes
    for n in nodes:
        nid = n["id"]
        if n["type"] == "goto":
            loops = loop_targets.get(nid, [])
            if not loops:
                issues.append(("P1", "goto_missing_loop_edge", nid, "goto has no loop edge (points nowhere on import)"))
            elif len(loops) > 1:
                issues.append(("P2", "goto_multiple_loops", nid, f"goto has {len(loops)} loop edges"))
            else:
                tgt = loops[0]
                if n.get("goto") and n["goto"] != tgt:
                    issues.append(("P1", "goto_mismatch", nid, f"node.goto='{n['goto']}' != loop edge '{tgt}'"))
                # Check goto jumping out of parallel lane
                anc_src = [a["id"] for a in ancestors(nid) if a["type"] == "parallel"]
                anc_tgt = [a["id"] for a in ancestors(tgt) if a["type"] == "parallel"]
                if anc_src and anc_src != anc_tgt:
                    issues.append(("P1", "goto_out_of_parallel", nid, f"goto jumps out of parallel lane to {tgt}"))
                # Check loop limit wording on goto, parent, or target
                p_txt = id_to_node[n["parent"]].get("text", "") if n.get("parent") in id_to_node else ""
                t_txt = id_to_node[tgt].get("text", "")
                if not LIMIT_RE.search(n.get("text", "") + " " + p_txt + " " + t_txt):
                    issues.append(("P2", "goto_no_limit_wording", nid, f"Loop lacks limit wording ('up to N', 'max', 'limit'): '{n.get('text','')[:80]}'"))

    # Reachability, dead ends, end reachability on Flow Builder graph
    start = fl.get("start") or nodes[0]["id"]
    if start not in id_to_node:
        issues.append(("P1", "invalid_start", None, f"start '{start}' not in nodes"))
    else:
        visited = {start}
        q = deque([start])
        while q:
            u = q.popleft()
            for v in adj.get(u, []):
                if v not in visited:
                    visited.add(v)
                    q.append(v)
        unreachable = [n["id"] for n in nodes if n["id"] not in visited]
        if unreachable:
            issues.append(("P1", "unreachable_nodes", unreachable[0], f"{len(unreachable)} unreachable nodes: {unreachable[:10]}"))

        ends = [n["id"] for n in nodes if n["type"] == "end"]
        dead_ends = [n["id"] for n in nodes if n["type"] not in ("end", "goto") and len(adj.get(n["id"], [])) == 0]
        if not ends:
            issues.append(("P1", "no_end_node", None, "Flow has no end node (falls off the end implicitly)"))
        if dead_ends:
            # If the flow has an end node, any non-end dead end is a P1; if no end node, already flagged
            issues.append(("P1" if ends else "P2", "implicit_falloff", dead_ends[0], f"{len(dead_ends)} non-end nodes fall off without reaching an end node: {dead_ends[:10]}"))

        if ends:
            rev = defaultdict(set)
            for u, vs in adj.items():
                for v in vs:
                    rev[v].add(u)
            can_end = set(ends)
            rq = deque(ends)
            while rq:
                u = rq.popleft()
                for p in rev.get(u, []):
                    if p not in can_end:
                        can_end.add(p)
                        rq.append(p)
            trapped = [n["id"] for n in nodes if n["id"] in visited and n["id"] not in can_end]
            if trapped:
                issues.append(("P1", "cannot_reach_end", trapped[0], f"{len(trapped)} reachable nodes cannot reach any end node: {trapped[:10]}"))

    return issues


def main():
    parser = argparse.ArgumentParser(description="Structural & semantic linter for Flow Builder flow/2 files")
    parser.add_argument("src_root", nargs="?", default="flows")
    parser.add_argument("--out", default="")
    parser.add_argument("--fail-on-p1", action="store_true")
    parser.add_argument("--fail-on-p2", action="store_true")
    args = parser.parse_args()

    files, distinct_flows, standalone_by_name, pure_bundles, all_flow_names = load_corpus(args.src_root)

    bundle_diffs = []
    for brel, bflows in sorted(pure_bundles.items()):
        for bfl in bflows:
            bname = bfl.get("name")
            if bname not in standalone_by_name:
                bundle_diffs.append((brel, bname, "NOT FOUND as standalone"))
            else:
                srel, sfl = standalone_by_name[bname]
                if json.dumps(bfl, sort_keys=True) != json.dumps(sfl, sort_keys=True):
                    bundle_diffs.append((brel, bname, f"DIFFERS from {srel}"))

    report = {
        "file_count": len(files),
        "distinct_flow_count": len(distinct_flows),
        "pure_bundle_count": len(pure_bundles),
        "total_distinct_nodes": sum(len(fl.get("nodes", [])) for _, _, fl in distinct_flows),
        "bundle_diffs": bundle_diffs,
        "flows": {},
    }

    p1_total = p2_total = p3_total = 0
    ranked = []
    for key, rel, fl in distinct_flows:
        iss = check_flow(key, fl, all_flow_names)
        p1 = sum(1 for s, _, _, _ in iss if s == "P1")
        p2 = sum(1 for s, _, _, _ in iss if s == "P2")
        p3 = sum(1 for s, _, _, _ in iss if s == "P3")
        p1_total += p1; p2_total += p2; p3_total += p3
        risk_score = p1 * 10 + p2 * 3 + p3
        ranked.append((risk_score, p1, p2, p3, len(fl.get("nodes", [])), key, fl.get("name")))
        report["flows"][key] = {
            "file": rel,
            "name": fl.get("name"),
            "node_count": len(fl.get("nodes", [])),
            "edge_count": len(fl.get("edges", [])),
            "p1": p1, "p2": p2, "p3": p3,
            "risk_score": risk_score,
            "issues": [{"severity": s, "code": c, "node": nid, "detail": d} for s, c, nid, d in iss],
        }

    report["summary"] = {"p1": p1_total, "p2": p2_total, "p3": p3_total}
    if args.out:
        with open(args.out, "w") as f:
            json.dump(report, f, indent=2)

    print(f"Files: {len(files)} | Distinct flows: {len(distinct_flows)} | Pure bundles: {len(pure_bundles)} | Total distinct nodes: {report['total_distinct_nodes']}")
    print(f"Pure bundle diffs: {len(bundle_diffs)}")
    print(f"Structural issues: P1={p1_total}, P2={p2_total}, P3={p3_total}")
    print("\n=== RISK-RANKED FLOWS ===")
    for score, p1, p2, p3, ncnt, key, name in sorted(ranked, key=lambda x: (-x[0], -x[4], x[5])):
        if score > 0:
            print(f"  [risk={score:2d} P1={p1} P2={p2} P3={p3}] {key} ({ncnt}n) :: {name}")
            for it in report["flows"][key]["issues"]:
                print(f"      [{it['severity']}] {it['code']} ({it['node']}): {it['detail']}")
    clean = [x for x in ranked if x[0] == 0]
    print(f"\nClean flows (0 structural issues): {len(clean)}/{len(ranked)}")
    for _, _, _, _, ncnt, key, name in clean:
        print(f"  [CLEAN] {key} ({ncnt}n) :: {name}")

    if args.fail_on_p1 and p1_total > 0:
        sys.exit(1)
    if args.fail_on_p2 and (p1_total > 0 or p2_total > 0):
        sys.exit(1)


if __name__ == "__main__":
    main()
