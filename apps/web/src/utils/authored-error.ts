const AUTHORED_ERROR_CODES = new Set(["CONFLICT", "FORBIDDEN"]);

/** The server's own user-facing message, when the error carries one. */
export function authoredErrorMessage(error: unknown): string | null {
  const candidate = error as { data?: { code?: string }; message?: string };
  return candidate.data?.code &&
    AUTHORED_ERROR_CODES.has(candidate.data.code) &&
    candidate.message
    ? candidate.message
    : null;
}
