import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import * as Yup from "yup";
import api from "../api/axios";
import { useAuth } from "../context/authStore";
import PageMeta from "../components/common/PageMeta.tsx";
import { showToast } from "../components/toaster/Toaster";
// import AuthPageHeader from "../components/auth/AuthPageHeader";
import { getAuthPalette } from "../components/auth/authPalette";
import { useTheme } from "../context/ThemeContext";
import finflowLogo from "../assets/logo/Mainlogo.png";
import AuthPageHeader from "../components/auth/AuthPageHeader.tsx";
import { GoogleLogin } from "@react-oauth/google";

// ---------------------------------------------------------------------------
// Yup validation schema (matches existing auth requirements)
// ---------------------------------------------------------------------------
const loginSchema = Yup.object({
  email: Yup.string()
    .trim()
    .email("Enter a valid email address")
    .required("Email is required"),
  password: Yup.string().required("Password is required"),
});

// ---------------------------------------------------------------------------
// Inline styles derived from the Stitch design-token palette
// (Tailwind v4 is used for most utilities; raw inline styles cover the
//  custom design-token values that are not part of the existing app theme.)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Main Login component
// ---------------------------------------------------------------------------
const Login = () => {
  const { login } = useAuth();
  const { resolvedTheme } = useTheme();
  const C = getAuthPalette(resolvedTheme);
  const isDark = resolvedTheme === "dark";
  const navigate = useNavigate();

  // Form state
  const [email, setEmail] = useState("sagardabhi802@gmail.com");
  const [password, setPassword] = useState("Admin@123");
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // -------------------------------------------------------------------------
  // Handlers
  // -------------------------------------------------------------------------
  const validate = async () => {
    try {
      await loginSchema.validate({ email, password }, { abortEarly: false });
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    const valid = await validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      const response = await api.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });
      const loggedIn = login(response.data);
      if (!loggedIn) throw new Error("Invalid login response");
      showToast({ message: "Logged in successfully", type: "success" });
      navigate("/app", { replace: true });
    } catch (error) {
      showToast({
        message:
          error.response?.data?.message || "Unable to login. Please try again.",
        type: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = useCallback(async (credentialResponse) => {
    try {
      const credential = credentialResponse.credential;

      if (!credential) {
        showToast("Google authentication failed.", "error");
        return;
      }

      setIsGoogleSubmitting(true);

      const response = await api.post("/auth/google", { credential });

      login(response.data);

      showToast("Login successful!", "success");
      navigate("/app", { replace: true });
    } catch (error) {
      showToast(
        error.response?.data?.message || "Google login failed.",
        "error",
      );
    } finally {
      setIsGoogleSubmitting(false);
    }
  }, [login, navigate]);

  const handleGoogleError = useCallback(() => {
    showToast("Google authentication failed.", "error");
  }, []);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <>
      <PageMeta
        title="Finflow | Sign In"
        description="Sign in to Finflow Personal Finance Management"
      />

      {/* ------------------------------------------------------------------ */}
      {/* Full-page wrapper — Stitch background + ambient glows              */}
      {/* ------------------------------------------------------------------ */}
      <div
        className="relative min-h-screen overflow-x-hidden"
        style={{
          backgroundColor: C.background,
          fontFamily: "'Inter', 'Roboto', ui-sans-serif, system-ui, sans-serif",
          color: C.onSurface,
        }}
      >
        {/* Ambient background glows */}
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
          <main className="flex flex-1 w-full items-center justify-center py-2">
            <div className="flex w-full flex-col items-center justify-center">
              {/* Card wrapper with ambient brand glows */}
              <div className="relative w-full max-w-120">
                {/* -------------------------------------------------------- */}
                {/* Authentication Card                                       */}
                {/* -------------------------------------------------------- */}
                <div
                  className="relative border flex flex-col overflow-hidden rounded-2xl"
                  style={{
                    background: C.surfaceContainerLowest,
                    padding: "clamp(1.5rem, 4vw, 2.5rem)",
                    borderColor: isDark ? "#2D3A54" : "transparent",

                    boxShadow: C.cardShadow,
                  }}
                >
                  {" "}
                  <div className="absolute rounded inset-x-0 top-0 h-1.5 bg-linear-to-r from-[#253C95] via-[#3F55AE] to-[#00696B] dark:from-[#B9C3FF] dark:via-[#7088FE] dark:to-[#44E2CD]" />
                  {/* ------------------------------------------------------ */}
                  {/* Brand logo presentation                                  */}
                  {/* ------------------------------------------------------ */}
                  <div className="flex flex-col items-center text-center">
                    {/* Logo with glow */}
                    <div className="group relative cursor-pointer">
                      <img
                        src={finflowLogo}
                        alt="Finflow Logo"
                        className="relative object-contain transition-transform duration-300 group-hover:scale-105"
                        style={{ width: 130, height: 130, borderRadius: "50%" }}
                      />
                    </div>

                    {/* Headline */}
                    <h1 className="text-[30px] leading-9.5 tracking-[-0.02em] font-semibold text-(--on-surface)">
                      Sign in to Finflow
                    </h1>
                  </div>
                  {/* Google Sign-In */}
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="flex min-h-11 w-full items-center justify-center">
                      <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={handleGoogleError}
                        theme={isDark ? "filled_black" : "outline"}
                        size="large"
                        shape="rectangular"
                        text="continue_with"
                        width={320}
                      />
                    </div>

                    <p
                      className="m-0 text-center text-[11px] leading-3.5"
                      style={{ color: C.outline }}
                    >
                      Sign in securely with your Google account
                    </p>
                  </div>
                  {/* Divider */}
                  <div className="relative my-6 flex items-center justify-center">
                    <div
                      className="h-px w-full"
                      style={{ background: C.surfaceContainerHigh }}
                    />
                    <span
                      className="absolute whitespace-nowrap px-3 text-[11px] font-semibold uppercase leading-3.5 tracking-[0.04em]"
                      style={{
                        background: C.surfaceContainerLowest,
                        color: C.onSurfaceVariant,
                      }}
                    >
                      Continue with email
                    </span>
                  </div>
                  {/* ------------------------------------------------------ */}
                  {/* Authentication form                                      */}
                  {/* ------------------------------------------------------ */}
                  <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="flex flex-col gap-4"
                  >
                    {/* Email field */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="finflow-email"
                        style={{
                          fontSize: 13,
                          lineHeight: "18px",
                          fontWeight: 500,
                          letterSpacing: "0.01em",
                          color: C.onSurface,
                        }}
                      >
                        Account Email
                      </label>
                      <div className="relative flex items-center">
                        <span
                          className="material-symbols-outlined pointer-events-none absolute left-3"
                          style={{ fontSize: 18, color: C.onSurfaceVariant }}
                        >
                          alternate_email
                        </span>
                        <input
                          id="finflow-email"
                          type="email"
                          autoComplete="email"
                          placeholder="you@finflow.io"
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
                              : `1.5px solid transparent`,
                            outline: "none",
                            boxSizing: "border-box",
                            transition: "all 0.15s ease",
                            fontFamily: "inherit",
                          }}
                          onFocus={(e) => {
                            e.target.style.background =
                              C.surfaceContainerLowest;
                            e.target.style.border = `1.5px solid ${C.primary}`;
                            e.target.style.boxShadow = C.focusShadow;
                          }}
                          onBlur={(e) => {
                            e.target.style.background = errors.email
                              ? isDark
                                ? "#2D1B25"
                                : "#FFF5F5"
                              : C.surfaceContainerLow;
                            e.target.style.border = errors.email
                              ? `1.5px solid ${C.error}`
                              : "1.5px solid transparent";
                            e.target.style.boxShadow = "none";
                          }}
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

                    {/* Password field */}
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="finflow-password"
                          style={{
                            fontSize: 13,
                            lineHeight: "18px",
                            fontWeight: 500,
                            letterSpacing: "0.01em",
                            color: C.onSurface,
                          }}
                        >
                          Password
                        </label>
                        <Link
                          to="/forgot-password"
                          style={{
                            fontSize: 13,
                            lineHeight: "18px",
                            fontWeight: 500,
                            color: C.primary,
                            textDecoration: "none",
                            transition: "color 0.15s",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.color = C.primaryContainer)
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.color = C.primary)
                          }
                        >
                          Forgot password?
                        </Link>
                      </div>

                      <div className="relative flex items-center">
                        <span
                          className="material-symbols-outlined pointer-events-none absolute left-3"
                          style={{ fontSize: 18, color: C.onSurfaceVariant }}
                        >
                          lock
                        </span>
                        <input
                          id="finflow-password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          placeholder="••••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          style={{
                            width: "100%",
                            height: 40,
                            paddingLeft: 40,
                            paddingRight: 42,
                            background: errors.password
                              ? isDark
                                ? "#2D1B25"
                                : "#FFF5F5"
                              : C.surfaceContainerLow,
                            color: C.onSurface,
                            fontSize: 14,
                            lineHeight: "20px",
                            letterSpacing: showPassword ? "normal" : "0.2em",
                            borderRadius: 8,
                            border: errors.password
                              ? `1.5px solid ${C.error}`
                              : "1.5px solid transparent",
                            outline: "none",
                            boxSizing: "border-box",
                            transition: "all 0.15s ease",
                            fontFamily: "inherit",
                          }}
                          onFocus={(e) => {
                            e.target.style.background =
                              C.surfaceContainerLowest;
                            e.target.style.border = `1.5px solid ${C.primary}`;
                            e.target.style.boxShadow = C.focusShadow;
                          }}
                          onBlur={(e) => {
                            e.target.style.background = errors.password
                              ? isDark
                                ? "#2D1B25"
                                : "#FFF5F5"
                              : C.surfaceContainerLow;
                            e.target.style.border = errors.password
                              ? `1.5px solid ${C.error}`
                              : "1.5px solid transparent";
                            e.target.style.boxShadow = "none";
                          }}
                        />
                        {/* Password visibility toggle */}
                        <button
                          type="button"
                          aria-label="Toggle password visibility"
                          onClick={() => setShowPassword((v) => !v)}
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
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.color = C.onSurface)
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.color = C.onSurfaceVariant)
                          }
                        >
                          <span
                            className="material-symbols-outlined"
                            style={{ fontSize: 18 }}
                          >
                            {showPassword ? "visibility_off" : "visibility"}
                          </span>
                        </button>
                      </div>
                      {errors.password && (
                        <span
                          style={{
                            fontSize: 12,
                            color: C.error,
                            fontWeight: 500,
                          }}
                        >
                          {errors.password}
                        </span>
                      )}
                    </div>

                    {/* Primary CTA button with gradient */}
                    <div style={{ paddingTop: 8 }}>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="group relative flex w-full items-center justify-center overflow-hidden rounded-lg"
                        style={{
                          height: 44,
                          background: isSubmitting
                            ? C.onSurfaceVariant
                            : `linear-gradient(90deg, ${C.primary} 0%, ${C.primaryContainer} 55%, ${C.secondary} 100%)`,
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
                          if (!isSubmitting) {
                            e.currentTarget.style.boxShadow =
                              C.actionHoverShadow;
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isSubmitting) {
                            e.currentTarget.style.boxShadow = C.actionShadow;
                          }
                        }}
                      >
                        {/* Hover shine overlay */}
                        <div
                          className="absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                          style={{ background: "rgba(255,255,255,0.08)" }}
                        />
                        <div className="relative flex items-center justify-center gap-2">
                          <span>
                            {isSubmitting
                              ? "Signing in…"
                              : "Authenticate Session"}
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
                  {/* ------------------------------------------------------ */}
                  {/* Trust credentials bar                                    */}
                  {/* ------------------------------------------------------ */}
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
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: C.outlineVariant,
                      }}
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
                  {/* ------------------------------------------------------ */}
                  {/* Registration link                                        */}
                  {/* ------------------------------------------------------ */}
                  <div className="mt-6 text-center">
                    <p
                      style={{
                        fontSize: 14,
                        lineHeight: "20px",
                        color: C.onSurfaceVariant,
                        margin: 0,
                      }}
                    >
                      New to Finflow?{" "}
                      <Link
                        to="/register"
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
                        Open an account
                      </Link>
                    </p>
                  </div>
                </div>
                {/* end card */}
              </div>
              {/* end card wrapper */}
            </div>
          </main>

          {/* ---- Footer -------------------------------------------------- */}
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
              <a
                href="#"
                style={{
                  color: C.onSurfaceVariant,
                  textDecoration: "none",
                  transition: "color 0.15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = C.primary)}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = C.onSurfaceVariant)
                }
              >
                Privacy Policy
              </a>
              <span style={{ color: C.outlineVariant }}>•</span>
              <a
                href="#"
                style={{
                  color: C.onSurfaceVariant,
                  textDecoration: "none",
                  transition: "color 0.15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = C.primary)}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = C.onSurfaceVariant)
                }
              >
                Terms of Service
              </a>
              <span style={{ color: C.outlineVariant }}>•</span>
              <a
                href="#"
                style={{
                  color: C.onSurfaceVariant,
                  textDecoration: "none",
                  transition: "color 0.15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = C.primary)}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = C.onSurfaceVariant)
                }
              >
                Security
              </a>
            </div>
          </footer>
        </div>
        {/* end page shell */}
      </div>
      {/* end full-page wrapper */}
    </>
  );
};

export default Login;
