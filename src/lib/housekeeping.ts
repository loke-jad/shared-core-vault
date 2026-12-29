import { sql } from "./db";
import { currentRelease } from "./core";
import { parseFrontmatter, REQUIRED_CORE_FIELDS } from "./frontmatter";
import { extractWikilinks } from "./markdown";
import { newId } from "./ids";
import { listPersonal } from "./overlay";
import { validateFlowDocument } from "./flow-validate";

export type HousekeepingReport = {
  kind: string;
  generated_at: string;
  findings: unknown[];
  summary: string;
};

function similar(a: string, b: string): number {
  const ta = new Set(a.toLowerCase().split(/\W+/).filter(Boolean));
  const tb = new Set(b.toLowerCase().split(/\W+/).filter(Boolean));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter += 1;
  return inter / new Set([...ta, ...tb]).size;
}

export async function runHousekeeping(kind: string, userId?: string): Promise<HousekeepingReport> {
  const release = await currentRelease();
  const generated_at = new Date().toISOString();
  let findings: unknown[] = [];
  let summary = "";

  if (kind === "frontmatter" || kind === "all") {
    for (const [id, note] of Object.entries(release.manifest.notes)) {
      const { meta } = parseFrontmatter(release.files[note.path] || "");
      const missing = REQUIRED_CORE_FIELDS.filter((f) => !(f in meta));
      if (missing.length) findings.push({ check: "frontmatter", id, missing });
      if (meta.status !== "staged" && meta.status !== "published") {
        findings.push({ check: "frontmatter", id, issue: `unexpected status ${String(meta.status)}` });
      }
    }
    summary = "Frontmatter schema validation";
  }

  if (kind === "links" || kind === "all") {
    const known = new Set<string>(["Home", "Home.md"]);
    for (const note of Object.values(release.manifest.notes)) {
      known.add(note.path);
      known.add(note.path.replace(/\.md$/, ""));
      known.add(note.id);
    }
    const inbound = new Map<string, number>();
    for (const [id, note] of Object.entries(release.manifest.notes)) {
      for (const link of extractWikilinks(release.files[note.path] || "")) {
        const key = link.replace(/\.md$/, "");
        if (![...known].some((k) => typeof k === "string" && (k === link || k === key || k.endsWith("/" + key)))) {
          findings.push({ check: "broken_link", from: id, link });
        } else {
          inbound.set(key, (inbound.get(key) || 0) + 1);
        }
      }
    }
    for (const [id, note] of Object.entries(release.manifest.notes)) {
      const path = note.path.replace(/\.md$/, "");
      if (!inbound.get(path) && !inbound.get(id) && !inbound.get(note.path)) {
        findings.push({ check: "orphan", id, path: note.path });
      }
    }
    summary = kind === "all" ? summary : "Broken wikilinks and orphans";
  }

  if (kind === "duplicates" || kind === "all") {
    const notes = Object.entries(release.manifest.notes);
    for (let i = 0; i < notes.length; i++) {
      for (let j = i + 1; j < notes.length; j++) {
        const a = release.files[notes[i][1].path] || "";
        const b = release.files[notes[j][1].path] || "";
        const score = similar(a.slice(0, 4000), b.slice(0, 4000));
        if (score >= 0.55) findings.push({ check: "near_duplicate", a: notes[i][0], b: notes[j][0], score });
      }
    }
    summary = kind === "all" ? summary : "Duplicate and near-duplicate detection";
  }

  if (kind === "stale" || kind === "all") {
    const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 180;
    for (const [id, note] of Object.entries(release.manifest.notes)) {
      const { meta } = parseFrontmatter(release.files[note.path] || "");
      const updated = Date.parse(String(meta.updated || meta.created || ""));
      if (!Number.isNaN(updated) && updated < cutoff) findings.push({ check: "stale", id, updated: meta.updated });
    }
    if (userId) {
      for (const note of await listPersonal(userId)) {
        if (Date.parse(note.updated_at) < cutoff) findings.push({ check: "stale_personal", id: note.id });
      }
    }
    summary = kind === "all" ? summary : "Stale note detection";
  }

  if (kind === "tags" || kind === "all") {
    const variants = new Map<string, Set<string>>();
    for (const note of Object.values(release.manifest.notes)) {
      const { meta } = parseFrontmatter(release.files[note.path] || "");
      const tags = Array.isArray(meta.tags) ? meta.tags.map(String) : [];
      for (const tag of tags) {
        const key = tag.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        if (!variants.has(key)) variants.set(key, new Set());
        variants.get(key)!.add(tag);
      }
    }
    for (const [norm, set] of variants) {
      if (set.size > 1) findings.push({ check: "tag_normalization", canonical: norm, variants: [...set] });
    }
    summary = kind === "all" ? summary : "Tag normalization suggestions";
  }

  if (kind === "flows" || kind === "all") {
    const checked = new Set<string>();
    for (const [id, note] of Object.entries(release.manifest.notes)) {
      if (!note.flow || checked.has(note.flow)) continue;
      checked.add(note.flow);
      for (const finding of validateFlowDocument(note.flow, release.files[note.flow] || "")) {
        findings.push({ check: "flow", id, ...finding });
      }
    }
    for (const file of Object.keys(release.files)) {
      if (!file.startsWith("_Attachments/bundles/") || checked.has(file)) continue;
      checked.add(file);
      for (const finding of validateFlowDocument(file, release.files[file] || "")) {
        findings.push({ check: "flow", ...finding });
      }
    }
    summary = kind === "all" ? summary : "Flow Builder schema validation";
  }

  if (kind === "moc" || kind === "all") {
    const groups = new Map<string, { id: string; title: string; path: string }[]>();
    for (const [id, note] of Object.entries(release.manifest.notes)) {
      if (!groups.has(note.group)) groups.set(note.group, []);
      groups.get(note.group)!.push({ id, title: note.title, path: note.path });
    }
    const lines = ["# Core Playbooks", "", "Regenerated map of content.", ""];
    for (const [group, notes] of groups) {
      lines.push(`## ${group}`, "");
      for (const n of notes) lines.push(`- [[${n.path.replace(/\.md$/, "")}|${n.title}]]`);
      lines.push("");
    }
    findings.push({ check: "moc", markdown: lines.join("\n") });
    summary = kind === "all" ? "Full housekeeping sweep" : "Index/MOC regeneration";
  }

  if (kind === "all") summary = "Full housekeeping sweep";
  if (!summary) {
    findings = [{ error: `Unknown housekeeping kind: ${kind}` }];
    summary = "Unknown check";
  }

  const report: HousekeepingReport = { kind, generated_at, findings, summary };
  await sql(`INSERT INTO housekeeping_reports (id, kind, report, created_by) VALUES ($1, $2, $3::jsonb, $4)`, [
    newId(),
    kind,
    JSON.stringify(report),
    userId ?? null,
  ]);
  return report;
}

export async function latestReports(limit = 20) {
  return sql(`SELECT * FROM housekeeping_reports ORDER BY created_at DESC LIMIT $1`, [limit]);
}
