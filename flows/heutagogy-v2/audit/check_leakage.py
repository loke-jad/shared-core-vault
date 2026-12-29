#!/usr/bin/env python3
"""Zero-leakage audit of the v2 drafts against the 36 held-out EVAL_TASKS.

EVAL_TASKS is read ONLY by this script, and only after the manuals and flows were drafted.

Checks, per draft file:
  1. exact overlap: eval task ids, eval titles, and verbatim spans of >= 40 normalized
     characters shared with an eval prompt, reference solution or verifier (found with a
     40-char window index, so it is fast and exact for spans of that length);
  2. word n-grams: shared 5-grams and 6-grams, plus 8-gram Jaccard (design threshold 0.05);
  3. code: identifiers, function names and constants taken ONLY from code, meaning
     backtick spans, fenced blocks, tokens that look like code (snake_case, calls,
     dotted calls, ALL_CAPS, flags, paths), and function definitions in eval solutions.
     Ordinary English prose words are not compared. For Python, normalized AST
     statement-shape comparison of code fragments.

Every hit is listed with a review note. Exit code 1 if any hit is not reviewed as generic.

Usage: python3 check_leakage.py [--json out.json] [--report leakage-audit.md]
"""
from __future__ import annotations
import ast, inspect, json, re, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent / "work" / "02-pte-tuning"
sys.path.insert(0, str(REPO))
import multidomain_bench_data as mdb  # noqa: E402  (EVAL_TASKS read only in this audit)

BT = chr(96)
FENCE = BT * 3
WORD = re.compile(r"[a-z0-9_]+")
SPAN = 40

# Language keywords, builtins and standard-library names. A generic manual must be able
# to name these; they are not task content.
GENERIC_CODE = set("""
print len range int str float bool list dict set tuple sorted sort key keys items values get append extend insert pop
join split strip lstrip rstrip replace startswith endswith lower upper casefold find count partition rpartition index
enumerate zip map filter sum min max abs round isinstance type repr format open read readline readlines write
close input ord chr hex bin oct divmod pow reversed next iter hasattr getattr setattr delattr hash super property
staticmethod classmethod object exception valueerror typeerror keyerror indexerror attributeerror nameerror
runtimeerror stopiteration zerodivisionerror assertionerror importerror oserror unboundlocalerror syntaxerror
self none true false lambda yield import try except finally raise assert def class global nonlocal del elif while
json math functools itertools collections heapq bisect decimal fractions string random datetime copy re
cmp_to_key defaultdict counter deque namedtuple fraction findall finditer sub fullmatch match search
compile group groups escape
console log warn require module exports process argv const let var function new typeof instanceof null undefined
array object weakmap weakset symbol bigint promise date regexp push shift unshift slice splice concat includes
indexof foreach every some reverse entries assign fromentries hasown isarray isnan isinteger parse parseint
parsefloat stringify trim trimstart trimend tolowercase touppercase padstart padend repeat replaceall charat
charcodeat codepointat fromcharcode substring substr localecompare normalize decodeuricomponent
encodeuricomponent decodeuri encodeuri delete clear add referenceerror rangeerror error deepstrictequal
strictequal equal throws doesnotthrow
char long short unsigned signed void size_t int64_t int32_t uint32_t uint8_t printf sprintf snprintf fprintf
malloc calloc realloc free memcpy memmove memset strlen strcpy strncpy strcat strncat strcmp strncmp strchr
strstr strtok strtok_r strdup strtol strtoul strtod atoi atol isdigit isalpha isalnum isspace isupper islower
toupper tolower errno erange eof stdin stdout stderr abort include define ifdef ifndef endif sizeof struct
typedef enum union static extern volatile posix_c_source default_source gnu_source limits int_max int_min
switch goto gcc stdio stdlib stdbool stddef ctype
echo test unset typeset source trap then elif fi until done esac select grep sed awk cut uniq head tail wc
xargs cat mkdir touch chmod bash pipefail errexit nounset nullglob lastpipe ifs read
yaml jq curl systemctl journalctl nginx
""".split())


def norm_words(s):
    return WORD.findall(s.lower())


