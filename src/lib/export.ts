import JSZip from "jszip";
import { currentRelease } from "./core";
import { listAnnotations, listPersonal } from "./overlay";
import { stringifyFrontmatter } from "./frontmatter";

export async function exportVault(userId: string): Promise<Buffer> {
  const release = await currentRelease();
  const zip = new JSZip();
  for (const [name, content] of Object.entries(release.files)) {
    zip.file(name, content);
  }
  const personal = await listPersonal(userId);
  const annotations = await listAnnotations(userId);
  const index = ["# Personal Notes", ""];
  for (const note of personal) {
    const path = `Personal/${note.id}.md`;
    zip.file(
      path,
      stringifyFrontmatter(
        {
          id: note.id,
          title: note.title,
          type: "note",
          status: note.status,
          tags: note.tags,
          folder: note.folder,
        },
        `# ${note.title}\n\n${note.body}\n`,
      ),
    );
    index.push(`- [[Personal/${note.id}|${note.title.replace(/[\[\]|]/g, " ")}]]`);
  }
  for (const ann of annotations) {
    const note = release.manifest.notes[ann.target];
    const path = `Personal/annotations/${ann.id}.md`;
    let body = `# Annotation on ${note?.title || ann.target}\n\n`;
    if (note) body += `[[${note.path.replace(/\.md$/, "")}|${note.title}]]\n\n`;
    else body += `Original core note: \`${ann.target}\`\n\n`;
    if (ann.review !== "unchanged") {
      body += `> Review needed: the core note is ${ann.review} since ${ann.base_version}.\n\n`;
    }
    body += `${ann.body}\n`;
    zip.file(
      path,
      stringifyFrontmatter(
        {
          id: ann.id,
          type: "annotation",
          target: ann.target,
          base_hash: ann.base_hash,
          base_version: ann.base_version,
          review: ann.review,
        },
        body,
      ),
    );
    index.push(`- [[Personal/annotations/${ann.id}|Annotation on ${note?.title || ann.target}]]`);
  }
  zip.file("Personal/Index.md", index.join("\n") + "\n");
  zip.file(
    "AGENTS.md",
    "# Shared Core Vault export\n\nOpen this folder as an Obsidian vault. Core notes are read-only snapshots. Personal notes and annotations live under Personal/.\n",
  );
  return Buffer.from(await zip.generateAsync({ type: "uint8array" }));
}
