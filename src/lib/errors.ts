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
    return Response.json(errorBody(error, requestId), {
      status: error.status,
      headers: { "cache-control": "private, no-store" },
    });
  }
  console.error(error);
  return Response.json(
    errorBody(new AppError(500, "internal_error", "Something went wrong"), requestId),
    { status: 500, headers: { "cache-control": "private, no-store" } },
  );
}