def ngrams(ws, n):
    return {tuple(ws[i:i + n]) for i in range(len(ws) - n + 1)}


def norm_text(s):
    return " ".join(s.lower().split())


def eval_corpus():
    items = []
    for t in mdb.EVAL_TASKS:
        ver = t.get("verifier")
        try:
            vsrc = inspect.getsource(ver) if callable(ver) else ""
        except Exception:
            vsrc = ""
        cells = []
        if callable(ver) and getattr(ver, "__closure__", None):
            for c in ver.__closure__:
                try:
                    v = c.cell_contents
                except ValueError:
                    continue
                if isinstance(v, str):
                    cells.append(v)
                elif callable(v):
                    try:
                        cells.append(inspect.getsource(v))
                    except Exception:
                        pass
        items.append({"id": t["id"], "domain": t.get("domain", ""), "title": t.get("title", ""),
                      "prompt": t.get("prompt", ""), "ref_solution": t.get("ref_solution", ""),
                      "verifier": vsrc + "\n" + "\n".join(cells)})
    return items


CODE_TOKEN = re.compile(
    r"\b[A-Za-z_][A-Za-z0-9]*_[A-Za-z0-9_]*\b"          # snake_case
    r"|\b[A-Za-z_$][\w$]*(?=\()"                       # call: name(
    r"|\b[A-Z][A-Z0-9_]{2,}\b"                            # ALL_CAPS
    r"|(?<!\w)--?[A-Za-z][\w-]*"                          # flags
    r"|\b[A-Za-z_$][\w$]*\.[A-Za-z_$][\w$]*\b"            # dotted
    r"|\b[a-z]+[A-Z][A-Za-z0-9]*\b"                       # camelCase
)
DEF_RE = re.compile(r"\b(?:def|function)\s+([A-Za-z_$][\w$]*)|\b[A-Za-z_][\w\s\*]*?\b([A-Za-z_]\w*)\s*\([^;{}]*\)\s*\{")


def code_regions(text, is_code_file=False):
    regions = []
    regions += re.findall(re.escape(FENCE) + r"[a-z]*\n(.*?)" + re.escape(FENCE), text, flags=re.S)
    regions += re.findall(re.escape(BT) + r"([^" + re.escape(BT) + r"\n]+)" + re.escape(BT), text)
    return regions


CARD_PREFIXES = {"python", "javascript", "bash", "sysadmin", "logic", "extrapolation",
                  "organization", "sports_betting", "coding"}
LABEL = re.compile(r"^[a-z_]+(?:[./][a-z_]+)+$")  # card ids / domain keys such as python.sort


def _looks_like_code(span):
    s = span.strip()
    if not s or LABEL.match(s):
        return False
    if re.search(r"[(){}\[\];=<>|&$*]|--|^#|\s-\w", s):
        return True
    if re.search(r"\b[a-z]+_[a-z0-9_]+\b", s):
        return True
    return bool(re.fullmatch(r"[A-Za-z_][A-Za-z0-9_.]*", s)) and ("_" in s or s.isupper() or "(" in s)


# Words that manuals and prompts set in capitals only for emphasis, plus protocol and
# command-flag names. They are prose or standard vocabulary, not task-specific identifiers.
EMPHASIS_OR_PROTOCOL = {
    "only", "pass", "off", "first", "last", "nul", "api", "http", "https", "sha", "json",
    "name", "size", "type", "dag",
}


def code_identifiers(text):
    """Identifiers that appear as code, never ordinary prose words.

    Code means: snake_case names, names written as calls name(...), ALL_CAPS names,
    flags, dotted member access, camelCase, and words inside backtick spans that
    themselves look like code. Card-id labels and plain prose inside backticks are skipped.
    """
    ids = set()

    def add(tok):
        tok = tok.lstrip("-").lower()
        if LABEL.match(tok) or tok in CARD_PREFIXES:
            return  # manual card ids and domain keys are labels, not code
        if len(tok) >= 3:
            ids.add(tok)
        if "." in tok:
            for part in tok.split("."):
                if len(part) >= 3 and part not in CARD_PREFIXES:
                    ids.add(part)

    for m in CODE_TOKEN.finditer(text):
        add(m.group(0))
    for reg in code_regions(text):
        if not _looks_like_code(reg):
            continue
        for m in CODE_TOKEN.finditer(reg):
            add(m.group(0))
        for w in re.findall(r"[A-Za-z_][A-Za-z0-9_]*", reg):
            if "_" in w or (w.isupper() and len(w) >= 3):
                ids.add(w.lower())
    return ids


