import { AppError } from "../errors";
import { newId } from "../ids";
import { createPersonalNote } from "../overlay";
import type { Actor } from "../users";
import {
  branchHead,
  buildGraph,
  gotoTarget,
  laneFinished,
  linkedFlowName,
  looksHuman,
  loopLimit,
  nextAfter,
  nextInLane,
  selectFlow,
  type Graph,
} from "./graph";
import { chooseBranch, planStep } from "./model";
import { isRisky, runTool } from "./tools";
import { getRunnerSettings } from "./settings";
import type { FlowDoc, FlowNode, Frame, Pending, RunState, RunStatus, TranscriptEvent } from "./types";

export type AdvanceResult = { status: RunStatus; state: RunState };

function now() {
  return new Date().toISOString();
}

function event(state: RunState, item: Omit<TranscriptEvent, "at">) {
  state.transcript.push({ at: now(), ...item });
}

function frameOf(state: RunState): Frame {
  const frame = state.frames[state.frames.length - 1];
  if (!frame) throw new AppError(500, "runner_state", "Run has no active frame");
  return frame;
}

function graphOf(state: RunState, frame: Frame): Graph {
  return buildGraph(selectFlow(state.flowSet, frame.flowName));
}

export function newState(input: {
  goal: string;
  context: string;
  choices?: Record<string, string[] | string>;
  flowSet: FlowDoc[];
  flowName: string;
  startNode?: string;
  budget: RunState["budget"];
  lessons: RunState["lessonsUsed"];
}): RunState {
  const choices: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(input.choices || {})) {
    choices[key] = Array.isArray(value) ? value.map(String) : [String(value)];
  }
  const graph = buildGraph(selectFlow(input.flowSet, input.flowName));
  const start = input.startNode && graph.nodes.has(input.startNode) ? input.startNode : graph.start;
  if (input.startNode && !graph.nodes.has(input.startNode)) {
    throw new AppError(400, "invalid_request", `No node named ${input.startNode}`);
  }
  return {
    goal: input.goal,
    context: input.context,
    choices,
    frames: [{ flowName: graph.name, cursor: start, parallel: null, loops: {}, visits: {} }],
    evidence: [],
    transcript: [],
    pending: null,
    approvedTools: [],
    budget: input.budget,
    steps: 0,
    tokens: 0,
    startedAt: now(),
    lessonsUsed: input.lessons,
    checklist: [],
    flowSet: input.flowSet,
    report: "",
  };
}

export async function advanceRun(actor: Actor, state: RunState, status: RunStatus): Promise<AdvanceResult> {
  if (status === "cancelled" || status === "completed" || status === "failed") return { status, state };
  if (state.pending) return { status: pendingStatus(state.pending), state };
  const settings = await getRunnerSettings();
  let guard = 0;
  while (guard++ < 2000) {
    if (budgetExceeded(state)) {
      state.pausedAt = new Date().toISOString();
      event(state, {
        kind: "budget",
        summary: "Paused for review because the run budget was used up. Resume to continue, or raise this run's budget first.",
      });
      return { status: "paused", state };
    }
    const frame = frameOf(state);
    const graph = graphOf(state, frame);
    const nodeId = currentNode(frame);
    if (!nodeId) {
      const finished = await finishFrame(actor, state);
      if (finished) return finished;
      continue;
    }
    const node = graph.nodes.get(nodeId);
    if (!node) {
      state.report = `Missing node ${nodeId}`;
      return { status: "failed", state };
    }
    frame.visits[node.id] = (frame.visits[node.id] || 0) + 1;
    if (frame.visits[node.id] > 80) {
      state.report = reportFor(state, `Stopped: node ${node.id} ran too many times.`);
      event(state, { kind: "budget", nodeId: node.id, summary: `Stopped: node ${node.id} ran too many times.` });
      await saveFailureReport(actor, state);
      return { status: "failed", state };
    }
    state.steps += 1;
    const outcome = await executeNode(actor, state, graph, frame, node, settings.allowedTools);
    if (outcome) return outcome;
  }
  state.report = reportFor(state, "Stopped: the runner hit its internal step guard.");
  await saveFailureReport(actor, state);
  return { status: "failed", state };
}

