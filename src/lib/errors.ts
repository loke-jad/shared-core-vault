export class AppError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function errorBody(error: AppError, requestId: string) {
  return {
    error: {
      code: error.code,
      message: error.message,
      details: error.details ?? null,
      request_id: requestId,
    },
  };
}

export function jsonError(error: unknown, requestId: string): Response {
  if (error instanceof AppError) {
    const headers: Record<string, string> = { "cache-control": "private, no-store" };
    if (error.status === 429) {
      const retryAfter =
        error.details && typeof error.details === "object" && "retry_after" in error.details
          ? Number((error.details as { retry_after?: unknown }).retry_after)
          : 60;
      headers["retry-after"] = String(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.ceil(retryAfter) : 60);
    }
    return Response.json(errorBody(error, requestId), {
      status: error.status,
      headers,
    });
  }
  console.error(error);
  return Response.json(
    errorBody(new AppError(500, "internal_error", "Something went wrong"), requestId),
    { status: 500, headers: { "cache-control": "private, no-store" } },
  );
}
