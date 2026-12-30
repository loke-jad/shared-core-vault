#!/usr/bin/env python3
"""Build flow/2 JSON from a flat outline module (flow1_web, flow2_translate, ...).

Outline rows are written in document order. A row inside a decision or parallel lane ends with
(container_tag, branch_index); the tag is bound to the nearest preceding decision/parallel.
"""
import importlib, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from flowgen import Flow, mermaid, step_table, links_in


def nest(rows):
    root = []
    containers = {}   # tag -> list of branch lists
    stack = []        # (tag, container_lists)
    last_container = None
    for row in rows:
        row = list(row)
        target = root
        if len(row) >= 2 and isinstance(row[-1], int) and isinstance(row[-2], str) and row[0] != "wait":
            tag, b = row[-2], row[-1]
            row = row[:-2]
            target = containers[tag][b]
        item = tuple(row)
        if row[0] in ("decision", "parallel"):
            labels = row[3]
            lanes = [[] for _ in labels]
            target.append((row[0], row[1], row[2], [(labels[j], lanes[j]) for j in range(len(labels))]))
            # bind: a tag names the most recent container; tags may be reused later
            last_container = lanes
            containers["__last__"] = lanes
            item = None
        else:
            target.append(item)
        # record tag binding lazily: handled below
    return root


def nest2(rows):
    root = []
    tagmap = {}
    pending_tag_owner = None
    # tags are declared implicitly: the container immediately preceding the first row that uses the tag
    last_container_lanes = None
    for row in rows:
        row = list(row)
        target = root
        if len(row) >= 2 and isinstance(row[-1], int) and isinstance(row[-2], str) and row[0] != "wait":
            tag, b = row[-2], row[-1]
            row = row[:-2]
            if tag not in tagmap:
                assert last_container_lanes is not None, f"tag {tag} used before any container"
                tagmap[tag] = last_container_lanes
            target = tagmap[tag][b]
        if row[0] in ("decision", "parallel"):
            labels = row[3]
            lanes = [[] for _ in labels]
            target.append((row[0], row[1], row[2], [(labels[j], lanes[j]) for j in range(len(labels))]))
            last_container_lanes = lanes
            # a new container invalidates older bindings of tags reused later; tags are unique per container in practice
        else:
            target.append(tuple(row))
    return root


if __name__ == "__main__":
    mod = importlib.import_module(sys.argv[1])
    f = Flow(mod.NAME, nest2(mod.OUTLINE))
    Path(sys.argv[2]).write_text(json.dumps(f.json(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(len(f.nodes), "nodes", len(f.edges), "edges", "max text", max(len(n["text"]) for n in f.nodes))
