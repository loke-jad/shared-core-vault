import { createHash } from "node:crypto";
import { cp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("releases/v2");
const source = path.resolve("flows");

function scrubCoreText(text) {
  let out = text.replaceAll("\u0000", "\\0");
  const raw = process.env.IDENTIFYING_SCRUB_MAP;
  if (!raw) return out;
  const pairs = JSON.parse(raw);
  if (!Array.isArray(pairs)) {
    throw new Error("IDENTIFYING_SCRUB_MAP must be a JSON array of [from, to] pairs");
  }
  for (const pair of pairs) {
    if (!Array.isArray(pair) || pair.length !== 2) {
      throw new Error("IDENTIFYING_SCRUB_MAP entries must be [from, to] pairs");
    }
    out = out.replaceAll(String(pair[0]), String(pair[1]));
  }
  return out;
}

const additions = [
  {
    id: "heutagogy-v2-loop",
    title: "Heutagogy v2 Closed Loop",
    group: "heutagogy-v2",
    flowSrc: "heutagogy-v2/heutagogy-v2-loop.flow.json",
    pageSrc: "heutagogy-v2/heutagogy-v2-loop.md",
    tags: ["playbook", "heutagogy-v2"],
  },
  ...[
    ["coding-python", "Manual coding/python"],
    ["coding-javascript", "Manual coding/javascript"],
    ["coding-c", "Manual coding/c"],
    ["coding-bash", "Manual coding/bash"],
    ["sysadmin", "Manual sysadmin"],
    ["logic", "Manual logic"],
    ["extrapolation", "Manual extrapolation"],
    ["organization", "Manual organization"],
    ["sports_betting", "Manual sports_betting"],
    ["manuals-all", "Heutagogy v2 manuals"],
  ].map(([id, title]) => ({
    id: id === "manuals-all" ? "heutagogy-manuals-all" : `manual-${id}`,
    title,
    group: "heutagogy-v2",
    flowSrc: `heutagogy-v2/manuals/${id}.flow.json`,
    pageSrc: id === "manuals-all" ? undefined : `heutagogy-v2/manuals/${id}.md`,
    tags: ["playbook", "heutagogy-v2", "manual"],
  })),
  {
    id: "pte-optimization",
    title: "PTE Optimization as Run (Qwen3-8B)",
    group: "pte-optimization",
    flowSrc: "pte-optimization/pte-optimization.flow.json",
    pageSrc: "pte-optimization/pte-optimization.md",
    tags: ["playbook", "pte-optimization"],
  },
];

const bundles = [
  "all-10-playbooks.flow.json",
  "apps-and-life-playbooks.flow.json",
  "operational-playbooks-all.flow.json",
];

function flowsOf(doc) {
  if (doc?.format === "flow-set/1" && Array.isArray(doc.flows)) return doc.flows;
  return [doc];
}

function pageFromFlow(title, doc, flowFile) {
  const lines = [
    `# ${title}`,
    "",
    "Readable page generated from the Flow Builder file. Open the Flow tab to step through it, or load the JSON in Flow Builder.",
    "",
    `Source: \`${flowFile}\``,
    "",
  ];
  for (const flow of flowsOf(doc)) {
    lines.push(`## ${flow.name || title}`, "");
    for (const node of flow.nodes || []) {
      const branch = node.parent ? ` (${node.parent}${node.branch == null ? "" : ` / ${node.branch}`})` : "";
      lines.push(`- **${node.type}**${branch}: ${String(node.text).replaceAll("\u0000", "\\0")}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

function frontmatter(note, sourceName) {
  return `---
id: ${JSON.stringify(note.id)}
title: ${JSON.stringify(note.title)}
type: "note"
status: "staged"
created: "2026-12-29"
updated: "2026-12-29"
source: ${JSON.stringify(sourceName)}
tags: ${JSON.stringify(note.tags)}
confidence: "medium"
reviewed_by: ""
---

`;
}

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (entry.name !== "manifest.json") out.push(full);
  }
  return out;
}

const manifest = JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
manifest.version = "v2";

await mkdir(path.join(root, "_Attachments/flows"), { recursive: true });
await mkdir(path.join(root, "_Attachments/bundles"), { recursive: true });

for (const note of additions) {
  const raw = await readFile(path.join(source, note.flowSrc), "utf8");
  const doc = JSON.parse(raw);
  const flowName = path.basename(note.flowSrc);
  const flowRel = `_Attachments/flows/${flowName}`;
  const pageRel = `Core/${note.group}/${note.id}.md`;
  await mkdir(path.join(root, "Core", note.group), { recursive: true });
  await writeFile(path.join(root, flowRel), raw.endsWith("\n") ? raw : raw + "\n");
  let body;
  if (note.pageSrc) {
    const companion = await readFile(path.join(source, note.pageSrc), "utf8");
    body = scrubCoreText(companion.replace(/^# .*\n/, `# ${note.title}\n`));
  } else if (note.id === "heutagogy-manuals-all") {
    const parts = ["# Heutagogy v2 manuals", "", "Readable primers for the domain manuals. The BM25 cards live beside these pages in the release attachments.", ""];
    for (const manual of additions.filter((item) => item.pageSrc && item.id.startsWith("manual-"))) {
      parts.push(scrubCoreText(await readFile(path.join(source, manual.pageSrc), "utf8")).trim(), "");
    }
    body = parts.join("\n");
  } else {
    body = pageFromFlow(note.title, doc, flowName);
  }
  await writeFile(path.join(root, pageRel), frontmatter(note, flowName) + body.replace(/^\n+/, ""));
  manifest.notes[note.id] = {
    title: note.title,
    group: note.group,
    path: pageRel,
    flow: flowRel,
    related: note.group === "heutagogy-v2" ? ["heutagogy-v2-loop"] : [],
  };
}

for (const name of bundles) {
  await cp(path.join(source, "bundles", name), path.join(root, "_Attachments/bundles", name));
}

await mkdir(path.join(root, "_Attachments/manuals"), { recursive: true });
for (const name of await readdir(path.join(root, "_Attachments/manuals"))) {
  if (name.endsWith(".flow.json")) {
    const { unlink } = await import("node:fs/promises");
    await unlink(path.join(root, "_Attachments/manuals", name));
  }
}
for (const name of await readdir(path.join(source, "heutagogy-v2/manuals"))) {
  if (name.endsWith(".json") && !name.endsWith(".flow.json")) {
    await cp(path.join(source, "heutagogy-v2/manuals", name), path.join(root, "_Attachments/manuals", name));
  }
}

let home = await readFile(path.join(root, "Home.md"), "utf8");
if (!home.includes("heutagogy-v2-loop")) {
  home += `
## Heutagogy v2

- [[Core/heutagogy-v2/heutagogy-v2-loop|Heutagogy v2 Closed Loop]]
- [[Core/heutagogy-v2/manual-coding-python|Manual coding/python]]
- [[Core/heutagogy-v2/manual-coding-javascript|Manual coding/javascript]]
- [[Core/heutagogy-v2/manual-coding-c|Manual coding/c]]
- [[Core/heutagogy-v2/manual-coding-bash|Manual coding/bash]]
- [[Core/heutagogy-v2/manual-sysadmin|Manual sysadmin]]
- [[Core/heutagogy-v2/manual-logic|Manual logic]]
- [[Core/heutagogy-v2/manual-extrapolation|Manual extrapolation]]
- [[Core/heutagogy-v2/manual-organization|Manual organization]]
- [[Core/heutagogy-v2/manual-sports_betting|Manual sports_betting]]
- [[Core/heutagogy-v2/heutagogy-manuals-all|Heutagogy v2 manuals]]

## PTE Optimization

- [[Core/pte-optimization/pte-optimization|PTE Optimization as Run (Qwen3-8B)]]

## Flow bundles

Downloadable Flow Builder sets, not separate playbook pages:

- \`_Attachments/bundles/all-10-playbooks.flow.json\`
- \`_Attachments/bundles/apps-and-life-playbooks.flow.json\`
- \`_Attachments/bundles/operational-playbooks-all.flow.json\`
`;
  await writeFile(path.join(root, "Home.md"), home);
}

const files = {};
for (const file of (await walk(root)).sort()) {
  const rel = path.relative(root, file).split(path.sep).join("/");
  files[rel] = createHash("sha256").update(await readFile(file)).digest("hex");
}
manifest.files = files;
await writeFile(path.join(root, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`Built v2 with ${Object.keys(manifest.notes).length} notes and ${Object.keys(files).length} files`);
