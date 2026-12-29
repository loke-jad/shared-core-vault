export type SearchDoc = {
  id: string;
  layer: "core" | "personal" | "annotation";
  title: string;
  body: string;
  tags?: string[];
};

export type SearchHit = {
  id: string;
  layer: SearchDoc["layer"];
  title: string;
  snippet: string;
  score: number;
};

function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) || []).filter((t) => t.length > 1);
}

function cleanText(body: string): string {
  return body
    .replace(/^---[\s\S]*?---\s*/, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|([^\]]+))?\]\]/g, (_m, target: string, label?: string) => label || target.split("/").pop() || target)
    .replace(/\|/g, " ")
    .replace(/-{3,}/g, " ")
    .replace(/[#>*_`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function snippet(body: string, terms: string[]): string {
  body = cleanText(body);
  const lower = body.toLowerCase();
  let idx = -1;
  for (const term of terms) {
    idx = lower.indexOf(term);
    if (idx !== -1) break;
  }
  if (idx === -1) return body.slice(0, 180).replace(/\s+/g, " ");
  const start = Math.max(0, idx - 40);
  return (start > 0 ? "…" : "") + body.slice(start, start + 180).replace(/\s+/g, " ") + "…";
}

export function keywordSearch(docs: SearchDoc[], query: string, limit = 30): SearchHit[] {
  const terms = tokenize(query).slice(0, 20);
  if (terms.length === 0) return [];
  const hits: SearchHit[] = [];
  for (const doc of docs) {
    const hay = `${doc.title}\n${doc.body}\n${(doc.tags || []).join(" ")}`.toLowerCase();
    if (!terms.every((t) => hay.includes(t))) continue;
    const titleHits = terms.filter((t) => doc.title.toLowerCase().includes(t)).length;
    hits.push({
      id: doc.id,
      layer: doc.layer,
      title: doc.title,
      snippet: snippet(doc.body, terms),
      score: 1 + titleHits * 2 + terms.length,
    });
  }
  return hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}

export function hybridSearch(docs: SearchDoc[], query: string, limit = 30): SearchHit[] {
  const terms = tokenize(query).slice(0, 20);
  if (terms.length === 0) return [];
  const df = new Map<string, number>();
  const tokenized = docs.map((doc) => {
    const tokens = tokenize(`${doc.title} ${doc.title} ${doc.body} ${(doc.tags || []).join(" ")}`);
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) || 0) + 1);
    return { doc, tf, len: tokens.length || 1 };
  });
  const qtf = new Map<string, number>();
  for (const t of terms) qtf.set(t, (qtf.get(t) || 0) + 1);
  const N = docs.length || 1;
  const scored: SearchHit[] = [];
  for (const { doc, tf, len } of tokenized) {
    let score = 0;
    for (const term of terms) {
      const f = tf.get(term) || 0;
      if (!f) continue;
      const idf = Math.log(1 + N / (1 + (df.get(term) || 0)));
      score += (f / len) * idf * (qtf.get(term) || 1);
      if (doc.title.toLowerCase().includes(term)) score += 0.4;
    }
    const keyword = terms.every((t) => `${doc.title} ${doc.body}`.toLowerCase().includes(t));
    if (score <= 0 && !keyword) continue;
    scored.push({
      id: doc.id,
      layer: doc.layer,
      title: doc.title,
      snippet: snippet(doc.body, terms),
      score: score + (keyword ? 1 : 0),
    });
  }
  return scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}
