"use client";

type Flow = {
  name?: string;
  format?: string;
  nodes?: { id: string; type: string; text: string }[];
  edges?: { from: string; to: string; type: string; label?: string }[];
  flows?: Flow[];
};

function OneFlow({ flow }: { flow: Flow }) {
  if (!flow?.nodes) return <p className="muted">No flow attached.</p>;
  return (
    <div className="flow">
      {flow.name ? <h3>{flow.name}</h3> : null}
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

export function FlowView({ flow }: { flow: Flow | null }) {
  if (flow?.format === "flow-set/1" && Array.isArray(flow.flows)) {
    return (
      <div className="stack">
        {flow.flows.map((item, index) => (
          <OneFlow key={`${item.name || "flow"}-${index}`} flow={item} />
        ))}
      </div>
    );
  }
  if (!flow?.nodes) return <p className="muted">No flow attached.</p>;
  return <OneFlow flow={flow} />;
}
