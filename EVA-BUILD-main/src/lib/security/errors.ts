export class EvaError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function toUserErrorResponse(
  err: unknown,
  fallback = "Something went wrong. Please try again."
) {
  if (err instanceof EvaError) {
    return {
      status: err.status,
      body: { error: err.message, code: err.code },
    };
  }
  console.error("[EVA API Error]", err instanceof Error ? err.message : err);
  return {
    status: 500,
    body: { error: fallback, code: "INTERNAL_ERROR" },
  };
}
