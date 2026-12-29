"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Note = { id: string; title: string; folder: string; updated_at: string };

export default function PersonalPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ items: Note[] }>("/personal");
    setNotes(data.items);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  return (
    <div className="grid cols-2">
      <section className="card stack">
        <h1 style={{ margin: 0 }}>My notes</h1>
        {error ? <p>{error}</p> : null}
        {notes.map((note) => (
          <Link key={note.id} href={`/p/${note.id}`}>
            {note.title}
          </Link>
        ))}
      </section>
      <section className="card stack">
        <h2 style={{ margin: 0 }}>New note</h2>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
        <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Markdown body. Wikilinks like [[Core/operational/app-release]] work." />
        <button
          className="btn primary"
          onClick={async () => {
            await api("/personal", { method: "POST", body: JSON.stringify({ title, body }) });
            setTitle("");
            setBody("");
            await load();
          }}
        >
          Save note
        </button>
      </section>
    </div>
  );
}
