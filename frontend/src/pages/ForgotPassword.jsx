import { useState } from "react";
import { Link } from "react-router-dom";
import * as Yup from "yup";
import api from "../api/axios";
import PageMeta from "../components/common/PageMeta.tsx";
import { showToast } from "../components/toaster/Toaster";
import AuthPageHeader from "../components/auth/AuthPageHeader";
import { getAuthPalette } from "../components/auth/authPalette";
import { useTheme } from "../context/ThemeContext";

// ---------------------------------------------------------------------------
// Validation — mirrors the existing backend rules
// ---------------------------------------------------------------------------
const forgotSchema = Yup.object({
  email: Yup.string()
    .trim()
    .email("Enter a valid email address")
    .required("Email is required")
    .max(254),
});

// ---------------------------------------------------------------------------
// Design-token palette — identical to Login.jsx and ResetPassword.jsx
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export default function ForgotPassword() {
  const { resolvedTheme } = useTheme();
  const C = getAuthPalette(resolvedTheme);
  const isDark = resolvedTheme === "dark";
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successEmail, setSuccessEmail] = useState(null); // non-null = show success state

  // -------------------------------------------------------------------------
  // Validation
  // -------------------------------------------------------------------------
  const validate = async () => {
    try {
      await forgotSchema.validate({ email }, { abortEarly: false });
      setErrors({});
      return true;
    } catch (err) {
      const fieldErrors = {};
      err.inner.forEach((e) => {
        fieldErrors[e.path] = e.message;
      });
      setErrors(fieldErrors);
      return false;
    }
  };

  // -------------------------------------------------------------------------
  // Submit — calls the same endpoint as the original component
  // -------------------------------------------------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    const valid = await validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      const response = await api.post("/auth/forgot-password", {
        email: email.trim().toLowerCase(),
      });
      showToast({
        message: response.data?.message || "Password reset instructions sent.",
        type: "success",
      });
      // Show inline success state (store submitted email for display)
      setSuccessEmail(email.trim().toLowerCase());
      setEmail("");
    } catch (error) {
      showToast({
        message:
          error.response?.data?.message ||
          "Unable to request a password reset.",
        type: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // -------------------------------------------------------------------------
  // Shared input focus / blur handlers
  // -------------------------------------------------------------------------
  const onFocus = (e) => {
    e.target.style.background = C.surfaceContainerLowest;
    e.target.style.border = `1.5px solid ${C.primary}`;
    e.target.style.boxShadow = C.focusShadow;
  };
  const onBlur = (hasError) => (e) => {
    e.target.style.background = hasError
      ? isDark
        ? "#2D1B25"
        : "#FFF5F5"
      : C.surfaceContainerLow;
    e.target.style.border = hasError
      ? `1.5px solid ${C.error}`
      : "1.5px solid transparent";
    e.target.style.boxShadow = "none";
  };

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <>
      <PageMeta
        title="Finflow | Forgot Password"
        description="Request a password reset link for your Finflow account"
      />

      {/* ------------------------------------------------------------------ */}
      {/* Full-page wrapper — same background + ambient glows as Login       */}
      {/* ------------------------------------------------------------------ */}
      <div
        className="relative min-h-screen overflow-x-hidden"
        style={{
          backgroundColor: C.background,
          fontFamily: "'Inter', 'Roboto', ui-sans-serif, system-ui, sans-serif",
          color: C.onSurface,
        }}
      >
        {/* Ambient background glows — identical to Login / ResetPassword */}
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div
            style={{
              position: "absolute",
              top: "-18%",
              left: "-10%",
              width: 580,
              height: 580,
              borderRadius: "50%",
              background: C.primaryFixed,
              filter: "blur(120px)",
              opacity: isDark ? 0.15 : 0.4,
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: "-20%",
              right: "-12%",
              width: 620,
              height: 620,
              borderRadius: "50%",
              background: C.secondaryContainer,
              filter: "blur(140px)",
              opacity: isDark ? 0.1 : 0.35,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              width: 720,
              height: 720,
              borderRadius: "50%",
              background: C.surfaceContainerLow,
              filter: "blur(100px)",
              opacity: 0.4,
            }}
          />
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Page shell: header + main + footer                               */}
        {/* ---------------------------------------------------------------- */}
        <div
          className="relative z-10 flex min-h-screen flex-col justify-between"
          style={{ padding: "clamp(1rem, 3vw, 2rem)" }}
        >
          <AuthPageHeader />

          {/* ---- Main ---------------------------------------------------- */}
          <main className="flex flex-1 w-full items-center justify-center py-8">
            <div className="flex w-full flex-col items-center justify-center">
              {/* Card wrapper with ambient glows */}
              <div className="relative w-full max-w-120">
                {/*Left-top , right-bottom corner Card-level ambient glows */}
                <div
                  className="pointer-events-none absolute -left-12 -top-10 h-64 w-64 rounded-full"
                  style={{
                    background: C.secondaryContainer,
                    filter: "blur(48px)",
                    opacity: isDark ? 0.15 : 0.4,
                  }}
                />
                <div
                  className="pointer-events-none absolute -bottom-8 -right-10 h-72 w-72 rounded-full"
                  style={{
                    background: C.primaryFixed,
                    filter: "blur(48px)",
                    opacity: isDark ? 0.2 : 0.45,
                  }}
                />

                {/* ------------------------------------------------------ */}
                {/* Authentication Card                                      */}
                {/* ------------------------------------------------------ */}
                <div
                  className="relative flex flex-col rounded-xl border overflow-hidden"
                  style={{
                    background: C.surfaceContainerLowest,
                    padding: "clamp(1.5rem, 4vw, 2.5rem)",
                    borderColor: isDark ? "#2D3A54" : "transparent",
                    boxShadow: C.cardShadow,
                  }}
                >
                  <div className="absolute rounded inset-x-0 top-0 h-1.5 bg-linear-to-r from-[#253C95] via-[#3F55AE] to-[#00696B] dark:from-[#B9C3FF] dark:via-[#7088FE] dark:to-[#44E2CD]" />

                  {/* ---------------------------------------------------- */}
                  {/* Branding section                                       */}
                  {/* ---------------------------------------------------- */}
                  <div className="mb-8 flex flex-col items-center text-center">
                    {/* Logo */}
                    <div className="group relative mb-5 cursor-pointer">
                      <img
                        src="logos/finflow-logo.svg"
                        alt="Finflow Logo"
                        className="relative object-contain transition-transform duration-300 group-hover:scale-105"
                        style={{ width: 90, height: 90 }}
                      />
                    </div>

                    {/* Headline */}
                    <h1
                      style={{
                        fontSize: 30,
                        lineHeight: "38px",
                        letterSpacing: "-0.02em",
                        fontWeight: 600,
                        color: C.onSurface,
                        margin: 0,
                      }}
                    >
                      Forgot Your Password?
                    </h1>

                    {/* Sub-headline */}
                    <p
                      style={{
                        fontSize: 14,
                        lineHeight: "20px",
                        color: C.onSurfaceVariant,
                        marginTop: 6,
                        maxWidth: 340,
                      }}
                    >
                      No worries. Enter the email address associated with your
                      account, and we&apos;ll help you reset your password.
                    </p>
                  </div>

                  {/* ---------------------------------------------------- */}
                  {/* SUCCESS STATE                                           */}
                  {/* ---------------------------------------------------- */}
                  {successEmail ? (
                    <div
                      className="flex flex-col items-center text-center rounded-xl p-6"
                      style={{ background: `${C.secondaryContainer}33` }}
                    >
                      {/* Checkmark circle */}
                      <div
                        className="flex items-center justify-center rounded-full mb-4"
                        style={{
                          width: 56,
                          height: 56,
                          background: C.secondary,
                          boxShadow: "0 4px 14px rgba(0,105,107,0.3)",
                        }}
                      >
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: 28, color: C.onSecondary }}
                        >
                          mark_email_read
                        </span>
                      </div>

                      <p
                        style={{
                          fontSize: 16,
                          lineHeight: "24px",
                          fontWeight: 600,
                          color: C.onSurface,
                          marginBottom: 8,
                        }}
                      >
                        Reset Link Sent
                      </p>
                      <p
                        style={{
                          fontSize: 13,
                          lineHeight: "18px",
                          color: C.onSurfaceVariant,
                          maxWidth: 300,
                          marginBottom: 20,
                        }}
                      >
                        If{" "}
                        <span style={{ fontWeight: 600, color: C.onSurface }}>
                          {successEmail}
                        </span>{" "}
                        is registered, password reset instructions have been
                        sent. Check your inbox or spam folder.
                      </p>

                      {/* Try another email */}
                      <button
                        type="button"
                        onClick={() => setSuccessEmail(null)}
                        className="inline-flex items-center gap-1"
                        style={{
                          background: "transparent",
                          border: "none",
                          cursor: "pointer",
                          color: C.primary,
                          fontSize: 13,
                          lineHeight: "18px",
                          fontWeight: 500,
                          fontFamily: "inherit",
                          transition: "text-decoration 0.15s",
                        }}
                        onMouseEnter={(e) =>
                          (e.currentTarget.style.textDecoration = "underline")
                        }
                        onMouseLeave={(e) =>
                          (e.currentTarget.style.textDecoration = "none")
                        }
                      >
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: 16 }}
                        >
                          sync
                        </span>
                        Try a different email
                      </button>
                    </div>
                  ) : (
                    /* ---------------------------------------------------- */
                    /* FORM STATE                                             */
                    /* ---------------------------------------------------- */
                    <form
                      onSubmit={handleSubmit}
                      noValidate
                      className="flex flex-col gap-4"
                    >
                      {/* Email field */}
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="forgot-email"
                          style={{
                            fontSize: 13,
                            lineHeight: "18px",
                            fontWeight: 500,
                            letterSpacing: "0.01em",
                            color: C.onSurface,
                          }}
                        >
                          Email Address
                        </label>

                        <div className="relative flex items-center">
                          {/* Email icon */}
                          <span
                            className="material-symbols-outlined pointer-events-none absolute left-3"
                            style={{ fontSize: 18, color: C.onSurfaceVariant }}
                          >
                            alternate_email
                          </span>

                          <input
                            id="forgot-email"
                            type="email"
                            autoComplete="email"
                            placeholder="Enter your registered email address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            style={{
                              width: "100%",
                              height: 40,
                              paddingLeft: 40,
                              paddingRight: 14,
                              background: errors.email
                                ? isDark
                                  ? "#2D1B25"
                                  : "#FFF5F5"
                                : C.surfaceContainerLow,
                              color: C.onSurface,
                              fontSize: 14,
                              lineHeight: "20px",
                              borderRadius: 8,
                              border: errors.email
                                ? `1.5px solid ${C.error}`
                                : "1.5px solid transparent",
                              outline: "none",
                              boxSizing: "border-box",
                              transition: "all 0.15s ease",
                              fontFamily: "inherit",
                            }}
                            onFocus={onFocus}
                            onBlur={onBlur(!!errors.email)}
                          />
                        </div>

                        {errors.email && (
                          <span
                            style={{
                              fontSize: 12,
                              color: C.error,
                              fontWeight: 500,
                            }}
                          >
                            {errors.email}
                          </span>
                        )}
                      </div>

                      {/* Primary CTA button — same gradient as Login / ResetPassword */}
                      <div style={{ paddingTop: 8 }}>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="group relative flex w-full items-center justify-center overflow-hidden rounded-lg"
                          style={{
                            height: 44,
                            background: isSubmitting
                              ? C.onSurfaceVariant
                              : C.primary,
                            border: "none",
                            color: C.onPrimary,
                            fontFamily: "inherit",
                            fontSize: 16,
                            lineHeight: "24px",
                            letterSpacing: "-0.01em",
                            fontWeight: 600,
                            cursor: isSubmitting ? "not-allowed" : "pointer",
                            boxShadow: isSubmitting ? "none" : C.actionShadow,
                            transition: "all 0.2s ease",
                            opacity: isSubmitting ? 0.8 : 1,
                          }}
                          onMouseEnter={(e) => {
                            if (!isSubmitting)
                              e.currentTarget.style.boxShadow =
                                C.actionHoverShadow;
                            if (!isSubmitting)
                              e.currentTarget.style.background =
                                C.primaryContainer;
                          }}
                          onMouseLeave={(e) => {
                            if (!isSubmitting)
                              e.currentTarget.style.boxShadow = C.actionShadow;
                            if (!isSubmitting)
                              e.currentTarget.style.background = C.primary;
                          }}
                        >
                          {/* Hover shine */}
                          <div
                            className="absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                            style={{ background: "rgba(255,255,255,0.08)" }}
                          />
                          <div className="relative flex items-center justify-center gap-2">
                            <span>
                              {isSubmitting ? "Sending…" : "Send Reset Link"}
                            </span>
                            {!isSubmitting && (
                              <span
                                className="material-symbols-outlined transition-transform duration-200 group-hover:translate-x-1"
                                style={{ fontSize: 18 }}
                              >
                                arrow_forward
                              </span>
                            )}
                          </div>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* ---------------------------------------------------- */}
                  {/* Trust credentials bar — same as Login / ResetPassword */}
                  {/* ---------------------------------------------------- */}
                  {/* <div
                    className="mt-8 flex items-center justify-between rounded-xl px-4 py-3"
                    style={{ background: C.surfaceContainerLow }}
                  >
                    <div
                      className="flex items-center gap-2"
                      style={{
                        fontSize: 11, lineHeight: "14px",
                        fontWeight: 600, color: C.onSurfaceVariant,
                      }}
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 16, color: C.secondary }}
                      >
                        verified_user
                      </span>
                      <span>End-to-End Encrypted</span>
                    </div>
                    <span
                      style={{ fontSize: 11, fontWeight: 600, color: C.outlineVariant }}
                    >
                      •
                    </span>
                    <div
                      className="flex items-center gap-2"
                      style={{
                        fontSize: 11, lineHeight: "14px",
                        fontWeight: 600, color: C.onSurfaceVariant,
                      }}
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 16, color: C.primary }}
                      >
                        security
                      </span>
                      <span>Secure HTTPS Connection</span>
                    </div>
                  </div> */}

                  {/* ---------------------------------------------------- */}
                  {/* Back-to-login navigation                               */}
                  {/* ---------------------------------------------------- */}
                  <div className="mt-6 text-center">
                    <p
                      style={{
                        fontSize: 14,
                        lineHeight: "20px",
                        color: C.onSurfaceVariant,
                        margin: 0,
                      }}
                    >
                      Remembered your password?{" "}
                      <Link
                        to="/login"
                        style={{
                          fontSize: 13,
                          lineHeight: "18px",
                          fontWeight: 600,
                          color: C.primary,
                          textDecoration: "none",
                          marginLeft: 4,
                        }}
                        onMouseEnter={(e) =>
                          (e.currentTarget.style.textDecoration = "underline")
                        }
                        onMouseLeave={(e) =>
                          (e.currentTarget.style.textDecoration = "none")
                        }
                      >
                        Back to Sign In
                      </Link>
                    </p>
                  </div>
                </div>
                {/* end card */}
              </div>
              {/* end card wrapper */}
            </div>
          </main>

          {/* ---- Footer (identical to Login / ResetPassword) ------------- */}
          <footer
            className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 py-4 sm:flex-row"
            style={{
              fontSize: 12,
              lineHeight: "16px",
              color: C.onSurfaceVariant,
            }}
          >
            <p style={{ margin: 0 }}>
              © 2027 Finflow Technologies. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              {[
                { label: "Privacy Policy" },
                { separator: true },
                { label: "Terms of Service" },
                { separator: true },
                { label: "Security" },
              ].map((item, i) =>
                item.separator ? (
                  <span key={i} style={{ color: C.outlineVariant }}>
                    •
                  </span>
                ) : (
                  <a
                    key={i}
                    href="#"
                    style={{
                      color: C.onSurfaceVariant,
                      textDecoration: "none",
                      transition: "color 0.15s",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.color = C.primary)
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.color = C.onSurfaceVariant)
                    }
                  >
                    {item.label}
                  </a>
                ),
              )}
            </div>
          </footer>
        </div>
        {/* end page shell */}
      </div>
    </>
  );
}
