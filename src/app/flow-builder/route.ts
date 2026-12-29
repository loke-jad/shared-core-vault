import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

const LOADER = `
<a href="/" style="position:fixed;left:12px;bottom:12px;z-index:20;background:#1f4d3a;color:#f4efe6;padding:8px 12px;border-radius:8px;text-decoration:none;font:500 14px system-ui,sans-serif">Back to vault</a>
<script>
(async function () {
  const src = new URLSearchParams(location.search).get("src");
  if (!src || !src.startsWith("/api/v1/")) return;
  try {
    const res = await fetch(src, { credentials: "same-origin" });
    if (!res.ok) return;
    const text = await res.text();
    if (typeof load === "function" && !load(text)) {
      console.warn("Flow Builder could not import that JSON.");
    }
  } catch (err) {
    console.warn(err);
  }
})();
</script>
`;

export async function GET() {
  const file = path.join(process.cwd(), "tools/flow-builder/flow-builder.html");
  const html = await readFile(file, "utf8");
  const body = html.includes("</body>") ? html.replace("</body>", `${LOADER}</body>`) : html + LOADER;
  return new Response(body, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, no-store",
    },
  });
}