def defined_functions(code):
    out = set()
    for m in DEF_RE.finditer(code):
        n = m.group(1) or m.group(2)
        if n:
            out.add(n.lower())
    return out


def constants(text):
    out = set()
    for m in re.finditer(r"(?<![\w.])-?\d+(?:\.\d+)?(?![\w.])", text):
        v = m.group(0)
        if len(v.lstrip("-").replace(".", "")) >= 3:
            out.add(v)
    for m in re.finditer(r"['\"]([^'\"\n]{6,})['\"]", text):
        lit = m.group(1).strip()
        if len(lit.split()) >= 2 or re.search(r"[^A-Za-z0-9_ ]", lit):
            out.add(lit.lower())
    return out


def py_ast_shapes(code):
    shapes = set()
    blocks = re.findall(re.escape(FENCE) + r"(?:python|py)?\n(.*?)" + re.escape(FENCE), code, flags=re.S)
    if not blocks and re.search(r"^\s*def\s+\w+", code, flags=re.M):
        blocks = [code]
    for b in blocks:
        try:
            tree = ast.parse(b)
        except SyntaxError:
            continue
        for fn in ast.walk(tree):
            if isinstance(fn, (ast.FunctionDef, ast.AsyncFunctionDef)):
                seq = [type(x).__name__ for x in ast.walk(fn) if isinstance(x, ast.stmt)]
                if len(seq) >= 4:
                    shapes.add(">".join(seq))
    return shapes


def strings_of(path):
    raw = path.read_text(encoding="utf-8")
    extra = []
    if path.suffix == ".json":
        def walk(o):
            if isinstance(o, str):
                extra.append(o)
            elif isinstance(o, dict):
                for v in o.values():
                    walk(v)
            elif isinstance(o, list):
                for v in o:
                    walk(v)
        walk(json.loads(raw))
    return raw + "\n" + "\n".join(extra)


def targets():
    m = HERE / "manuals"
    return (sorted(m.glob("*.md")) + sorted(x for x in m.glob("*.json") if not x.name.endswith(".flow.json")) + sorted(m.glob("*.flow.json"))
            + sorted(HERE.glob("*.flow.json")) + sorted(HERE.glob("heutagogy-v2-loop.md")))


# Review notes for hits that are generic vocabulary, decided by inspecting each hit.
REVIEWED_GENERIC = {
    ("shared_5gram", "while ifs read r line"):
        "Standard bash idiom for reading a file line by line (Bash manual: read). It is generic syntax, not task wording.",
    ("shared_constant", "2147483647"): "INT_MAX from limits.h, a language constant.",
    ("shared_constant", "-2147483648"): "INT_MIN from limits.h, a language constant.",
    ("shared_constant", "256"): "A common byte/size number; not task-specific content.",
    ("shared_constant", "500"): "A size/limit number used generically (also the manual token cap); not task-specific content.",
    ("shared_constant", "120"): "A number used generically; not task-specific content.",
    ("shared_constant", "100"): "A number used generically; not task-specific content.",
    ("shared_constant", "dead-letter"): "General messaging vocabulary (dead-letter queue), not task wording.",
    ("shared_constant", "dual-write"): "General migration vocabulary, not task wording.",
    ("shared_code_identifier", "lc_all"):
        "LC_ALL=C is the standard locale setting for byte-order sorting (coreutils convention). The manual mentions it once as general output hygiene; it is not task wording.",
    ("shared_constant", "expected json object"): "A generic validation phrase in an output-format row, not task wording.",
}


