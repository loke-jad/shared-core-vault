export type Frontmatter = Record<string, unknown>;

export function parseFrontmatter(markdown: string): { meta: Frontmatter; body: string } {
  if (!markdown.startsWith("---\n")) return { meta: {}, body: markdown };
  const end = markdown.indexOf("\n---\n", 4);
  if (end === -1) return { meta: {}, body: markdown };
  const raw = markdown.slice(4, end);
  const body = markdown.slice(end + 5);
  const meta: Frontmatter = {};
  for (const line of raw.split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    try {
      meta[key] = JSON.parse(value);
    } catch {
      meta[key] = value.replace(/^"|"$/g, "");
    }
  }
  return { meta, body };
}

export function stringifyFrontmatter(meta: Frontmatter, body: string): string {
  const lines = Object.entries(meta).map(([k, v]) => `${k}: ${JSON.stringify(v)}`);
  return `---\n${lines.join("\n")}\n---\n\n${body.replace(/^\n+/, "")}`;
}

export const REQUIRED_CORE_FIELDS = [
  "id",
  "title",
  "type",
  "status",
  "created",
  "updated",
  "source",
  "tags",
  "confidence",
  "reviewed_by",
] as const;
