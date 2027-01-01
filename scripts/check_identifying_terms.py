#!/usr/bin/env python3
"""Fail if identifying terms reappear in the current tree.

The denylist comes from IDENTIFYING_DENYLIST (comma or newline separated) when
that environment variable or CI secret is set. When it is unset, the checker
compares word tokens against salted hashes in identifying_term_hashes.json so
the plaintext terms are not stored in the repository.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HASH_FILE = Path(__file__).resolve().parent / "identifying_term_hashes.json"
SKIP_DIRS = {".git", "node_modules", ".next", "coverage", ".pglite"}
SKIP_FILES = {
    "scripts/check_identifying_terms.py",
    "scripts/identifying_term_hashes.json",
}
SKIP_SUFFIXES = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".woff", ".woff2", ".ico"}
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
IP_RE = re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")
ABS_PATH_RE = re.compile(r"(?:/workspace/|/home/box\b)")
TOKEN_RE = re.compile(r"[A-Za-z0-9_./-]+")
ALLOWED_EMAIL_SUFFIXES = ("@example.com",)
ALLOWED_IPS = {"127.0.0.1", "0.0.0.0"}


def load_hash_config():
    data = json.loads(HASH_FILE.read_text(encoding="utf-8"))
    return data["salt"], set(data["hashes"])


def digest(salt: str, term: str) -> str:
    return hashlib.sha256(f"{salt}\n{term.lower()}".encode("utf-8")).hexdigest()


def env_terms() -> list[str]:
    raw = os.environ.get("IDENTIFYING_DENYLIST", "").strip()
    if not raw:
        return []
    parts = re.split(r"[\n,]+", raw)
    return [p.strip() for p in parts if p.strip()]


def iter_files():
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            path = Path(dirpath) / name
            if path.suffix.lower() in SKIP_SUFFIXES:
                continue
            if str(path.relative_to(ROOT)) in SKIP_FILES:
                continue
            yield path


def scan_text(rel: str, text: str, terms: list[str], salt: str, hashes: set[str]) -> list[str]:
    hits = []
    low = text.lower()
    if terms:
        for term in terms:
            if term.lower() in low:
                hits.append(f"{rel}: denylist term matched")
    else:
        for token in TOKEN_RE.findall(text):
            pieces = re.split(r"[./_-]+", token)
            candidates = {token.lower(), *(p.lower() for p in pieces if p)}
            # also check adjacent two-word phrases later
            for cand in candidates:
                if digest(salt, cand) in hashes:
                    hits.append(f"{rel}: hashed identifying term matched")
                    break
        # multi-word phrases from the hashed denylist
        words = re.findall(r"[A-Za-z0-9]+", text.lower())
        for i in range(len(words) - 1):
            phrase = f"{words[i]} {words[i+1]}"
            if digest(salt, phrase) in hashes:
                hits.append(f"{rel}: hashed identifying phrase matched")
    for email in EMAIL_RE.findall(text):
        if not email.lower().endswith(ALLOWED_EMAIL_SUFFIXES):
            hits.append(f"{rel}: email address {email}")
    for ip in IP_RE.findall(text):
        if ip not in ALLOWED_IPS and not rel.startswith("public/"):
            hits.append(f"{rel}: IP address {ip}")
    if ABS_PATH_RE.search(text):
        hits.append(f"{rel}: absolute internal path")
    return hits


def main() -> int:
    salt, hashes = load_hash_config()
    terms = env_terms()
    findings = []
    for path in iter_files():
        rel = str(path.relative_to(ROOT))
        if terms:
            for term in terms:
                if term.lower() in rel.lower():
                    findings.append(f"{rel}: denylist term matched in path")
        else:
            for part in re.split(r"[/._-]+", rel):
                if part and digest(salt, part) in hashes:
                    findings.append(f"{rel}: hashed identifying term matched in path")
        try:
            text = path.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue
        findings.extend(scan_text(rel, text, terms, salt, hashes))
    # de-dupe while preserving order
    seen = set()
    uniq = []
    for item in findings:
        if item not in seen:
            seen.add(item)
            uniq.append(item)
    if uniq:
        print("Identifying terms found:")
        for item in uniq:
            print(f"  {item}")
        return 1
    mode = "environment denylist" if terms else "salted hashes"
    print(f"Identifying-term check passed ({mode}).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
