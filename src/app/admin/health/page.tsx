"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function HealthPage() {
  const [health, setHealth] = useState<unknown>(null);
  useEffect(() => {
    api("/admin/health").then(setHealth).catch(() => undefined);
  }, []);
  return (
    <div className="stack">
      <h1>Health</h1>
      <pre className="card" style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(health, null, 2)}</pre>
    </div>
  );
}
