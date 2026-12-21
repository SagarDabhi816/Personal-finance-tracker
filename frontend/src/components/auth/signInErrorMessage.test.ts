import { describe, expect, it } from "vitest";
import {
  ADMIN_SIGN_IN_FAILURE_MESSAGE,
  resolveSignInErrorMessage,
} from "./signInErrorMessage";

describe("resolveSignInErrorMessage", () => {
  it("masks 401 responses with a generic sign-in failure", () => {
    expect(
      resolveSignInErrorMessage(401, "Your account is inactive."),
    ).toBe(ADMIN_SIGN_IN_FAILURE_MESSAGE);
  });

  it("masks 403 responses with a generic sign-in failure", () => {
    expect(
      resolveSignInErrorMessage(
        403,
        "Customer accounts are not permitted to access the admin portal.",
      ),
    ).toBe(ADMIN_SIGN_IN_FAILURE_MESSAGE);
  });

  it("keeps the server error message for 5xx responses", () => {
    expect(resolveSignInErrorMessage(500, "Internal error")).toBe(
      "Sign-in failed on the server. Please wait a moment and try again.",
    );
  });

  it("falls back to generic when status is missing", () => {
    expect(resolveSignInErrorMessage(undefined, undefined)).toBe(
      ADMIN_SIGN_IN_FAILURE_MESSAGE,
    );
  });
});