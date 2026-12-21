export const ADMIN_SIGN_IN_FAILURE_MESSAGE = "Invalid email or password.";

export function resolveSignInErrorMessage(
  status: number | undefined,
  apiMessage: string | string[] | undefined,
): string {
  if (status && status >= 500) {
    return "Sign-in failed on the server. Please wait a moment and try again.";
  }
  if (status === 401 || status === 403) {
    return ADMIN_SIGN_IN_FAILURE_MESSAGE;
  }
  if (typeof apiMessage === "string") {
    return apiMessage;
  }
  if (Array.isArray(apiMessage)) {
    return apiMessage.join(", ");
  }
  return ADMIN_SIGN_IN_FAILURE_MESSAGE;
}