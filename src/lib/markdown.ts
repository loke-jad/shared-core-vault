import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

const WIKI = /\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|([^\]]+))?\]\]/g;

export type LinkIndex = {
  byPath: Map<string, { href: string; title: string }>;
  byId: Map<string, { href: string; title: string }>;
};

function withoutFences(markdown: string): string {
  return markdown.replace(/```[\s\S]*?```/g, "");
}

export function extractWikilinks(markdown: string): string[] {
  return [...withoutFences(markdown).matchAll(WIKI)].map((m) => m[1].trim());
}

export function renderMarkdown(markdown: string, links: LinkIndex): string {
  const fences: string[] = [];
  const protectedMd = markdown.replace(/```[\s\S]*?```/g, (block) => {
    fences.push(block);
    return `@@FENCE${fences.length - 1}@@`;
  });
  const withLinks = protectedMd.replace(WIKI, (_all, target: string, label?: string) => {
    const key = target.trim().replace(/\.md$/, "");
    const hit = links.byPath.get(key) || links.byId.get(key) || links.byPath.get(key.replace(/^.*\//, ""));
    const text = (label || hit?.title || key.split("/").pop() || key).replace(/</g, "");
    if (!hit) return `<span class="broken-link" title="Broken wikilink">${escapeHtml(text)}</span>`;
    return `<a class="wikilink" href="${hit.href}">${escapeHtml(text)}</a>`;
  });
  const restored = withLinks.replace(/@@FENCE(\d+)@@/g, (_m, idx: string) => fences[Number(idx)] || "");
  const raw = marked.parse(restored, { async: false, gfm: true, breaks: false }) as string;
  const clean = sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img",
      "h1",
      "h2",
      "h3",
      "h4",
      "span",
      "pre",
      "code",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "hr",
      "blockquote",
    ]),
    allowedAttributes: {
      a: ["href", "name", "target", "rel", "class"],
      span: ["class", "title"],
      code: ["class"],
      img: ["src", "alt"],
      th: ["align"],
      td: ["align"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }),
    },
  });
  return clean.replaceAll("<table>", '<div class="table-wrap"><table>').replaceAll("</table>", "</table></div>");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
