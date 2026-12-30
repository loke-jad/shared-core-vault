#!/usr/bin/env python3
"""Stdlib desktop-client demo: sync a release and run a flow against the local mock model."""
from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
import zipfile
from io import BytesIO

BASE = os.environ.get("SCV_BASE", "http://127.0.0.1:3000").rstrip("/")
TOKEN = os.environ.get("SCV_TOKEN", "")


def request(path: str, method: str = "GET", body: dict | None = None, headers: dict | None = None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("Authorization", "Bearer " + TOKEN)
    if body is not None:
        req.add_header("Content-Type", "application/json")
    for key, value in (headers or {}).items():
        req.add_header(key, value)
    try:
        with urllib.request.urlopen(req) as response:
            payload = response.read()
            return response.status, dict(response.headers), payload
    except urllib.error.HTTPError as error:
        return error.code, dict(error.headers), error.read()


def main() -> int:
    if not TOKEN:
        print("SCV_TOKEN is required", file=sys.stderr)
        return 2
    status, _, raw = request("/api/v1/releases")
    if status != 200:
        print(raw.decode(), file=sys.stderr)
        return 1
    releases = json.loads(raw)["items"]
    version = releases[-1]["version"]
    status, headers, raw = request(f"/api/v1/releases/{version}/manifest")
    if status != 200:
        print(raw.decode(), file=sys.stderr)
        return 1
    manifest = json.loads(raw)
    etag = headers.get("ETag") or headers.get("etag")
    status, _, _ = request(f"/api/v1/releases/{version}/manifest", headers={"If-None-Match": etag or ""})
    if status != 304:
        print(f"expected 304 for unchanged manifest, got {status}", file=sys.stderr)
        return 1
    status, _, archive = request(f"/api/v1/releases/{version}/archive")
    if status != 200:
        print("archive download failed", file=sys.stderr)
        return 1
    with zipfile.ZipFile(BytesIO(archive)) as zipped:
        names = zipped.namelist()
    if not any(name.endswith(".flow.json") for name in names):
        print("archive has no flow files", file=sys.stderr)
        return 1
    status, _, raw = request(
        "/api/v1/runs",
        "POST",
        {"note_id": "modern-web-app-design", "goal": "Walk the playbook", "context": "desktop demo"},
    )
    if status != 200:
        print(raw.decode(), file=sys.stderr)
        return 1
    run = json.loads(raw)
    status, _, raw = request(f"/api/v1/runs/{run['id']}/report")
    if status != 200:
        print(raw.decode(), file=sys.stderr)
        return 1
    print(json.dumps({"version": version, "notes": len(manifest["notes"]), "files": len(names), "run": run["id"], "status": run["status"]}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
