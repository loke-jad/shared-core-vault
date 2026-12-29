import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const version = process.argv[2] || "v1";
const root = path.resolve("releases", version);
const manifestPath = path.join(root, "manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (entry.name !== "manifest.json") out.push(full);
  }
  return out;
}

const files = {};
for (const file of (await walk(root)).sort()) {
  const rel = path.relative(root, file).split(path.sep).join("/");
  files[rel] = createHash("sha256").update(await readFile(file)).digest("hex");
}
manifest.files = files;
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`Rebuilt ${Object.keys(files).length} hashes for ${version}`);