function currentNode(frame: Frame): string | null {
  if (frame.parallel) {
    const lane = frame.parallel.lanes.find((item) => !item.done && item.cursor);
    return lane?.cursor || null;
  }
  return frame.cursor;
}

async function executeNode(
  actor: Actor,
  state: RunState,
  graph: Graph,
  frame: Frame,
  node: FlowNode,
  allowedTools: string[],
): Promise<AdvanceResult | null> {
  if (node.type === "trigger") {
    event(state, { kind: "node", nodeId: node.id, summary: node.text });
    moveOn(graph, frame, node);
    return null;
  }
  if (node.type === "end") {
    event(state, { kind: "node", nodeId: node.id, summary: node.text });
    if (frame.parallel) markLaneDone(frame);
    else frame.cursor = null;
    return null;
  }
  if (node.type === "goto") {
    const limit = loopLimit(graph, node);
    const used = frame.loops[node.id] || 0;
    const target = gotoTarget(graph, node);
    if (!target) {
      state.report = `Goto ${node.id} points nowhere.`;
      return { status: "failed", state };
    }
    if (used >= limit) {
      event(state, {
        kind: "decision",
        nodeId: node.id,
        summary: `Loop bound reached (${limit}). Leaving the loop instead of jumping to ${target}.`,
      });
      moveOn(graph, frame, node);
      return null;
    }
    frame.loops[node.id] = used + 1;
    event(state, { kind: "node", nodeId: node.id, summary: `${node.text} (round ${used + 1} of ${limit})` });
    setCursor(frame, target);
    return null;
  }
  if (node.type === "decision") {
    const choice = await chooseBranch(node, state);
    state.tokens += choice.tokens;
    const labels = node.branches || [];
    const index = Math.max(0, labels.findIndex((label) => label === choice.branch));
    event(state, {
      kind: "decision",
      nodeId: node.id,
      summary: `${node.text} → ${labels[index] || choice.branch}. ${choice.reason}`,
    });
    const head = branchHead(graph, node.id, index);
    if (head) setCursor(frame, head);
    else moveOn(graph, frame, node);
    return null;
  }
  if (node.type === "parallel") {
    const labels = node.branches || [];
    frame.parallel = {
      nodeId: node.id,
      lanes: labels.map((_, branch) => {
        const head = branchHead(graph, node.id, branch);
        return { branch, cursor: head, done: !head };
      }),
    };
    frame.cursor = node.id;
    event(state, { kind: "node", nodeId: node.id, summary: `${node.text} (${labels.length} paths, join when all finish)` });
    if (frame.parallel.lanes.every((lane) => lane.done)) {
      frame.parallel = null;
      frame.cursor = nextAfter(graph, node.id);
    }
    return null;
  }
  if (node.type === "wait" || looksHuman(node)) {
    const question = node.type === "wait" ? `Wait step: ${node.text}. Mark it done when the wait is over.` : node.text;
    state.pending = { kind: node.type === "wait" ? "wait" : "human", nodeId: node.id, question, checklist: true };
    state.checklist.push({ nodeId: node.id, text: node.text, done: false });
    event(state, { kind: "human", nodeId: node.id, summary: question });
    return { status: node.type === "wait" ? "waiting_human" : "waiting_human", state };
  }

  const linked = linkedFlowName(node);
  if (linked) {
    const target = state.flowSet.find((flow) => (flow.name || "").toLowerCase() === linked.toLowerCase());
    if (!target) {
      state.report = `Linked flow “${linked}” is not in this flow set.`;
      return { status: "failed", state };
    }
    event(state, { kind: "node", nodeId: node.id, summary: `Entering linked flow “${linked}”.` });
    moveOn(graph, frame, node);
    const child = buildGraph(target);
    state.frames.push({ flowName: child.name, cursor: child.start, parallel: null, loops: {}, visits: {} });
    return null;
  }

  const plan = await planStep(node, state);
  state.tokens += plan.tokens;
  if (plan.askHuman) {
    state.pending = { kind: "human", nodeId: node.id, question: plan.askHuman, checklist: false };
    event(state, { kind: "human", nodeId: node.id, summary: plan.askHuman });
    return { status: "waiting_human", state };
  }
  for (const tool of plan.tools) {
    const allowed = allowedTools.includes(tool.name) || state.approvedTools.includes(tool.name);
    if (isRisky(tool.name) && !allowed) {
      state.pending = {
        kind: "approval",
        nodeId: node.id,
        tool: tool.name,
        reason: `Step “${node.text}” wants ${tool.name}, which is off until you approve it.`,
        args: tool.args,
      };
      event(state, { kind: "approval", nodeId: node.id, summary: state.pending.reason, detail: { tool: tool.name } });
      return { status: "waiting_approval", state };
    }
    if (!allowedTools.includes(tool.name) && !isRisky(tool.name) && !state.approvedTools.includes(tool.name)) {
      event(state, { kind: "tool", nodeId: node.id, summary: `${tool.name} is disabled by the operator.` });
      continue;
    }
    try {
      const result = await runTool(actor, tool.name, tool.args);
      state.evidence.push(`${tool.name}: ${JSON.stringify(result).slice(0, 500)}`);
      event(state, { kind: "tool", nodeId: node.id, summary: `${tool.name} finished`, detail: result });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Tool failed";
      state.evidence.push(`${tool.name} failed: ${message}`);
      event(state, { kind: "tool", nodeId: node.id, summary: `${tool.name} failed: ${message}` });
    }
  }
  event(state, { kind: "node", nodeId: node.id, summary: plan.summary });
  state.evidence.push(plan.summary);
  moveOn(graph, frame, node);
  return null;
}

