import { currentRelease } from "./core";
import { AppError } from "./errors";

export type ManualCard = {
  id: string;
  domain_key: string;
  title: string;
  text: string;
  tags: string[];
  score: number;
};

type StoredCard = {
  id?: string;
  domain_key?: string;
  title?: string;
  text?: string;
  tags?: string[];
};

type ManualFile = {
  domain_key?: string;
  cards?: StoredCard[];
};

const DOMAIN_ALIASES: Record<string, string> = {
  python: "python",
  "coding/python": "python",
  javascript: "javascript",
  "coding/javascript": "javascript",
  c: "c",
  "coding/c": "c",
  bash: "bash",
  "coding/bash": "bash",
  sysadmin: "sysadmin",
  logic: "logic",
  extrapolation: "extrapolation",
  organization: "organization",
  sports_betting: "sports_betting",
  general: "general",
};

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) || [];
}

function normalizeDomain(domainKey: string): string {
  const key = domainKey.trim().toLowerCase();
  const mapped = DOMAIN_ALIASES[key];
  if (!mapped) throw new AppError(400, "invalid_domain", `Unknown manual domain ${domainKey}`);
  return mapped;
}

async function loadCards(): Promise<StoredCard[]> {
  const release = await currentRelease();
  const cards: StoredCard[] = [];
  for (const [file, content] of Object.entries(release.files)) {
    if (!file.startsWith("_Attachments/manuals/") || !file.endsWith(".json") || file.endsWith("index.json")) continue;
    const parsed = JSON.parse(content) as ManualFile;
    for (const card of parsed.cards || []) cards.push(card);
  }
  return cards;
}

export async function consultManual(domainKey: string, query: string, limit = 2): Promise<{ domain_key: string; query: string; cards: ManualCard[] }> {
  const domain = normalizeDomain(domainKey);
  const terms = tokenize(query);
  if (!terms.length) throw new AppError(400, "invalid_request", "consult_manual needs a query");
  const cards = (await loadCards()).filter((card) => card.domain_key === domain || card.domain_key === "general");
  const docs = cards.map((card) => ({
    card,
    tokens: tokenize(`${card.title || ""} ${(card.tags || []).join(" ")} ${card.text || ""}`),
  }));
  const avgdl = docs.reduce((sum, doc) => sum + doc.tokens.length, 0) / Math.max(docs.length, 1);
  const df = new Map<string, number>();
  for (const doc of docs) {
    for (const term of new Set(doc.tokens)) df.set(term, (df.get(term) || 0) + 1);
  }
  const k1 = 1.2;
  const b = 0.75;
  const scored = docs
    .map((doc) => {
      let score = 0;
      for (const term of terms) {
        const tf = doc.tokens.filter((token) => token === term).length;
        if (!tf) continue;
        const n = df.get(term) || 0;
        const idf = Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
        score += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (doc.tokens.length / Math.max(avgdl, 1)))));
      }
      return {
        id: String(doc.card.id || ""),
        domain_key: String(doc.card.domain_key || domain),
        title: String(doc.card.title || ""),
        text: String(doc.card.text || ""),
        tags: Array.isArray(doc.card.tags) ? doc.card.tags.map(String) : [],
        score,
      };
    })
    .filter((card) => card.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, Math.min(limit, 2)));
  return { domain_key: domain, query, cards: scored };
}
