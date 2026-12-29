"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { RunFlow } from "@/components/RunFlow";

type Run = {
  id: string;
  flow_name: string;
  flow_key: string;
  goal: string;
  status: string;
  steps: number;
  tokens: number;
  budget?: { maxSteps: number; maxTokens: number; maxMs: number };
  current: string[];
  pending: { kind: string; question?: string; reason?: string; tool?: string } | null;
  checklist: { nodeId: string; text: string; done: boolean }[];
  transcript: { at: string; kind: string; nodeId?: string; summary: string }[];
  lessons_used: { body: string }[];
  report: string;
  report_note_id: string | null;
  flow: { name?: string; nodes?: { id: string; type: string; text: string }[] };
};

export default function RunPage() {
  const { id } = useParams<{ id: string }>();
  const [run, setRun] = useState<Run | null>(null);
  const [answer, setAnswer] = useState("");
  const [lesson, setLesson] = useState("");
  const [raiseSteps, setRaiseSteps] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setRun(await api<Run>(`/runs/${id}`));
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
    const timer = setInterval(() => {
      load().catch(() => undefined);
    }, 1500);
    return () => clearInterval(timer);
    // Poll while this run is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function act(path: string, body?: unknown) {
    setError("");
    try {
      setRun(await api<Run>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    }
  }

  if (error && !run) return <div className="card">{error}</div>;
  if (!run) return <div className="card">Opening run…</div>;

  return (
    <div className="stack">
      <h1>{run.flow_name}</h1>
      <p className="muted">
        {run.status} · {run.steps} steps · {run.tokens} tokens · {run.goal}
      </p>
      {error ? <div className="card">{error}</div> : null}
      <div className="row">
        <button className="btn" onClick={() => act(`/runs/${id}/pause`)}>
          Pause
        </button>
        <button
          className="btn"
          onClick={() => act(`/runs/${id}/resume`, raiseSteps ? { max_steps: Number(raiseSteps) } : undefined)}
        >
          Resume
        </button>
        <button className="btn" onClick={() => act(`/runs/${id}/cancel`)}>
          Cancel
        </button>
      </div>
      {run.status === "paused" && run.transcript.at(-1)?.kind === "budget" ? (
        <section className="card stack">
          <h2 style={{ margin: 0 }}>Paused for review</h2>
          <p>
            This run used its budget of {run.budget?.maxSteps ?? "the configured"} steps. It is paused so you can inspect it.
            Raise the step budget if the loop still has useful work, then resume.
          </p>
          <label>
            New step budget
            <input type="number" min={run.steps + 1} max={2000} value={raiseSteps} onChange={(e) => setRaiseSteps(e.target.value)} placeholder={String((run.budget?.maxSteps || run.steps) + 200)} />
          </label>
        </section>
      ) : null}
      {run.pending ? (
        <section className="card stack">
          <h2 style={{ margin: 0 }}>{run.pending.kind === "approval" ? "Approval needed" : "Your turn"}</h2>
          <p>{run.pending.reason || run.pending.question}</p>
          {run.pending.kind === "approval" ? (
            <div className="row">
              <button className="btn primary" onClick={() => act(`/runs/${id}/approve`, { approve: true })}>
                Approve {run.pending.tool}
              </button>
              <button className="btn" onClick={() => act(`/runs/${id}/approve`, { approve: false })}>
                Deny
              </button>
            </div>
          ) : (
            <div className="stack">
              <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="What happened, or what should the runner know?" />
              <button className="btn primary" onClick={() => act(`/runs/${id}/answer`, { answer, done: true })}>
                Mark done and continue
              </button>
            </div>
          )}
        </section>
      ) : null}
      {run.checklist.length ? (
        <section className="card stack">
          <h2 style={{ margin: 0 }}>Checklist</h2>
          {run.checklist.map((item) => (
            <div key={item.nodeId}>
              {item.done ? "Done" : "Open"} · {item.text}
            </div>
          ))}
        </section>
      ) : null}
      <div className="note-layout">
        <section className="card">
          <RunFlow flow={run.flow} current={run.current || []} />
        </section>
        <aside className="stack">
          <section className="card stack">
            <h2 style={{ margin: 0 }}>Transcript</h2>
            {run.transcript.map((item, index) => (
              <div key={`${item.at}-${index}`}>
                <div className="muted">
                  {item.kind}
                  {item.nodeId ? ` · ${item.nodeId}` : ""}
                </div>
                <div>{item.summary}</div>
              </div>
            ))}
          </section>
          {run.lessons_used.length ? (
            <section className="card stack">
              <h2 style={{ margin: 0 }}>Lessons used</h2>
              {run.lessons_used.map((item) => (
                <p key={item.body}>{item.body}</p>
              ))}
            </section>
          ) : null}
        </aside>
      </div>
      {run.report ? (
        <section className="card stack">
          <h2 style={{ margin: 0 }}>Report</h2>
          <pre style={{ whiteSpace: "pre-wrap" }}>{run.report}</pre>
          {run.report_note_id ? <a href={`/p/${run.report_note_id}`}>Open the saved report</a> : null}
        </section>
      ) : null}
      <section className="card stack">
        <h2 style={{ margin: 0 }}>Correct a lesson</h2>
        <textarea value={lesson} onChange={(e) => setLesson(e.target.value)} placeholder="What should the next run of this flow remember?" />
        <button
          className="btn"
          onClick={async () => {
            await api("/lessons", { method: "POST", body: JSON.stringify({ flow_key: run.flow_key, body: lesson, kind: "correction" }) });
            setLesson("");
          }}
        >
          Save lesson for this flow
        </button>
      </section>
    </div>
  );
}
