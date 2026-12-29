export type FlowNode = {
  id: string;
  type: string;
  text: string;
  parent?: string;
  branch?: number;
  branches?: string[];
  goto?: string;
  join?: string;
  runs_flow?: string;
};

export type FlowEdge = { from: string; to: string; type: string; label?: string };

export type FlowDoc = {
  format?: string;
  name?: string;
  start?: string;
  nodes?: FlowNode[];
  edges?: FlowEdge[];
  flows?: FlowDoc[];
};

export type RunStatus =
  | "running"
  | "paused"
  | "waiting_human"
  | "waiting_approval"
  | "completed"
  | "failed"
  | "cancelled";

export type TranscriptEvent = {
  at: string;
  kind: "node" | "decision" | "tool" | "human" | "approval" | "lesson" | "status" | "budget";
  nodeId?: string;
  summary: string;
  detail?: unknown;
};

export type Pending =
  | { kind: "human"; nodeId: string; question: string; checklist: boolean }
  | { kind: "approval"; nodeId: string; tool: string; reason: string; args: Record<string, unknown> }
  | { kind: "wait"; nodeId: string; question: string };

export type Lane = { branch: number; cursor: string | null; done: boolean };

export type Frame = {
  flowName: string;
  cursor: string | null;
  parallel: { nodeId: string; lanes: Lane[] } | null;
  loops: Record<string, number>;
  visits: Record<string, number>;
};

export type Budget = { maxSteps: number; maxTokens: number; maxMs: number };

export type RunState = {
  goal: string;
  context: string;
  choices: Record<string, string[]>;
  frames: Frame[];
  evidence: string[];
  transcript: TranscriptEvent[];
  pending: Pending | null;
  approvedTools: string[];
  budget: Budget;
  steps: number;
  tokens: number;
  startedAt: string;
  pausedAt?: string | null;
  lessonsUsed: { id: string; kind: string; body: string }[];
  checklist: { nodeId: string; text: string; done: boolean }[];
  flowSet: FlowDoc[];
  report: string;
};

export const SAFE_TOOLS = ["vault_search", "vault_read", "consult_manual", "write_staging_note", "ask_human"] as const;
export const RISKY_TOOLS = ["fetch_link", "http_request", "shell", "mcp_call"] as const;
export type ToolName = (typeof SAFE_TOOLS)[number] | (typeof RISKY_TOOLS)[number];
