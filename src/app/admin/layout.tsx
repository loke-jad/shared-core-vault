import { headers } from "next/headers";
import { AppError } from "@/lib/errors";
import { requireAdmin, resolveActor } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const headerList = await headers();
  const request = new Request("http://vault.local/admin", { headers: headerList });
  try {
    const actor = await resolveActor(request);
    requireAdmin(actor);
  } catch (error) {
    const message =
      error instanceof AppError && error.status === 401
        ? "Sign in required"
        : "Admin access required";
    return (
      <div className="card">
        <h1>{message}</h1>
        <p className="muted">The control panel is limited to the vault admin.</p>
      </div>
    );
  }
  return children;
}
