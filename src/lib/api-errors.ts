/**
 * Reading failed requests: the HTTP status and any message the server sent.
 *
 * Works with the errors the library sees in practice:
 * - axios-style errors (`error.response.status`, `error.response.data`)
 * - tus upload errors (`error.originalResponse.getStatus()`)
 * - Uppy's wrapped upload errors, which only keep the tus message as text in
 *   `details` ("... response code: 403, ...")
 */

type ErrorLike = {
  status?: unknown;
  statusCode?: unknown;
  message?: unknown;
  details?: unknown;
  response?: { status?: unknown; data?: unknown };
  originalResponse?: { getStatus?: () => unknown };
};

const asErrorLike = (error: unknown): ErrorLike | null =>
  error && typeof error === "object" ? (error as ErrorLike) : null;

const asStatus = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isInteger(value) && value >= 100 && value <= 599
    ? value
    : undefined;

/** The HTTP status of a failed request, if the error carries one. */
export function getErrorStatus(error: unknown): number | undefined {
  const err = asErrorLike(error);
  if (!err) return undefined;

  const fromFields =
    asStatus(err.response?.status) ??
    asStatus(typeof err.originalResponse?.getStatus === "function" ? err.originalResponse.getStatus() : undefined) ??
    asStatus(err.status) ??
    asStatus(err.statusCode);
  if (fromFields !== undefined) return fromFields;

  for (const text of [err.details, err.message]) {
    if (typeof text !== "string") continue;
    const match = text.match(/response code: (\d{3})\b/);
    if (match) return Number(match[1]);
  }
  return undefined;
}

/** True when the server refused the request because of the user's permissions (403). */
export function isPermissionDenied(error: unknown): boolean {
  return getErrorStatus(error) === 403;
}

/**
 * The message the server sent with a refused request (400, 409 or 422): the
 * first validation error if there is one, otherwise its `message`. Undefined
 * for other failures, so server errors (5xx) never reach the user verbatim.
 */
export function getServerErrorMessage(error: unknown): string | undefined {
  const status = getErrorStatus(error);
  if (status !== 400 && status !== 409 && status !== 422) return undefined;

  const data = asErrorLike(error)?.response?.data;
  if (!data || typeof data !== "object") return undefined;
  const { errors, message } = data as { errors?: unknown; message?: unknown };

  if (errors && typeof errors === "object") {
    for (const value of Object.values(errors as Record<string, unknown>)) {
      const first = Array.isArray(value) ? value[0] : value;
      if (typeof first === "string" && first.trim()) return first;
    }
  }
  return typeof message === "string" && message.trim() ? message : undefined;
}

/**
 * The message to show for a failed action: the permission message when the
 * server refused it with 403, otherwise `fallback`.
 */
export function describeActionError(
  error: unknown,
  fallback: string,
  permissionMessage: string,
): string {
  return isPermissionDenied(error) ? permissionMessage : fallback;
}
