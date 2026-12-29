import { AppError } from "../errors";
import type { FlowDoc, FlowNode } from "./types";

export type Graph = {
  flow: FlowDoc;
  name: string;
  nodes: Map<string, FlowNode>;
  order: string[];
  start: string;
};

const LINK = /Run the [“"]([^”"]+)[”"] flow/i;

export function asFlowSet(doc: unknown): FlowDoc[] {
  if (!doc || typeof doc !== "object") throw new AppError(400, "invalid_flow", "Flow JSON is missing");
  const value = doc as FlowDoc;
  if (value.format === "flow-set/1" && Array.isArray(value.flows)) return value.flows;
  if (Array.isArray(value.nodes)) return [value];
  throw new AppError(400, "invalid_flow", "Flow must be flow/2 or flow-set/1");
}

export function selectFlow(set: FlowDoc[], flowName?: string): FlowDoc {
  if (flowName) {
    const match = set.find((flow) => (flow.name || "").toLowerCase() === flowName.toLowerCase());
    if (!match) throw new AppError(404, "not_found", `No flow named ${flowName}`);
    return match;
  }
  if (!set[0]) throw new AppError(400, "invalid_flow", "Flow set is empty");
  return set[0];
}

export function buildGraph(flow: FlowDoc): Graph {
  const nodes = new Map<string, FlowNode>();
  const order: string[] = [];
  for (const node of flow.nodes || []) {
    if (!node?.id || nodes.has(node.id)) continue;
    nodes.set(node.id, node);
    order.push(node.id);
  }
  const start = flow.start && nodes.has(flow.start) ? flow.start : order[0];
  if (!start) throw new AppError(400, "invalid_flow", "Flow has no nodes");
  return { flow, name: flow.name || "Imported flow", nodes, order, start };
}

export function linkedFlowName(node: FlowNode): string | null {
  if (node.runs_flow) return node.runs_flow;
  const match = node.text.match(LINK);
  return match ? match[1] : null;
}

export function childrenOf(graph: Graph, parent: string, branch?: number): FlowNode[] {
  return graph.order
    .map((id) => graph.nodes.get(id)!)
    .filter((node) => node.parent === parent && (branch === undefined || Number(node.branch || 0) === branch));
}

export function topLevel(graph: Graph): FlowNode[] {
  return graph.order.map((id) => graph.nodes.get(id)!).filter((node) => !node.parent);
}

export function gotoTarget(graph: Graph, node: FlowNode): string | null {
  const edge = (graph.flow.edges || []).find((item) => item.from === node.id && item.type === "loop");
  const target = edge?.to || node.goto || "";
  return target && graph.nodes.has(target) ? target : null;
}

export function loopLimit(graph: Graph, node: FlowNode): number {
  const texts = [node.text];
  let parent = node.parent ? graph.nodes.get(node.parent) : undefined;
  while (parent) {
    texts.push(parent.text);
    parent = parent.parent ? graph.nodes.get(parent.parent) : undefined;
  }
  const blob = texts.join(" ");
  const match = blob.match(/up to\s+(\d+)\s+(rounds?|times|tries|attempts|retries|turns)/i) || blob.match(/(\d+)\s+(rounds?|times|tries|attempts|retries|turns)/i);
  if (match) return Math.max(1, Number(match[1]));
  if (/\bmax\b|\blimit\b/i.test(blob)) return 4;
  return 6;
}

function siblings(graph: Graph, node: FlowNode): FlowNode[] {
  if (!node.parent) return topLevel(graph);
  return childrenOf(graph, node.parent, node.branch === undefined ? undefined : Number(node.branch));
}

export function nextAfter(graph: Graph, nodeId: string): string | null {
  const node = graph.nodes.get(nodeId);
  if (!node || node.type === "end") return null;
  const inside = childrenOf(graph, node.id).filter((child) => child.branch === undefined);
  if (inside[0] && node.type === "step") return inside[0].id;
  const group = siblings(graph, node);
  const index = group.findIndex((item) => item.id === node.id);
  if (index >= 0 && index < group.length - 1) return group[index + 1].id;
  if (node.parent) return nextAfter(graph, node.parent);
  return null;
}

export function branchHead(graph: Graph, parentId: string, branch: number): string | null {
  return childrenOf(graph, parentId, branch)[0]?.id || null;
}

export function laneFinished(graph: Graph, parallelId: string, nodeId: string): boolean {
  const next = nextInLane(graph, parallelId, nodeId);
  return next === null;
}

export function nextInLane(graph: Graph, parallelId: string, nodeId: string): string | null {
  const node = graph.nodes.get(nodeId);
  if (!node) return null;
  if (node.id === parallelId) return null;
  const inside = childrenOf(graph, node.id).filter((child) => child.branch === undefined);
  if (inside[0] && node.type === "step") return inside[0].id;
  const group = node.parent ? childrenOf(graph, node.parent, Number(node.branch || 0)) : [];
  const index = group.findIndex((item) => item.id === node.id);
  if (index >= 0 && index < group.length - 1) return group[index + 1].id;
  if (node.parent && node.parent !== parallelId) {
    const parent = graph.nodes.get(node.parent);
    if (parent && (parent.type === "decision" || parent.type === "parallel")) {
      return nextInLane(graph, parallelId, parent.id);
    }
    if (parent) return nextInLane(graph, parallelId, parent.id);
  }
  return null;
}

export function extractUrls(text: string): string[] {
  return [...text.matchAll(/https?:\/\/[^\s)|]+/g)].map((match) => match[0].replace(/[.,;]+$/, ""));
}

export function looksHuman(node: FlowNode): boolean {
  if (node.type === "wait") return true;
  return /\b(in person|wet[- ]signature|notarize|file your|pay the|call the|visit the|bring your|sign the|mail the|submit the form)\b/i.test(
    node.text,
  );
}
