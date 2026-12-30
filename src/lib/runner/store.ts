import { sql, sqlOne } from "../db";
import { AppError } from "../errors";
import { newId } from "../ids";
import { currentRelease } from "../core";
import { parseJson, type Actor } from "../users";
import { writeAudit } from "../audit";
import { asFlowSet, selectFlow } from "./graph";
import { advanceRun, applyApproval, applyHumanAnswer, lessonFromRun, newState } from "./engine";
import { getRunnerSettings, resolveBudget } from "./settings";
import type { Budget, RunState, RunStatus } from "./types";

export type RunRow = {
  id: string;
  user_id: string;
  note_id: string;
  flow_name: string;
  flow_key: string;
  goal: string;
  context: string;
  status: RunStatus;
  state: RunState;
  report_note_id: string | null;
  created_at: string;
  updated_at: string;
};

function readState(value: unknown): RunState {
  return parseJson<RunState>(value, {} as RunState);
}

function present(row: RunRow) {
  const state = readState(row.state);
  return {
    id: row.id,
    note_id: row.note_id,
    flow_name: row.flow_name,
    flow_key: row.flow_key,
    goal: row.goal,
    context: row.context,
    status: row.status,
    steps: state.steps,
    tokens: state.tokens,
    budget: state.budget,
    pending: state.pending,
    checklist: state.checklist,
    transcript: state.transcript,
    lessons_used: state.lessonsUsed,
    current: currentIds(state),
    report: state.report,
    report_note_id: row.report_note_id,
    flow: selectFlow(state.flowSet, state.frames[state.frames.length - 1]?.flowName || row.flow_name),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function currentIds(state: RunState): string[] {
  const frame = state.frames[state.frames.length - 1];
  if (!frame) return [];
  if (frame.parallel) return frame.parallel.lanes.filter((lane) => !lane.done && lane.cursor).map((lane) => lane.cursor!) ;
  return frame.cursor ? [frame.cursor] : [];
}

async function loadRun(userId: string, id: string): Promise<RunRow> {
  const row = await sqlOne<RunRow>(`SELECT * FROM runner_runs WHERE id = $1 AND user_id = $2`, [id, userId]);
  if (!row) throw new AppError(404, "not_found", "Run not found");
  row.state = readState(row.state);
  return row;
}

async function saveRun(row: RunRow, status: RunStatus, state: RunState, before: { steps: number; tokens: number }) {
  const reportId = state.evidence.find((item) => item.startsWith("report:"))?.slice(7) || row.report_note_id;
  await sql(
    `UPDATE runner_runs SET status = $3, state = $4::jsonb, report_note_id = $5, updated_at = now() WHERE id = $1 AND user_id = $2`,
    [row.id, row.user_id, status, JSON.stringify(state), reportId],
  );
  await sql(
    `INSERT INTO runner_usage (user_id, runs, steps, tokens, updated_at) VALUES ($1, 0, $2, $3, now())
     ON CONFLICT (user_id) DO UPDATE SET steps = runner_usage.steps + $2, tokens = runner_usage.tokens + $3, updated_at = now()`,
    [row.user_id, Math.max(0, state.steps - before.steps), Math.max(0, state.tokens - before.tokens)],
  );
}

export async function listRuns(userId: string) {
  const rows = await sql<RunRow>(`SELECT * FROM runner_runs WHERE user_id = $1 ORDER BY updated_at DESC`, [userId]);
  return rows.map((row) => {
    const state = readState(row.state);
    return {
      id: row.id,
      note_id: row.note_id,
      flow_name: row.flow_name,
      goal: row.goal,
      status: row.status,
      steps: state.steps,
      updated_at: row.updated_at,
    };
  });
}

export async function getRun(userId: string, id: string) {
  return present(await loadRun(userId, id));
}

export async function listLessons(userId: string, flowKey?: string) {
  const rows = flowKey
    ? await sql(`SELECT * FROM runner_lessons WHERE user_id = $1 AND flow_key = $2 ORDER BY created_at DESC`, [userId, flowKey])
    : await sql(`SELECT * FROM runner_lessons WHERE user_id = $1 ORDER BY created_at DESC`, [userId]);
  return rows;
}

async function lessonsFor(userId: string, flowKey: string) {
  const rows = await sql<{ id: string; kind: string; body: string }>(
    `SELECT id, kind, body FROM runner_lessons WHERE user_id = $1 AND flow_key = $2 ORDER BY created_at DESC LIMIT 5`,
    [userId, flowKey],
  );
  return rows;
}

export async function startRun(
  actor: Actor,
  input: {
    noteId: string;
    flowName?: string;
    goal: string;
    context?: string;
    choices?: Record<string, string[] | string>;
    flow?: unknown;
    startNode?: string;
    budget?: Record<string, unknown> | Partial<Budget>;
  },
) {
  const goal = String(input.goal || "").trim();
  if (!goal) throw new AppError(400, "invalid_request", "A goal is required");
  let flowSet;
  let noteId = String(input.noteId || "");
  if (input.flow) {
    flowSet = asFlowSet(input.flow);
    noteId = noteId || "inline";
  } else {
    const release = await currentRelease();
    const note = release.manifest.notes[noteId];
    if (!note) throw new AppError(404, "not_found", "Flow not found");
    flowSet = asFlowSet(JSON.parse(release.files[note.flow] || "{}"));
  }
  const flow = selectFlow(flowSet, input.flowName);
  const flowName = flow.name || "Imported flow";
  const flowKey = `${noteId}::${flowName}`;
  const settings = await getRunnerSettings();
  const lessons = await lessonsFor(actor.user.id, flowKey);
  const state = newState({
    goal,
    context: String(input.context || ""),
    choices: input.choices,
    flowSet,
    flowName,
    startNode: input.startNode,
    budget: resolveBudget(settings.budgets, (input.budget || null) as Record<string, unknown> | null),
    lessons,
  });
  const id = newId();
  await sql(
    `INSERT INTO runner_runs (id, user_id, note_id, flow_name, flow_key, goal, context, status, state)
     VALUES ($1,$2,$3,$4,$5,$6,$7,'running',$8::jsonb)`,
    [id, actor.user.id, noteId, flowName, flowKey, goal, String(input.context || ""), JSON.stringify(state)],
  );
  await sql(
    `INSERT INTO runner_usage (user_id, runs, steps, tokens) VALUES ($1, 1, 0, 0)
     ON CONFLICT (user_id) DO UPDATE SET runs = runner_usage.runs + 1, updated_at = now()`,
    [actor.user.id],
  );
  await writeAudit({ actorUserId: actor.user.id, actorKind: actor.kind, action: "runner.start", target: id, detail: { flowKey } });
  return continueRun(actor, id);
}

export async function continueRun(actor: Actor, id: string) {
  const row = await loadRun(actor.user.id, id);
  if (row.status === "paused") throw new AppError(409, "paused", "Resume the run before it can continue");
  if (row.status !== "running") return present(row);
  const before = { steps: row.state.steps || 0, tokens: row.state.tokens || 0 };
  const result = await advanceRun(actor, row.state, row.status);
  await saveRun(row, result.status, result.state, before);
  if (result.status === "completed" || result.status === "failed") await remember(actor.user.id, row, result.state, result.status);
  return getRun(actor.user.id, id);
}

export async function pauseRun(actor: Actor, id: string) {
  const row = await loadRun(actor.user.id, id);
  if (row.status !== "running" && row.status !== "waiting_human" && row.status !== "waiting_approval") {
    throw new AppError(409, "not_running", "Only an active run can be paused");
  }
  row.state.pausedAt = new Date().toISOString();
  await sql(`UPDATE runner_runs SET status = 'paused', state = $3::jsonb, updated_at = now() WHERE id = $1 AND user_id = $2`, [
    id,
    actor.user.id,
    JSON.stringify(row.state),
  ]);
  return getRun(actor.user.id, id);
}

export async function resumeRun(actor: Actor, id: string, budget?: Record<string, unknown> | null) {
  const row = await loadRun(actor.user.id, id);
  if (row.status === "cancelled" || row.status === "completed" || row.status === "failed") {
    throw new AppError(409, "finished", "This run has already finished");
  }
  if (budget && Object.keys(budget).length) row.state.budget = resolveBudget(row.state.budget, budget);
  if (row.state.pausedAt) {
    const pausedFor = Date.now() - Date.parse(row.state.pausedAt);
    if (Number.isFinite(pausedFor) && pausedFor > 0) {
      row.state.startedAt = new Date(Date.parse(row.state.startedAt) + pausedFor).toISOString();
    }
    row.state.pausedAt = null;
  }
  const next = row.state.pending ? (row.state.pending.kind === "approval" ? "waiting_approval" : "waiting_human") : "running";
  await sql(`UPDATE runner_runs SET status = $3, state = $4::jsonb, updated_at = now() WHERE id = $1 AND user_id = $2`, [
    id,
    actor.user.id,
    next,
    JSON.stringify(row.state),
  ]);
  if (next !== "running") return getRun(actor.user.id, id);
  return continueRun(actor, id);
}

export async function cancelRun(actor: Actor, id: string) {
  const row = await loadRun(actor.user.id, id);
  if (row.status === "completed" || row.status === "cancelled") return present(row);
  row.state.report = row.state.report || "Run cancelled.";
  await saveRun(row, "cancelled", row.state, { steps: row.state.steps || 0, tokens: row.state.tokens || 0 });
  return getRun(actor.user.id, id);
}

export async function answerRun(actor: Actor, id: string, answer: string, done: boolean) {
  const row = await loadRun(actor.user.id, id);
  if (row.status !== "waiting_human" && row.status !== "paused") throw new AppError(409, "not_waiting", "This run is not waiting for a person");
  applyHumanAnswer(row.state, answer, done);
  await sql(`UPDATE runner_runs SET status = 'running', state = $3::jsonb, updated_at = now() WHERE id = $1 AND user_id = $2`, [
    id,
    actor.user.id,
    JSON.stringify(row.state),
  ]);
  return continueRun(actor, id);
}

export async function approveRun(actor: Actor, id: string, approve: boolean) {
  const row = await loadRun(actor.user.id, id);
  if (row.status !== "waiting_approval" && row.status !== "paused") {
    throw new AppError(409, "not_waiting", "This run is not waiting for approval");
  }
  applyApproval(row.state, approve);
  await sql(`UPDATE runner_runs SET status = 'running', state = $3::jsonb, updated_at = now() WHERE id = $1 AND user_id = $2`, [
    id,
    actor.user.id,
    JSON.stringify(row.state),
  ]);
  return continueRun(actor, id);
}

export async function addLesson(actor: Actor, flowKey: string, body: string, kind = "correction") {
  const text = body.trim();
  if (!text) throw new AppError(400, "invalid_request", "Lesson text is required");
  const id = newId();
  await sql(`INSERT INTO runner_lessons (id, user_id, flow_key, kind, body) VALUES ($1,$2,$3,$4,$5)`, [
    id,
    actor.user.id,
    flowKey,
    kind,
    text.slice(0, 800),
  ]);
  return { id, flow_key: flowKey, kind, body: text.slice(0, 800) };
}

async function remember(userId: string, row: RunRow, state: RunState, status: RunStatus) {
  const lesson = lessonFromRun(state, status);
  await sql(`INSERT INTO runner_lessons (id, user_id, flow_key, run_id, kind, body) VALUES ($1,$2,$3,$4,$5,$6)`, [
    newId(),
    userId,
    row.flow_key,
    row.id,
    lesson.kind,
    lesson.body,
  ]);
}

export async function runnerUsage() {
  return sql(`SELECT u.id, u.name, u.email, COALESCE(r.runs,0) AS runs, COALESCE(r.steps,0) AS steps, COALESCE(r.tokens,0) AS tokens
    FROM users u LEFT JOIN runner_usage r ON r.user_id = u.id ORDER BY u.created_at`);
}
