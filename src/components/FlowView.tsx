"use client";

type Flow = {
  name?: string;
  nodes?: { id: string; type: string; text: string }[];
  edges?: { from: string; to: string; type: string; label?: string }[];
};

export function FlowView({ flow }: { flow: Flow | null }) {
  if (!flow?.nodes) return <p className="muted">No flow attached.</p>;
  return (
    <div className="flow">
      {flow.nodes.map((node) => {
        const outs = (flow.edges || []).filter((e) => e.from === node.id);
        return (
          <div key={node.id} className={`flow-node ${node.type === "decision" ? "decision" : ""}`}>
            <div className="meta">
              {node.id} · {node.type}
            </div>
            <div>{node.text}</div>
            {outs.length ? (
              <div className="muted" style={{ marginTop: 6, fontSize: "0.85rem" }}>
                {outs.map((e) => `${e.label || e.type} → ${e.to}`).join(" · ")}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