def audit_file(path, evals, span_index):
    text = strings_of(path)
    nt = norm_text(text)
    ws = norm_words(text)
    g5, g6, g8 = ngrams(ws, 5), ngrams(ws, 6), ngrams(ws, 8)
    ids = code_identifiers(text)
    consts = constants(text)
    shapes = py_ast_shapes(text)
    hits = []

    # verbatim spans via window index
    seen_span = set()
    for i in range(max(0, len(nt) - SPAN + 1)):
        w = nt[i:i + SPAN]
        for eid, fld in span_index.get(w, ()):
            if (eid, fld) not in seen_span:
                seen_span.add((eid, fld))
                hits.append({"eval": eid, "kind": "verbatim_span_" + fld, "detail": w})

    for e in evals:
        if re.search(r"(?<![\w])" + re.escape(e["id"]) + r"(?![\w])", text):
            hits.append({"eval": e["id"], "kind": "eval_id", "detail": e["id"]})
        title = norm_text(e["title"])
        if len(title) >= 8 and title in nt:
            hits.append({"eval": e["id"], "kind": "eval_title", "detail": e["title"]})
        joined = "\n".join([e["prompt"], e["ref_solution"], e["verifier"], e["title"]])
        ew = norm_words(joined)
        for n, g in ((5, g5), (6, g6)):
            for s in sorted(g & ngrams(ew, n)):
                hits.append({"eval": e["id"], "kind": f"shared_{n}gram", "detail": " ".join(s)})
        e8 = ngrams(ew, 8)
        if g8 and e8:
            j = len(g8 & e8) / len(g8 | e8)
            if j >= 0.05:
                hits.append({"eval": e["id"], "kind": "8gram_jaccard", "detail": round(j, 4)})
        eids = code_identifiers(joined) | defined_functions(e["ref_solution"]) | defined_functions(e["verifier"])
        for x in sorted(ids & eids):
            if x in GENERIC_CODE or x in EMPHASIS_OR_PROTOCOL or x.isdigit():
                continue
            hits.append({"eval": e["id"], "kind": "shared_code_identifier", "detail": x})
        for c in sorted(consts & constants(joined)):
            hits.append({"eval": e["id"], "kind": "shared_constant", "detail": c})
        if shapes:
            esh = py_ast_shapes(e["ref_solution"]) | py_ast_shapes(e["verifier"])
            for s in sorted(shapes & esh):
                hits.append({"eval": e["id"], "kind": "python_ast_shape", "detail": s[:160]})
    for h in hits:
        note = REVIEWED_GENERIC.get((h["kind"], str(h["detail"])))
        h["review"] = "generic: " + note if note else "NEEDS REVIEW"
    return {"file": str(path.relative_to(HERE)), "hits": hits}


def build_span_index(evals):
    idx = {}
    for e in evals:
        for fld in ("prompt", "ref_solution", "verifier", "title"):
            t = norm_text(e[fld])
            for i in range(max(0, len(t) - SPAN + 1)):
                idx.setdefault(t[i:i + SPAN], set()).add((e["id"], fld))
    return idx


def main():
    t0 = time.time()
    evals = eval_corpus()
    idx = build_span_index(evals)
    results = [audit_file(p, evals, idx) for p in targets()]
    unresolved = [(r["file"], h) for r in results for h in r["hits"] if h["review"] == "NEEDS REVIEW"]
    out = {"n_eval_tasks": len(evals), "files": results, "unresolved": len(unresolved),
           "seconds": round(time.time() - t0, 2)}
    if "--json" in sys.argv:
        Path(sys.argv[sys.argv.index("--json") + 1]).write_text(json.dumps(out, indent=2) + "\n")
    for r in results:
        print(f"{r['file']}: {len(r['hits'])} hits")
        seen = set()
        for h in r["hits"]:
            k = (h["eval"], h["kind"], str(h["detail"]))
            if k in seen:
                continue
            seen.add(k)
            print(f"    {h['eval']:8s} {h['kind']:24s} {h['detail']}  [{h['review'][:8]}]")
    print(f"eval tasks: {len(evals)}; files: {len(results)}; unresolved hits: {len(unresolved)}; {out['seconds']}s")
    sys.exit(1 if unresolved else 0)


if __name__ == "__main__":
    main()
