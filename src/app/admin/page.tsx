"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function AdminHome() {
  const [health, setHealth] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Record<string, unknown>>("/admin/health").then(setHealth).catch((err: Error) => setError(err.message));
  }, []);

  return (
    <div className="stack">
      <h1>Control panel</h1>
      {error ? <div className="card">{error}</div> : null}
      <div className="grid cols-3">
        {[
          ["/admin/settings", "Server settings"],
          ["/admin/releases", "Core releases"],
          ["/admin/users", "Users"],
          ["/admin/review", "Review queue"],
          ["/admin/audit", "Audit log"],
          ["/admin/health", "Health"],
          ["/admin/housekeeping", "Housekeeping"],
          ["/admin/runner", "Flow runner"],
        ].map(([href, label]) => (
          <Link key={href} href={href} className="card">
            {label}
          </Link>
        ))}
      </div>
      {health ? (
        <pre className="card" style={{ whiteSpace: "pre-wrap" }}>
          {JSON.stringify(health, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}
