#!/usr/bin/env python3
"""Local prototype: shared read-only core plus separate per-user overlays."""
import argparse, contextlib, hashlib, io, json, os, re, secrets, sqlite3, threading, uuid, zipfile
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent

def digest(data):
 return hashlib.sha256(data).hexdigest()

class Error(Exception):
 def __init__(self, status, message):
  self.status, self.message = status, message

def require_text(value, name, limit):
 if not isinstance(value, str) or not value.strip() or len(value) > limit:
  raise Error(400, f"{name} must be nonempty text of at most {limit} characters")
 return value

class Store:
 def __init__(self, release, state):
  self.release, self.state = Path(release), Path(state)
  self.state.mkdir(parents=True, exist_ok=True)
  os.chmod(self.state, 0o700)
  self.lock = threading.RLock()
  self.manifest = json.loads((self.release / "manifest.json").read_text())
  # Serve an in-memory snapshot of verified bytes.
  self.files = {}
  for name, expected in self.manifest["files"].items():
   p = (self.release / name).resolve()
   if not p.is_relative_to(self.release.resolve()):
    raise ValueError("Invalid release path")
   data = p.read_bytes()
   if digest(data) != expected:
    raise ValueError(f"Core release changed: {name}")
   self.files[name] = data
  self.shared = sqlite3.connect(":memory:", check_same_thread=False)
  self.shared.execute("CREATE VIRTUAL TABLE search USING fts5(id UNINDEXED, title, body)")
  for slug, n in self.manifest["notes"].items():
   self.shared.execute("INSERT INTO search VALUES (?,?,?)", (slug, n["title"], self.text(n["path"])))
  self.shared.commit()

 def text(self, name):
  return self.files[name].decode("utf-8")

 def users_file(self):
  return self.state / "users.json"

 def users(self):
  p = self.users_file()
  return json.loads(p.read_text()) if p.exists() else {}

 def add_user(self, user):
  if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,63}", user):
   raise Error(400, "Invalid user name")
  with self.lock:
   users = self.users()
   if user in users.values():
    raise Error(409, "User already exists")
   token = secrets.token_urlsafe(32)
   users[digest(token.encode())] = user
   with self.db(user, create=True):
    pass
   tmp = self.state / "users.json.tmp"
   fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
   with os.fdopen(fd, "w") as f:
    json.dump(users, f, indent=2)
   os.replace(tmp, self.users_file())
   return token

 def authenticate(self, header):
  if not header or not header.startswith("Bearer "):
   raise Error(401, "Bearer token required")
  user = self.users().get(digest(header[7:].encode()))
  if not user:
   raise Error(401, "Invalid token")
  return user

 @contextlib.contextmanager
 def db(self, user, create=False):
  if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,63}", user):
   raise Error(400, "Invalid user name")
  path = self.state / f"user-{user}.sqlite"
  if not create and not path.exists():
   raise Error(500, "User store missing")
  con = sqlite3.connect(path)
  os.chmod(path, 0o600)
  con.row_factory = sqlite3.Row
  try:
   if create:
    con.execute("""CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY, kind TEXT NOT NULL, target TEXT,
      title TEXT NOT NULL, body TEXT NOT NULL, base_hash TEXT,
      base_version TEXT NOT NULL, created TEXT NOT NULL)""")
   with con:
    yield con
  finally:
   con.close()

 def entries(self, user):
  with self.db(user) as con:
   return [dict(r) for r in con.execute("SELECT * FROM entries ORDER BY created, id")]

 def annotation(self, e):
  target = self.manifest["notes"].get(e["target"])
  result = dict(e)
  if not target:
   result["review"] = "missing"
  elif self.manifest["files"][target["path"]] != e["base_hash"]:
   result["review"] = "changed"
  else:
   result["review"] = "unchanged"
  return result

 def list_notes(self, user):
  return {
   "version": self.manifest["version"],
   "core": [{"id": k, **v} for k, v in self.manifest["notes"].items()],
   "personal": [self.annotation(e) if e["kind"] == "annotation" else e for e in self.entries(user)]
  }

 def read(self, user, kind, ident):
  if kind == "core":
   n = self.manifest["notes"].get(ident)
   if not n:
    raise Error(404, "Note not found")
   return {"id": ident, "title": n["title"], "content": self.text(n["path"]),
           "annotations": [self.annotation(e) for e in self.entries(user)
                           if e["kind"] == "annotation" and e["target"] == ident]}
  if kind == "personal":
   for e in self.entries(user):
    if e["id"] == ident:
     return self.annotation(e) if e["kind"] == "annotation" else e
  raise Error(404, "Note not found")

 def create(self, user, data):
  allowed = {"kind", "title", "body", "target"}
  if not isinstance(data, dict) or set(data) - allowed:
   raise Error(400, "Unexpected fields")
  kind = data.get("kind")
  body = require_text(data.get("body"), "body", 50000)
  target = base_hash = None
  if kind == "note":
   if "target" in data:
    raise Error(400, "A personal note cannot have a target")
   title = require_text(data.get("title"), "title", 200)
  elif kind == "annotation":
   target = require_text(data.get("target"), "target", 200)
   n = self.manifest["notes"].get(target)
   if not n:
    raise Error(404, "Core note not found")
   title = "Annotation on " + n["title"]
   base_hash = self.manifest["files"][n["path"]]
  else:
   raise Error(400, "kind must be note or annotation")
  ident = uuid.uuid4().hex
  with self.db(user) as con:
   con.execute("INSERT INTO entries VALUES (?,?,?,?,?,?,?,?)",
               (ident, kind, target, title, body, base_hash, self.manifest["version"],
                datetime.now(timezone.utc).isoformat()))
  return self.read(user, "personal", ident)

 def delete(self, user, ident):
  with self.db(user) as con:
   cur = con.execute("DELETE FROM entries WHERE id=?", (ident,))
   if not cur.rowcount:
    raise Error(404, "Personal entry not found")
  return {"deleted": ident}

 @staticmethod
 def rank(con, query):
  with con:
   return [dict(id=r[0], title=r[1], snippet=r[2]) for r in con.execute(
    "SELECT id,title,snippet(search,2,'[',']',' ... ',18) FROM search "
    "WHERE search MATCH ? ORDER BY bm25(search,0,5,1) LIMIT 30", (query,))]

 def search(self, user, q):
  if len(q) > 500:
   raise Error(400, "Query too long")
  terms = re.findall(r"\w+", q, flags=re.UNICODE)[:20]
  if not terms:
   return {"results": []}
  query = " AND ".join('"' + t + '"' for t in terms)
  with self.lock:
   core = self.rank(self.shared, query)
  own = sqlite3.connect(":memory:")
  try:
   own.execute("CREATE VIRTUAL TABLE search USING fts5(id UNINDEXED,title,body)")
   for e in self.entries(user):
    own.execute("INSERT INTO search VALUES (?,?,?)", (e["id"], e["title"], e["body"]))
   personal = self.rank(own, query)
  finally:
   own.close()
  merged = []
  for kind, rows in (("core", core), ("personal", personal)):
   for i, r in enumerate(rows, 1):
    merged.append(dict(r, layer=kind, score=1 / (60 + i)))
  merged.sort(key=lambda r: (-r["score"], 0 if r["layer"] == "personal" else 1, r["id"]))
  return {"results": merged[:30]}

 def flow(self, ident):
  n = self.manifest["notes"].get(ident)
  if not n:
   raise Error(404, "Flow not found")
  return json.loads(self.text(n["flow"]))

 def export(self, user):
  out = io.BytesIO()
  with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
   for name, data in self.files.items():
    z.writestr(name, data)
   lines = ["# Personal Notes", ""]
   for e in self.entries(user):
    name = f'Personal/{e["id"]}'
    text = "# " + e["title"] + "\n\n"
    if e["kind"] == "annotation":
     a = self.annotation(e)
     n = self.manifest["notes"].get(e["target"])
     if n:
      text += f'[[{n["path"][:-3]}|{n["title"]}]]\n\n'
     else:
      text += f'Original core note: `{e["target"]}`\n\n'
     if a["review"] != "unchanged":
      text += f'> Review needed: the core note is {a["review"]} since {e["base_version"]}.\n\n'
    text += e["body"] + "\n"
    z.writestr(name + ".md", text)
    lines.append("- [[" + name + "|" + e["title"].replace("]", "").replace("[", "").replace("|", " ").replace("\n", " ") + "]]")
   z.writestr("Personal/Index.md", "\n".join(lines) + "\n")
  return out.getvalue()

