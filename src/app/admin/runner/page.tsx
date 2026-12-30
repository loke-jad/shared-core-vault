"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type RunnerAdmin = {
  provider: string;
  baseUrl: string;
  model: string;
  budgets: { maxSteps: number; maxTokens: number; maxMs: number };
  allowedTools: string[];
  allowedBaseUrls: { url: string; sendKey: boolean }[];
  keyConfigured: boolean;
  usage: { id: string; name: string; runs: number; steps: number; tokens: number }[];
};

const TOOLS = ["vault_search", "vault_read", "consult_manual", "write_staging_note", "ask_human", "fetch_link", "http_request", "shell", "mcp_call"];

export default function AdminRunnerPage() {
  const [data, setData] = useState<RunnerAdmin | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<RunnerAdmin>("/admin/runner")
      .then((next) => setData({ ...next, allowedBaseUrls: next.allowedBaseUrls || [] }))
      .catch((err: Error) => setMessage(err.message));
  }, []);

  if (!data) return <div className="card">{message || "Loading runner settings…"}</div>;

  return (
    <div className="stack">
      <h1>Flow runner</h1>
      <p className="muted">
        The default model is the offline mock, so runs work without a key. The API key is sent only to https://api.openai.com/v1 unless you add another exact scheme, host, and port below. Local servers can be keyless.
        The default budget is generous enough for the heutagogy closed loop. A run can set its own budget. When a budget is used up, the run pauses for review instead of failing.
        {data.keyConfigured ? " A key is configured." : " No key is configured."}
      </p>
      {message ? <div className="card">{message}</div> : null}
      <form
        className="card stack"
        onSubmit={async (event) => {
          event.preventDefault();
          const saved = await api<RunnerAdmin>("/admin/runner", { method: "PUT", body: JSON.stringify(data) });
          setData({ ...data, ...saved });
          setMessage("Saved");
        }}
      >
        <label>
          Provider
          <select value={data.provider} onChange={(e) => setData({ ...data, provider: e.target.value })}>
            <option value="mock">mock</option>
            <option value="openai">openai</option>
          </select>
        </label>
        <label>
          Base URL
          <input value={data.baseUrl} onChange={(e) => setData({ ...data, baseUrl: e.target.value })} />
        </label>
        <label>
          Model
          <input value={data.model} onChange={(e) => setData({ ...data, model: e.target.value })} />
        </label>
        <label>
          Max steps
          <input type="number" value={data.budgets.maxSteps} onChange={(e) => setData({ ...data, budgets: { ...data.budgets, maxSteps: Number(e.target.value) } })} />
        </label>
        <label>
          Max tokens
          <input type="number" value={data.budgets.maxTokens} onChange={(e) => setData({ ...data, budgets: { ...data.budgets, maxTokens: Number(e.target.value) } })} />
        </label>
        <label>
          Max milliseconds
          <input type="number" value={data.budgets.maxMs} onChange={(e) => setData({ ...data, budgets: { ...data.budgets, maxMs: Number(e.target.value) } })} />
        </label>
        <fieldset>
          <legend>Extra model addresses</legend>
          <p className="muted">One URL per line. Add <code>keyless</code> after a local server URL. Matching is exact scheme, host, and port. Redirects off this list are blocked.</p>
          <textarea
            rows={4}
            value={(data.allowedBaseUrls || []).map((row) => `${row.url}${row.sendKey ? "" : " keyless"}`).join("\n")}
            onChange={(e) =>
              setData({
                ...data,
                allowedBaseUrls: e.target.value
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .map((line) => {
                    const keyless = /\s+keyless$/i.test(line);
                    return { url: line.replace(/\s+keyless$/i, ""), sendKey: !keyless };
                  }),
              })
            }
          />
        </fieldset>
        <fieldset>
          <legend>Tools allowed without asking</legend>
          {TOOLS.map((tool) => (
            <label key={tool} className="row">
              <input
                type="checkbox"
                checked={data.allowedTools.includes(tool)}
                onChange={(e) =>
                  setData({
                    ...data,
                    allowedTools: e.target.checked ? [...data.allowedTools, tool] : data.allowedTools.filter((item) => item !== tool),
                  })
                }
              />
              {tool}
            </label>
          ))}
        </fieldset>
        <button className="btn primary" type="submit">
          Save runner settings
        </button>
      </form>
      <section className="card stack">
        <h2 style={{ margin: 0 }}>Usage</h2>
        {data.usage.map((row) => (
          <div key={row.id}>
            {row.name || row.id}: {row.runs} runs, {row.steps} steps, {row.tokens} tokens
          </div>
        ))}
      </section>
    </div>
  );
}
