"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/client";

type Note = { id: string; title: string };
type Run = { id: string; note_id: string; flow_name: string; goal: string; status: string; steps: number };

function RunsInner() {
  const params = useSearchParams();
  const [notes, setNotes] = useState<Note[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [noteId, setNoteId] = useState(params.get("note") || "");
  const [flowName, setFlowName] = useState("");
  const [flowNames, setFlowNames] = useState<string[]>([]);
  const [goal, setGoal] = useState("");
  const [context, setContext] = useState("");
  const [maxSteps, setMaxSteps] = useState("");
  const [error, setError] = useState("");

  async function refresh() {
    const vault = await api<{ core: Note[] }>("/vault");
    setNotes(vault.core || []);
    const list = await api<{ items: Run[] }>("/runs");
    setRuns(list.items || []);
  }

  useEffect(() => {
    refresh().catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!noteId) {
      setFlowNames([]);
      return;
    }
    api<{ format?: string; name?: string; flows?: { name?: string }[] }>(`/notes/${noteId}/flow`)
      .then((flow) => {
        const names = flow.format === "flow-set/1" ? (flow.flows || []).map((item) => item.name || "") : [flow.name || ""];
        setFlowNames(names.filter(Boolean));
        setFlowName(names[0] || "");
      })
      .catch((err: Error) => setError(err.message));
  }, [noteId]);

  return (
    <div className="stack">
      <h1>Flow runs</h1>
      <p className="muted">Pick a flow, give it a goal, and the runner works through the graph. It pauses for real-world steps and for tools that need your approval.</p>
      {error ? <div className="card">{error}</div> : null}
      <form
        className="card stack"
        onSubmit={async (event) => {
          event.preventDefault();
          setError("");
          try {
            const run = await api<{ id: string }>("/runs", {
              method: "POST",
              body: JSON.stringify({
                note_id: noteId,
                flow_name: flowName,
                goal,
                context,
                ...(maxSteps ? { max_steps: Number(maxSteps) } : {}),
              }),
            });
            window.location.href = `/runs/${run.id}`;
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not start the run");
          }
        }}
      >
        <label>
          Flow
          <select value={noteId} onChange={(e) => setNoteId(e.target.value)} required>
            <option value="">Choose a playbook</option>
            {notes.map((note) => (
              <option key={note.id} value={note.id}>
                {note.title}
              </option>
            ))}
          </select>
        </label>
        {flowNames.length > 1 ? (
          <label>
            Flow inside the set
            <select value={flowName} onChange={(e) => setFlowName(e.target.value)}>
              {flowNames.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        ) : null}
        <label>
          Goal
          <input value={goal} onChange={(e) => setGoal(e.target.value)} required placeholder="What should this run accomplish?" />
        </label>
        <label>
          Context
          <textarea value={context} onChange={(e) => setContext(e.target.value)} placeholder="Facts, constraints, or evidence the runner should use" />
        </label>
        <label>
          Step budget for this run
          <input
            type="number"
            min={1}
            max={2000}
            value={maxSteps}
            onChange={(e) => setMaxSteps(e.target.value)}
            placeholder="Leave blank to use the generous default"
          />
        </label>
        <button className="btn primary" type="submit">
          Start run
        </button>
      </form>
      <div className="stack">
        {runs.map((run) => (
          <Link key={run.id} href={`/runs/${run.id}`} className="card">
            <strong>{run.flow_name}</strong>
            <div className="muted">
              {run.status} · {run.steps} steps · {run.goal}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function RunsPage() {
  return (
    <Suspense fallback={<div className="card">Loading runs…</div>}>
      <RunsInner />
    </Suspense>
  );
}