def make_server(store, port=8765):
 class Handler(BaseHTTPRequestHandler):
  def log_message(self, *args):
   pass

  def send(self, status, value, binary=False):
   data = value if binary else json.dumps(value, ensure_ascii=False).encode()
   self.send_response(status)
   self.send_header("Content-Type", "application/zip" if binary else "application/json; charset=utf-8")
   self.send_header("Content-Length", str(len(data)))
   self.send_header("Cache-Control", "no-store")
   self.send_header("X-Content-Type-Options", "nosniff")
   self.end_headers()
   self.wfile.write(data)

  def handle_request(self):
   try:
    user = store.authenticate(self.headers.get("Authorization"))
    u = urlparse(self.path)
    q = {k: v[0] for k, v in parse_qs(u.query).items()}
    if self.command == "GET":
     if u.path == "/notes":
      result = store.list_notes(user)
     elif u.path == "/note":
      result = store.read(user, q.get("layer", "core"), q.get("id", ""))
     elif u.path == "/search":
      result = store.search(user, q.get("q", ""))
     elif u.path == "/flow":
      result = store.flow(q.get("id", ""))
     elif u.path == "/export":
      self.send(200, store.export(user), binary=True)
      return
     else:
      raise Error(404, "Unknown endpoint")
    elif self.command == "POST" and u.path == "/personal":
     try:
      size = int(self.headers.get("Content-Length", "0"))
     except ValueError:
      raise Error(400, "Invalid content length")
     if size <= 0 or size > 250000:
      raise Error(400, "Invalid request size")
     try:
      data = json.loads(self.rfile.read(size))
     except (ValueError, UnicodeDecodeError):
      raise Error(400, "Invalid JSON")
     result = store.create(user, data)
    elif self.command == "DELETE" and u.path == "/personal":
     result = store.delete(user, q.get("id", ""))
    else:
     raise Error(405, "Method not allowed")
    self.send(200, result)
   except Error as e:
    self.send(e.status, {"error": e.message})

  do_GET = do_POST = do_DELETE = handle_request

 return ThreadingHTTPServer(("127.0.0.1", port), Handler)

if __name__ == "__main__":
 ap = argparse.ArgumentParser()
 ap.add_argument("--release", default=str(ROOT / "releases/v1"))
 ap.add_argument("--state", default=str(ROOT / "state"))
 sub = ap.add_subparsers(dest="cmd", required=True)
 add = sub.add_parser("add-user")
 add.add_argument("user")
 serve = sub.add_parser("serve")
 serve.add_argument("--port", type=int, default=8765)
 a = ap.parse_args()
 s = Store(a.release, a.state)
 if a.cmd == "add-user":
  token = s.add_user(a.user)
  p = s.state / f"token-{a.user}"
  fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
  with os.fdopen(fd, "w") as f:
   f.write(token + "\n")
  print(f"Created user {a.user}. Token saved to {p}")
 else:
  httpd = make_server(s, a.port)
  print(f"Serving on http://127.0.0.1:{httpd.server_port}", flush=True)
  httpd.serve_forever()
