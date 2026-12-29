const KINDS = new Set(["trigger", "step", "decision", "parallel", "wait", "end", "goto"]);
const FMT = /^flow\/[12]$/;

type FlowDoc = {
  format?: string;
  name?: string;
  nodes?: Array<Record<string, unknown>>;
  edges?: Array<Record<string, unknown>>;
  flows?: FlowDoc[];
};

export type FlowFinding = { file: string; flow: string; error: string };

function flowsOf(doc: FlowDoc): FlowDoc[] {
  if (doc.format === "flow-set/1" && Array.isArray(doc.flows)) return doc.flows;
  return [doc];
}

export function validateFlowDocument(file: string, raw: string): FlowFinding[] {
  const findings: FlowFinding[] = [];
  let doc: FlowDoc;
  try {
    doc = JSON.parse(raw) as FlowDoc;
  } catch (error) {
    return [{ file, flow: "-", error: `invalid JSON: ${error instanceof Error ? error.message : "parse error"}` }];
  }
  const flows = flowsOf(doc);
  if (doc.format === "flow-set/1" && flows.length > 100) {
    findings.push({ file, flow: "-", error: "flow-set has more than 100 flows" });
  }
  const names = new Set(flows.map((flow) => String(flow.name || "").trim().toLowerCase()));
  for (const flow of flows) {
    const name = typeof flow.name === "string" && flow.name.trim() ? flow.name : "<unnamed>";
    const err = (error: string) => findings.push({ file, flow: name, error });
    if (!FMT.test(String(flow.format))) err(`format must be flow/1 or flow/2, got ${String(flow.format)}`);
    const nodes = flow.nodes;
    if (!Array.isArray(nodes) || nodes.length === 0) {
      err("nodes must be a non-empty array");
      continue;
    }
    if (nodes.length > 500) err(`${nodes.length} nodes; importer keeps only the first 500`);
    const ids = new Map<string, Record<string, unknown>>();
    const pos = new Map<string, number>();
    nodes.forEach((node, index) => {
      const id = typeof node.id === "string" ? node.id : "";
      if (!id) err(`node #${index} has no string id`);
      else if (ids.has(id)) err(`duplicate id ${id}`);
      else {
        ids.set(id, node);
        pos.set(id, index);
      }
      if (!KINDS.has(String(node.type))) err(`${id} has invalid type ${String(node.type)}`);
      if (typeof node.text !== "string" || !node.text.trim()) err(`${id} has empty text`);
      else if (node.text.length > 400) err(`${id} text is longer than 400 chars`);
      if (node.type === "decision" || node.type === "parallel") {
        if (!Array.isArray(node.branches) || node.branches.some((label) => typeof label !== "string")) {
          err(`${id} branches must be an array of strings`);
        }
      }
      const call = typeof node.text === "string" ? node.text.match(/^run (?:the )?[\u201c"']([^\u201d"']+)[\u201d"'] flow\b/i) : null;
      if (node.type === "step" && call && !names.has(call[1].trim().toLowerCase())) {
        err(`${id} runs flow “${call[1]}” but no flow with that name is in the file`);
      }
    });
    for (const node of nodes) {
      if (typeof node.parent !== "string") continue;
      if (!ids.has(node.parent)) err(`${String(node.id)} parent ${node.parent} does not exist`);
      else if ((pos.get(node.parent) ?? 0) > (pos.get(String(node.id)) ?? 0)) {
        err(`${String(node.id)} appears before its parent ${node.parent}`);
      }
    }
    const edges = Array.isArray(flow.edges) ? flow.edges : [];
    const gotoTargets = new Map<string, string>();
    for (const edge of edges) {
      if (typeof edge.from !== "string" || typeof edge.to !== "string" || !ids.has(edge.from) || !ids.has(edge.to)) {
        err(`edge references a missing node`);
        continue;
      }
      if (edge.type === "loop" && ids.get(edge.from)?.type === "goto") gotoTargets.set(edge.from, edge.to);
    }
    for (const node of nodes) {
      if (node.type === "goto" && typeof node.id === "string" && !gotoTargets.has(node.id)) {
        err(`goto ${node.id} has no loop edge`);
      }
    }
  }
  return findings;
}