function setCursor(frame: Frame, nodeId: string) {
  if (frame.parallel) {
    const lane = frame.parallel.lanes.find((item) => !item.done && item.cursor);
    if (lane) lane.cursor = nodeId;
    return;
  }
  frame.cursor = nodeId;
}

function moveOn(graph: Graph, frame: Frame, node: FlowNode) {
  if (frame.parallel) {
    const lane = frame.parallel.lanes.find((item) => !item.done && item.cursor === node.id);
    if (!lane) return;
    if (node.type === "end" || laneFinished(graph, frame.parallel.nodeId, node.id)) {
      lane.done = true;
      lane.cursor = null;
    } else {
      lane.cursor = nextInLane(graph, frame.parallel.nodeId, node.id);
      if (!lane.cursor) lane.done = true;
    }
    if (frame.parallel.lanes.every((item) => item.done)) {
      const parallelId = frame.parallel.nodeId;
      frame.parallel = null;
      frame.cursor = nextAfter(graph, parallelId);
    }
    return;
  }
  frame.cursor = node.type === "end" ? null : nextAfter(graph, node.id);
}

function markLaneDone(frame: Frame) {
  const lane = frame.parallel?.lanes.find((item) => !item.done);
  if (lane) {
    lane.done = true;
    lane.cursor = null;
  }
}

async function saveFailureReport(actor: Actor, state: RunState) {
  if (state.evidence.some((item) => item.startsWith("report:"))) return;
  const note = await createPersonalNote(actor, {
    title: `Run report: ${state.frames[0]?.flowName || "flow"}`,
    body: clipReport(state.report || "Run failed."),
    folder: "Runs",
    tags: ["runner", "report"],
    source: "runner",
  });
  state.evidence.push(`report:${note.id}`);
}

