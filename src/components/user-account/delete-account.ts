/**
 * Rules of the built-in Delete My Account flow, kept free of React and of
 * imports so they can be tested on their own.
 *
 * Backend contract (nitx-backend, Modules/Auth, auth:sanctum, 5 calls a minute):
 *   POST /api/users/delete-account          emails a 6 digit code, valid 5 minutes
 *   POST /api/users/delete-account/confirm  { code } deletes the account at once
 */

export const DELETE_ACCOUNT_REQUEST_PATH = "/api/users/delete-account";
export const DELETE_ACCOUNT_CONFIRM_PATH = "/api/users/delete-account/confirm";
export const DELETE_ACCOUNT_CODE_LENGTH = 6;

/**
 * How long the "account deleted" message stays before the sign out, so the
 * user reads the outcome instead of a sudden redirect.
 */
export const DELETE_ACCOUNT_SIGN_OUT_DELAY_MS = 3500;

export type DeleteAccountStep = "request" | "confirm";

export function isCompleteDeleteAccountCode(code: string): boolean {
  return new RegExp(`^\\d{${DELETE_ACCOUNT_CODE_LENGTH}}$`).test(code.trim());
}

/** A 400 on the request call has one cause: a code from the last 5 minutes exists. */
export function isDeleteAccountCodeAlreadySent(
  step: DeleteAccountStep,
  status: number | undefined,
): boolean {
  return step === "request" && status === 400;
}

/**
 * The message for a failed call. The backend answers in English only, so the
 * status picks the text and the server's own message is never shown.
 */
export function deleteAccountErrorMessage(
  step: DeleteAccountStep,
  status: number | undefined,
  isRTL: boolean,
): string {
  if (status === 429) {
    return isRTL
      ? "محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى."
      : "Too many attempts. Wait a minute and try again.";
  }
  if (status === 401) {
    return isRTL
      ? "انتهت جلستك. سجّل الدخول مرة أخرى ثم أعد المحاولة."
      : "Your session has expired. Sign in again and retry.";
  }

  if (step === "request") {
    if (status === 400) {
      return isRTL
        ? "أُرسل رمز خلال آخر 5 دقائق. استخدم الرمز الموجود في بريدك، أو انتظر ثم اطلب رمزاً جديداً."
        : "A code was already sent in the last 5 minutes. Use the code in your email, or wait and ask for a new one.";
    }
    return isRTL
      ? "تعذر إرسال رمز التحقق. تحقق من اتصالك وحاول مرة أخرى."
      : "Could not send the verification code. Check your connection and try again.";
  }

  if (status === 400 || status === 422) {
    return isRTL
      ? "الرمز غير صحيح أو انتهت صلاحيته. تحقق منه وحاول مرة أخرى."
      : "That code is wrong or has expired. Check it and try again.";
  }
  return isRTL
    ? "تعذر حذف حسابك. لم يتغير شيء. حاول مرة أخرى."
    : "Could not delete your account. Nothing was changed. Try again.";
}

/**
 * Where the user goes once the account is gone: Auth's sign out, which drops
 * this account's dead session from the cookie. `authUser` is the account's
 * index; without one it is read from the first path segment, and when that is
 * not a number either, every account is signed out.
 */
export function deletedAccountSignOutUrl(
  authUrl: string | undefined,
  authUser: string | number | undefined,
  pathname?: string,
): string {
  const base = `${(authUrl ?? "").replace(/\/$/, "")}/signout`;
  const fromPath = pathname?.match(/^\/(\d+)(?:\/|$)/)?.[1];
  const session =
    authUser !== undefined && String(authUser).trim() !== "" ? String(authUser) : fromPath;
  return session === undefined ? base : `${base}?session=${encodeURIComponent(session)}`;
}
