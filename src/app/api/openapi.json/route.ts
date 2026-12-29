import { openApiSpec } from "@/lib/openapi";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(openApiSpec, { headers: { "cache-control": "private, no-store" } });
}
