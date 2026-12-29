import { handleMcp } from "@/lib/mcp";
import { jsonError, AppError } from "@/lib/errors";
import { newId } from "@/lib/ids";
import { rateLimit } from "@/lib/rate-limit";
import { resolveActor } from "@/lib/users";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = newId();
  try {
    const actor = await resolveActor(request);
    rateLimit(`mcp:${actor.user.id}:${actor.tokenId || "session"}`, 60);
    const body = await request.json();
    if (Array.isArray(body)) {
      const results = [];
      for (const message of body) results.push(await handleMcp(actor, message));
      return Response.json(results, { headers: { "cache-control": "private, no-store" } });
    }
    const result = await handleMcp(actor, body);
    return Response.json(result, { headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return jsonError(new AppError(400, "invalid_json", "Invalid JSON"), requestId);
    }
    return jsonError(error, requestId);
  }
}

export async function GET() {
  return Response.json(
    {
      name: "Shared Core Vault MCP",
      transport: "streamable-http",
      endpoint: "/api/mcp",
      auth: "Authorization: Bearer <scoped token>",
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
