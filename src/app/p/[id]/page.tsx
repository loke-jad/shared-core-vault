"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Note = { id: string; title: string; body: string; html: string };

export default function PersonalNotePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [note, setNote] = useState<Note | null>(null);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<Note>(`/personal/${id}`)
      .then((data) => {
        setNote(data);
        setTitle(data.title);
        setBody(data.body);
      })
      .catch((err: Error) => setError(err.message));
  }, [id]);

  if (error) return <div className="card">{error}</div>;
  if (!note) return <div className="card">Opening note…</div>;

  return (
    <article className="card stack">
      {editing ? (
        <>
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} />
        </>
      ) : (
        <>
          <h1 style={{ margin: 0 }}>{note.title}</h1>
          <div className="markdown" dangerouslySetInnerHTML={{ __html: note.html }} />
        </>
      )}
      <div className="row">
        <button
          className="btn primary"
          onClick={async () => {
            if (!editing) {
              setEditing(true);
              return;
            }
            await api(`/personal/${id}`, { method: "PATCH", body: JSON.stringify({ title, body }) });
            const refreshed = await api<Note>(`/personal/${id}`);
            setNote(refreshed);
            setTitle(refreshed.title);
            setBody(refreshed.body);
            setEditing(false);
          }}
        >
          {editing ? "Save" : "Edit"}
        </button>
        <button
          className="btn danger"
          onClick={async () => {
            await api(`/personal/${id}`, { method: "DELETE" });
            router.push("/personal");
          }}
        >
          Delete
        </button>
      </div>
    </article>
  );
}
