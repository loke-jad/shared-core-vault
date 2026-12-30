#!/usr/bin/env python3
"""Check EXPECTED-FLOWS.tsv against the repo and validate every .flow.json."""
from __future__ import annotations

import csv
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXPECTED = ROOT / "EXPECTED-FLOWS.tsv"
VALIDATOR = ROOT / "tools" / "flow-builder" / "validate_flows.py"
SKIP_PARTS = {"node_modules", ".next", ".git", ".pglite"}
EXPECTED_SCRUB = {"obsidian-agentic-second-brain.flow.json"}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def flow_names(path: Path) -> list[str]:
    doc = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(doc, dict) and doc.get("format") == "flow-set/1" and isinstance(doc.get("flows"), list):
        return [str(flow.get("name") or "") for flow in doc["flows"]]
    if isinstance(doc, dict):
        return [str(doc.get("name") or "")]
    return []


def repo_flow_files() -> list[Path]:
    files = []
    for path in ROOT.rglob("*.flow.json"):
        if any(part in SKIP_PARTS for part in path.parts):
            continue
        files.append(path)
    return sorted(files)


def find_named(filename: str) -> list[Path]:
    return [path for path in repo_flow_files() if path.name == filename]


def main() -> int:
    if not EXPECTED.exists():
        print(f"MISSING inventory {EXPECTED}")
        return 1

    rows = list(csv.DictReader(EXPECTED.open(encoding="utf-8"), delimiter="\t"))
    print(f"Inventory: {len(rows)} expected flow files")
    print("status\tfile\tname\thash\tpaths")
    missing = 0
    unexpected_mismatch = 0
    name_mismatch = 0

    for row in rows:
        filename = row["file"]
        expected_hash = row["sha256"]
        expected_name = row["name"]
        found = find_named(filename)
        if not found:
            print(f"MISSING\t{filename}\t{expected_name}\t-\t-")
            missing += 1
            continue

        hashes = {sha256(path) for path in found}
        names = set()
        for path in found:
            names.update(flow_names(path))
        name_ok = True
        if expected_name and expected_name != "None":
            name_ok = expected_name in names
            if not name_ok:
                name_mismatch += 1

        if expected_hash in hashes:
            hash_status = "HASH_MATCH"
        elif filename in EXPECTED_SCRUB:
            hash_status = "EXPECTED_SCRUB"
        else:
            hash_status = "HASH_MISMATCH"
            unexpected_mismatch += 1

        status = "PRESENT" if name_ok else "NAME_MISMATCH"
        paths = ",".join(str(path.relative_to(ROOT)) for path in found)
        print(f"{status}/{hash_status}\t{filename}\t{expected_name}\t{','.join(sorted(hashes))}\t{paths}")

    flow_files = repo_flow_files()
    print(f"\nValidating {len(flow_files)} .flow.json files with {VALIDATOR.relative_to(ROOT)}")
    result = subprocess.run(
        [sys.executable, str(VALIDATOR), *[str(path) for path in flow_files]],
        cwd=ROOT,
        text=True,
        capture_output=True,
    )
    sys.stdout.write(result.stdout)
    sys.stderr.write(result.stderr)

    print(
        f"\nSummary: expected={len(rows)} missing={missing} name_mismatch={name_mismatch} "
        f"unexpected_hash_mismatch={unexpected_mismatch} validator={'PASS' if result.returncode == 0 else 'FAIL'}"
    )
    if missing or name_mismatch or result.returncode != 0:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
