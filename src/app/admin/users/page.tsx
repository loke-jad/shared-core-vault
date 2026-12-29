"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type User = { id: string; name: string; email: string; role: string; status: string; quota_notes: number; usage: { notes: number; annotations: number } };

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);

  async function load() {
    const data = await api<{ items: User[] }>("/admin/users");
    setUsers(data.items);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  return (
    <div className="stack">
      <h1>Users</h1>
      {users.map((user) => (
        <div key={user.id} className="card stack">
          <strong>{user.name}</strong>
          <div className="muted">{user.email} · {user.usage.notes} notes · {user.usage.annotations} annotations</div>
          <div className="row">
            <select
              value={user.role}
              onChange={async (e) => {
                await api(`/admin/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ role: e.target.value }) });
                await load();
              }}
            >
              <option value="user">user</option>
              <option value="reviewer">reviewer</option>
              <option value="admin">admin</option>
            </select>
            <select
              value={user.status}
              onChange={async (e) => {
                await api(`/admin/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ status: e.target.value }) });
                await load();
              }}
            >
              <option value="active">active</option>
              <option value="suspended">suspended</option>
            </select>
            <input
              type="number"
              defaultValue={user.quota_notes}
              onBlur={async (e) => {
                await api(`/admin/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ quota_notes: Number(e.target.value) }) });
                await load();
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