async function finishFrame(actor: Actor, state: RunState): Promise<AdvanceResult | null> {
  if (state.frames.length > 1) {
    const done = state.frames.pop();
    event(state, { kind: "status", summary: `Finished linked flow “${done?.flowName}”.` });
    return null;
  }
  state.report = reportFor(state, "Run completed.");
  const note = await createPersonalNote(actor, {
    title: `Run report: ${state.frames[0]?.flowName || "flow"}`,
    body: clipReport(state.report),
    folder: "Runs",
    tags: ["runner", "report"],
    source: "runner",
  });
  event(state, { kind: "status", summary: `Saved the run report as personal note ${note.id}.` });
  state.evidence.push(`report:${note.id}`);
  return { status: "completed", state };
}

export function applyHumanAnswer(state: RunState, answer: string, done: boolean) {
  const pending = state.pending;
  if (!pending || (pending.kind !== "human" && pending.kind !== "wait")) {
    throw new AppError(409, "not_waiting", "This run is not waiting for a person");
  }
  const item = state.checklist.find((entry) => entry.nodeId === pending.nodeId && !entry.done);
  if (item && done) item.done = true;
  state.evidence.push(`Human: ${answer || (done ? "done" : "noted")}`);
  event(state, { kind: "human", nodeId: pending.nodeId, summary: answer || "Marked done" });
  state.pending = null;
  const frame = frameOf(state);
  const graph = graphOf(state, frame);
  const node = graph.nodes.get(pending.nodeId);
  if (node) moveOn(graph, frame, node);
}

export function applyApproval(state: RunState, approve: boolean) {
  const pending = state.pending;
  if (!pending || pending.kind !== "approval") throw new AppError(409, "not_waiting", "This run is not waiting for approval");
  if (approve) state.approvedTools.push(pending.tool);
  event(state, {
    kind: "approval",
    nodeId: pending.nodeId,
    summary: approve ? `Approved ${pending.tool} for this run.` : `Denied ${pending.tool}. The step continues without it.`,
  });
  if (!approve) {
    state.pending = null;
    const frame = frameOf(state);
    const graph = graphOf(state, frame);
    const node = graph.nodes.get(pending.nodeId);
    if (node) {
      event(state, { kind: "node", nodeId: node.id, summary: `Skipped ${pending.tool} and continued.` });
      moveOn(graph, frame, node);
    }
    return;
  }
  state.pending = null;
}

function pendingStatus(pending: Pending): RunStatus {
  return pending.kind === "approval" ? "waiting_approval" : "waiting_human";
}

function budgetExceeded(state: RunState) {
  if (state.steps >= state.budget.maxSteps) return true;
  if (state.tokens >= state.budget.maxTokens) return true;
  return Date.now() - Date.parse(state.startedAt) >= state.budget.maxMs;
}

function clipReport(report: string) {
  return report.length > 49000 ? `${report.slice(0, 48900)}\n\n[report truncated]` : report;
}

function reportFor(state: RunState, headline: string) {
  const lines = [
    `# ${headline}`,
    "",
    `Goal: ${state.goal}`,
    `Steps: ${state.steps}. Tokens: ${state.tokens}.`,
    "",
    "## Transcript",
    ...state.transcript.map((item) => `- ${item.kind}${item.nodeId ? ` ${item.nodeId}` : ""}: ${item.summary}`),
  ];
  if (state.lessonsUsed.length) {
    lines.push("", "## Lessons used", ...state.lessonsUsed.map((lesson) => `- ${lesson.body}`));
  }
  return lines.join("\n");
}

export function lessonFromRun(state: RunState, status: RunStatus): { kind: string; body: string } {
  const decisions = state.transcript.filter((item) => item.kind === "decision").map((item) => item.summary);
  return {
    kind: status === "completed" ? "worked" : "failed",
    body: `${status === "completed" ? "Worked" : "Did not finish"}: ${state.goal}. ${decisions.slice(-3).join(" ")}`.slice(0, 800),
  };
}

export function newLessonId() {
  return newId();
}
