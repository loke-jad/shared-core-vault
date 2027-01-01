import hashlib, io, json, os, re, shutil, tempfile, threading, unittest, zipfile
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from server import ROOT, Store, make_server

class PrototypeTests(unittest.TestCase):
 def setUp(self):
  self.tmp = tempfile.TemporaryDirectory()
  self.base = Path(self.tmp.name)
  self.release = self.base / "v1"
  shutil.copytree(ROOT / "releases/v1", self.release)
  self.state = self.base / "state"
  self.store = Store(self.release, self.state)
  self.a = self.store.add_user("alice")
  self.b = self.store.add_user("bob")
  self.http = make_server(self.store, 0)
  self.thread = threading.Thread(target=self.http.serve_forever, daemon=True)
  self.thread.start()

 def tearDown(self):
  self.http.shutdown()
  self.http.server_close()
  self.thread.join()
  self.tmp.cleanup()

 def call(self, method, path, token=None, data=None):
  headers = {"Authorization": "Bearer " + token} if token else {}
  body = json.dumps(data).encode() if data is not None else None
  req = Request(f"http://127.0.0.1:{self.http.server_port}" + path, data=body, headers=headers, method=method)
  try:
   with urlopen(req) as r:
    raw = r.read()
    return r.status, raw if path == "/export" else json.loads(raw)
  except HTTPError as e:
   return e.code, json.loads(e.read())

 def test_auth(self):
  self.assertEqual(self.call("GET", "/notes")[0], 401)
  self.assertEqual(self.call("GET", "/export", "wrong")[0], 401)

 def test_core_and_links(self):
  status, notes = self.call("GET", "/notes", self.a)
  self.assertEqual(status, 200)
  self.assertEqual(len(notes["core"]), 12)
  source = Path(os.environ["PLAYBOOK_SOURCE"]) if os.environ.get("PLAYBOOK_SOURCE") else None
  for n in notes["core"]:
   code, flow = self.call("GET", "/flow?" + urlencode({"id": n["id"]}), self.a)
   self.assertEqual(code, 200)
   self.assertEqual(flow["name"], n["title"])
   if source is not None and source.exists():
    originals = list(source.rglob(n["id"] + ".flow.json"))
    self.assertTrue(originals)
    self.assertTrue(any(p.read_bytes() == self.store.files[n["flow"]] for p in originals))
  for name, data in self.store.files.items():
   if name.endswith(".md") and not name.startswith("Core/"):
    self.check_links(data.decode())
  self.check_links(self.store.text("Home.md"))
  for n in notes["core"]:
   text = self.store.text(n["path"])
   self.check_links(text.rsplit("## Related playbooks", 1)[1])
  self.assertEqual(self.call("GET", "/note?" + urlencode({"id": "../../manifest.json"}), self.a)[0], 404)

 def check_links(self, text):
  for target in re.findall(r"\[\[([^\]|]+)(?:\|[^\]]*)?\]\]", text):
   self.assertIn(target + ".md", self.store.files)

 def test_isolation_and_exports(self):
  before = dict(self.store.files)
  code, note = self.call("POST", "/personal", self.a, {"kind": "note", "title": "Private", "body": "aliceonlyword"})
  self.assertEqual(code, 200)
  code, ann = self.call("POST", "/personal", self.a, {"kind": "annotation", "target": "app-release", "body": "aliceonlyword supabase"})
  self.assertEqual(code, 200)
  path = "/note?" + urlencode({"layer": "personal", "id": note["id"]})
  self.assertEqual(self.call("GET", path, self.a)[0], 200)
  self.assertEqual(self.call("GET", path, self.b)[0], 404)
  self.assertEqual(self.call("DELETE", "/personal?" + urlencode({"id": note["id"]}), self.b)[0], 404)
  self.assertEqual(len(self.call("GET", "/search?q=aliceonlyword", self.a)[1]["results"]), 2)
  self.assertEqual(self.call("GET", "/search?q=aliceonlyword", self.b)[1]["results"], [])
  self.assertEqual(self.call("GET", "/note?id=app-release", self.b)[1]["annotations"], [])
  self.assertEqual(self.call("GET", "/notes", self.b)[1]["personal"], [])
  for token, expected in ((self.a, True), (self.b, False)):
   code, raw = self.call("GET", "/export", token)
   self.assertEqual(code, 200)
   with zipfile.ZipFile(io.BytesIO(raw)) as z:
    content = b"\n".join(z.read(n) for n in z.namelist())
    self.assertEqual(b"aliceonlyword" in content, expected)
  self.assertEqual(self.call("POST", "/personal", self.b, {"kind": "note", "title": "x", "body": "y", "user": "alice"})[0], 400)
  self.assertEqual(before, self.store.files)
  Store(self.release, self.state) # verifies disk hashes
  layers = {r["layer"] for r in self.call("GET", "/search?q=supabase", self.a)[1]["results"]}
  self.assertEqual(layers, {"core", "personal"})
  self.assertEqual(self.call("GET", "/search?" + urlencode({"q": '" OR * ( )'}), self.a)[0], 200)
  self.assertEqual(self.call("DELETE", "/personal?" + urlencode({"id": note["id"]}), self.a)[0], 200)
  self.assertEqual(self.call("GET", path, self.a)[0], 404)

 def test_core_updates(self):
  _, ann = self.call("POST", "/personal", self.a, {"kind": "annotation", "target": "app-release", "body": "Keep this"})
  self.assertEqual(ann["review"], "unchanged")
  v2 = self.base / "v2"
  shutil.copytree(self.release, v2)
  m = json.loads((v2 / "manifest.json").read_text())
  p = m["notes"]["app-release"]["path"]
  with (v2 / p).open("a") as f:
   f.write("\nUpdated in v2.\n")
  with self.assertRaises(ValueError):
   Store(v2, self.state)
  m["files"][p] = hashlib.sha256((v2 / p).read_bytes()).hexdigest()
  m["version"] = "v2"
  (v2 / "manifest.json").write_text(json.dumps(m))
  updated = Store(v2, self.state)
  a = updated.read("alice", "personal", ann["id"])
  self.assertEqual(a["review"], "changed")
  self.assertEqual(a["body"], "Keep this")
  del m["notes"]["app-release"]
  (v2 / "manifest.json").write_text(json.dumps(m))
  removed = Store(v2, self.state)
  self.assertEqual(removed.read("alice", "personal", ann["id"])["review"], "missing")
  with zipfile.ZipFile(io.BytesIO(removed.export("alice"))) as z:
   self.assertIn(b"Keep this", b"\n".join(z.read(n) for n in z.namelist()))

if __name__ == "__main__":
 unittest.main(verbosity=2)
