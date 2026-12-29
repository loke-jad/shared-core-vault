"use client";

type Flow = {
  name?: string;
  nodes?: { id: string; type: string; text: string }[];
  edges?: { from: string; to: string; type: string; label?: string }[];
};

export function RunFlow({ flow, current }: { flow: Flow | null; current: string[] }) {
  if (!flow?.nodes) return <p className="muted">No flow attached.</p>;
  return (
    <div className="flow">
      {flow.name ? <h3>{flow.name}</h3> : null}
      {flow.nodes.map((node) => (
        <div key={node.id} className={`flow-node ${node.type === "decision" ? "decision" : ""} ${current.includes(node.id) ? "current" : ""}`}>
          <div className="meta">
            {node.id} · {node.type}
            {current.includes(node.id) ? " · current" : ""}
          </div>
          <div>{node.text}</div>
        </div>
      ))}
    </div>
  );
}
