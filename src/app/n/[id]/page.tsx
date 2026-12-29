"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { FlowView } from "@/components/FlowView";

type Note = {
  id: string;
  title: string;
  html: string;
  status: string;
  tags: string[];
  related: string[];
  hash: string;
  version: string;
  annotations: { id: string; body: string; review: string; base_version: string }[];
  backlinks: { id: string; title: string; href: string; layer: string }[];
};

export default function CoreNotePage() {
  const { id } = useParams<{ id: string }>();
  const [note, setNote] = useState<Note | null>(null);
  const [flow, setFlow] = useState<unknown>(null);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"read" | "flow">("read");

  async function load() {
    const data = await api<Note>(`/notes/${id}`);
    setNote(data);
    setFlow(await api(`/notes/${id}/flow`));
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
    // Reload when the route id changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error) return <div className="card">{error}</div>;
  if (!note) return <div className="card">Opening note…</div>;

  return (
    <div className="note-layout">
      <article className="card stack">
        <div className="row">
          <span className={`badge ${note.status === "published" ? "" : "warn"}`}>{note.status}</span>
          <span className="muted">core {note.version}</span>
        </div>
        <h1 style={{ margin: 0 }}>{note.title}</h1>
        <div className="row">
          {note.tags.map((tag) => (
            <Link key={String(tag)} className="badge" href={`/search?q=${encodeURIComponent(String(tag))}`}>
              {String(tag)}
            </Link>
          ))}
        </div>
        <div className="row">
          <button className="btn" onClick={() => setTab("read")}>
            Guide
          </button>
          <button className="btn" onClick={() => setTab("flow")}>
            Flow
          </button>
          <button className="btn" onClick={() => { window.location.href = `/api/v1/notes/${id}/flow`; }}>
            Download flow JSON
          </button>
          <a className="btn" href={`/flow-builder?src=${encodeURIComponent(`/api/v1/notes/${id}/flow`)}`}>
            Open in Flow Builder
          </a>
          <a className="btn primary" href={`/runs?note=${encodeURIComponent(id)}`}>
            Run this flow
          </a>
        </div>
        {tab === "read" ? <div className="markdown" dangerouslySetInnerHTML={{ __html: note.html }} /> : <FlowView flow={flow as never} />}
      </article>
      <aside className="stack">
        <section className="card stack">
          <h3 style={{ margin: 0 }}>Annotations</h3>
          {note.annotations.map((ann) => (
            <div key={ann.id} className="stack">
              {ann.review !== "unchanged" ? <span className="badge danger">Review: core {ann.review}</span> : null}
              <p>{ann.body}</p>
              <button
                className="btn"
                onClick={async () => {
                  await api(`/annotations/${ann.id}`, { method: "DELETE" });
                  await load();
                }}
              >
                Delete
              </button>
            </div>
          ))}
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add a private annotation" />
          <button
            className="btn primary"
            onClick={async () => {
              await api("/annotations", { method: "POST", body: JSON.stringify({ target: id, body }) });
              setBody("");
              await load();
            }}
          >
            Save annotation
          </button>
        </section>
        <section className="card stack">
          <h3 style={{ margin: 0 }}>Backlinks</h3>
          {note.backlinks.length === 0 ? <p className="muted">No backlinks yet.</p> : null}
          {note.backlinks.map((b) => (
            <Link key={b.id} href={b.href}>
              {b.title}
            </Link>
          ))}
        </section>
        <section className="card stack">
          <h3 style={{ margin: 0 }}>Related</h3>
          {note.related.map((rel) => (
            <Link key={rel} href={`/n/${rel}`}>
              {rel}
            </Link>
          ))}
        </section>
      </aside>
    </div>
  );
}
