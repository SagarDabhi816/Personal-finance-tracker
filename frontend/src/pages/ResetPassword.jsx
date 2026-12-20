import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import * as Yup from "yup";
import api from "../api/axios.js";
import PageMeta from "../components/common/PageMeta.tsx";
import { showToast } from "../components/toaster/Toaster.tsx";
import AuthPageHeader from "../components/auth/AuthPageHeader.tsx";
import { getAuthPalette } from "../components/auth/authPalette.ts";
import { useTheme } from "../context/ThemeContext.tsx";

// ---------------------------------------------------------------------------
// Validation — mirrors the existing backend rules (min 6, max 128)
// ---------------------------------------------------------------------------
const resetSchema = Yup.object({
  password: Yup.string()
    .required("New password is required")
    .min(6, "Password must be at least 6 characters")
    .max(128, "Password is too long"),
  confirmPassword: Yup.string()
    .required("Please confirm your password")
    .oneOf([Yup.ref("password")], "Passwords do not match"),
});

// ---------------------------------------------------------------------------
// Design-token palette — identical to Login.jsx
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Reusable styled password input — same look as Login page
// ---------------------------------------------------------------------------
function PasswordField({
  id,
  label,
  placeholder,
  value,
  onChange,
  showPw,
  onToggle,
  error,
  palette,
  isDark,
}) {
  const C = palette;
  const baseInputStyle = {
    width: "100%",
    height: 40,
    paddingLeft: 40,
    paddingRight: 42,
    background: error
      ? isDark
        ? "#2D1B25"
        : "#FFF5F5"
      : C.surfaceContainerLow,
    color: C.onSurface,
    fontSize: 14,
    lineHeight: "20px",
    letterSpacing: showPw ? "normal" : "0.2em",
    borderRadius: 8,
    border: error ? `1.5px solid ${C.error}` : "1.5px solid transparent",
    outline: "none",
    boxSizing: "border-box",
    transition: "all 0.15s ease",
    fontFamily: "inherit",
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        style={{
          fontSize: 13,
          lineHeight: "18px",
          fontWeight: 500,
          letterSpacing: "0.01em",
          color: C.onSurface,
        }}
      >
        {label}
      </label>

      <div className="relative flex items-center">
        {/* Lock icon */}
        <span
          className="material-symbols-outlined pointer-events-none absolute left-3"
          style={{ fontSize: 18, color: C.onSurfaceVariant }}
        >
          lock
        </span>

        <input
          id={id}
          type={showPw ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required
          autoComplete="new-password"
          style={baseInputStyle}
          onFocus={(e) => {
            e.target.style.background = C.surfaceContainerLowest;
            e.target.style.border = `1.5px solid ${C.primary}`;
            e.target.style.boxShadow = C.focusShadow;
          }}
          onBlur={(e) => {
            e.target.style.background = error
              ? isDark
                ? "#2D1B25"
                : "#FFF5F5"
              : C.surfaceContainerLow;
            e.target.style.border = error
              ? `1.5px solid ${C.error}`
              : "1.5px solid transparent";
            e.target.style.boxShadow = "none";
          }}
        />

        {/* Visibility toggle */}
        <button
          type="button"
          aria-label="Toggle password visibility"
          onClick={onToggle}
          style={{
            position: "absolute",
            right: 10,
            padding: 4,
            background: "transparent",
            border: "none",
            cursor: "pointer",
            color: C.onSurfaceVariant,
            display: "flex",
            alignItems: "center",
            transition: "color 0.15s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = C.onSurface)}
          onMouseLeave={(e) =>
            (e.currentTarget.style.color = C.onSurfaceVariant)
          }
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
            {showPw ? "visibility_off" : "visibility"}
          </span>
        </button>
      </div>

      {error && (
        <span style={{ fontSize: 12, color: C.error, fontWeight: 500 }}>
          {error}
        </span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
export default function ResetPassword() {
  const { resolvedTheme } = useTheme();
  const C = getAuthPalette(resolvedTheme);
  const isDark = resolvedTheme === "dark";
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // -------------------------------------------------------------------------
  // Validation
  // -------------------------------------------------------------------------
  const validate = async () => {
    try {
      await resetSchema.validate(
        { password, confirmPassword },
        { abortEarly: false },
      );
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
      const response = await api.post(`/auth/reset-password/${token}`, {
        password,
      });
      showToast({
        message: response.data?.message || "Password reset successfully.",
        type: "success",
      });
      navigate("/login", { replace: true });
    } catch (error) {
      showToast({
        message:
          error.response?.data?.message ||
          "Unable to reset password. The link may have expired.",
        type: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <>
      <PageMeta
        title="Finflow | Reset Password"
        description="Choose a new password for your Finflow account"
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
        {/* Ambient background glows — identical positions to Login */}
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          {/* Top-left blue glow */}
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
          {/* Bottom-right teal glow */}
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
              opacity: isDark ? 0.15 : 0.35,
            }}
          />
          {/* Centre wash */}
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
              {/* Card wrapper with ambient brand glows */}
              <div className="relative w-full max-w-120">
                {/* Card-level ambient glows */}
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

                {/* -------------------------------------------------------- */}
                {/* Authentication Card — same style as Login               */}
                {/* -------------------------------------------------------- */}
                <div
                  className="relative flex flex-col rounded-xl border"
                  style={{
                    background: C.surfaceContainerLowest,
                    padding: "clamp(1.5rem, 4vw, 2.5rem)",
                    borderColor: isDark ? "#2D3A54" : "transparent",
                    boxShadow: C.cardShadow,
                  }}
                >
                  {/* ---------------------------------------------------- */}
                  {/* Branding section                                       */}
                  {/* ---------------------------------------------------- */}
                  <div className="mb-8 flex flex-col items-center text-center">
                    {/* Logo with glow */}
                    <div className="group relative mb-5 cursor-pointer">
                      <div
                        className="absolute inset-0 rounded-full transition-opacity duration-500 group-hover:opacity-90"
                        style={{
                          background: C.secondaryContainer,
                          filter: "blur(20px)",
                          opacity: 0.6,
                        }}
                      />
                      <img
                        src="logos/finflow-logo.svg"
                        alt="Finflow Logo"
                        className="relative object-contain transition-transform duration-300 group-hover:scale-105"
                        style={{ width: 90, height: 90 }}
                      />
                    </div>

                    {/* Category pill */}
                    <span
                      className="mb-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 uppercase"
                      style={{
                        background: C.surfaceContainer,
                        color: C.secondary,
                        fontSize: 11,
                        lineHeight: "14px",
                        letterSpacing: "0.04em",
                        fontWeight: 600,
                      }}
                    >
                      <span
                        className="inline-block rounded-full"
                        style={{ width: 6, height: 6, background: C.secondary }}
                      />
                      Account Security
                    </span>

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
                      Create a New Password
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
                      Choose a strong password to securely access your personal
                      finance account.
                    </p>
                  </div>

                  {/* ---------------------------------------------------- */}
                  {/* Password form                                          */}
                  {/* ---------------------------------------------------- */}
                  <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="flex flex-col gap-4"
                  >
                    {/* New password */}
                    <PasswordField
                      id="new-password"
                      label="New Password"
                      placeholder="Enter your new password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      showPw={showPassword}
                      onToggle={() => setShowPassword((v) => !v)}
                      error={errors.password}
                      palette={C}
                      isDark={isDark}
                    />

                    {/* Confirm password */}
                    <PasswordField
                      id="confirm-password"
                      label="Confirm New Password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      showPw={showConfirm}
                      onToggle={() => setShowConfirm((v) => !v)}
                      error={errors.confirmPassword}
                      palette={C}
                      isDark={isDark}
                    />

                    {/* Password hint */}
                    <p
                      style={{
                        fontSize: 12,
                        lineHeight: "16px",
                        color: C.onSurfaceVariant,
                        marginTop: -4,
                      }}
                    >
                      Minimum 6 characters.
                    </p>

                    {/* Primary CTA — same gradient button as Login */}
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
                            {isSubmitting ? "Resetting…" : "Reset Password"}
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

                  {/* ---------------------------------------------------- */}
                  {/* Trust credentials bar — same as Login               */}
                  {/* ---------------------------------------------------- */}
                  {/* <div
                    className="mt-8 flex items-center justify-between rounded-xl px-4 py-3"
                    style={{ background: C.surfaceContainerLow }}
                  >
                    <div
                      className="flex items-center gap-2"
                      style={{
                        fontSize: 11,
                        lineHeight: "14px",
                        fontWeight: 600,
                        color: C.onSurfaceVariant,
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
                        fontSize: 11,
                        lineHeight: "14px",
                        fontWeight: 600,
                        color: C.onSurfaceVariant,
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

          {/* ---- Footer (identical to Login) ----------------------------- */}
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
