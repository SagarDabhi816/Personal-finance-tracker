import { useCallback } from "react";
import { Formik, Form } from "formik";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/authStore";
import PageMeta from "../components/common/PageMeta.tsx";
import { showToast } from "../components/toaster/Toaster";
import { getAuthPalette } from "../components/auth/authPalette";
import { useTheme } from "../context/ThemeContext";
import AuthPageHeader from "../components/auth/AuthPageHeader.tsx";
import FormikInput from "../components/form/formik/FormikInput";
import FormikPasswordInput from "../components/form/formik/FormikPasswordInput";
import { signInSchema } from "../components/auth/auth.schemas";
import { GoogleLogin } from "@react-oauth/google";
import Button from "../components/ui/button/Button.tsx";

const initialValues = {
  email: "sagardabhi816@gmail.com",
  password: "Admin@123",
};

const sharedFieldClasses =
  "[&_label]:text-[13px] [&_label]:leading-[18px] [&_label]:font-medium [&_label]:tracking-[0.01em] [&_label]:text-(--color-text-onSurface) " +
  "[&_input]:h-10 [&_input]:rounded-lg [&_input]:border-[1.5px] [&_input]:border-transparent [&_input]:bg-[#F2F3FF] dark:[&_input]:bg-[#161B2B] [&_input]:pl-10 [&_input]:text-[14px] [&_input]:leading-5 [&_input]:text-(--color-text-onSurface) [&_input]:shadow-none [&_input]:outline-none [&_input]:transition-all [&_input]:duration-150 " +
  "[&_input]:focus:bg-white dark:[&_input]:focus:bg-[#080D1D] [&_input]:focus:border-[#253C95] dark:[&_input]:focus:border-[#B9C3FF] [&_input]:focus:ring-0 [&_input]:focus:shadow-[0_0_0_3px_rgba(37,60,149,0.12)] dark:[&_input]:focus:shadow-[0_0_0_3px_rgba(185,195,255,0.25)] " +
  "[&_input[aria-invalid=true]]:bg-[#FFF5F5] dark:[&_input[aria-invalid=true]]:bg-[#2D1B25] [&_input[aria-invalid=true]]:border-[#BA1A1A] dark:[&_input[aria-invalid=true]]:border-[#f7634f] " +
  "[&_p]:mt-1.5 [&_p]:text-[12px] [&_p]:font-medium [&_p]:text-[#BA1A1A] dark:[&_p]:text-[#f7634f]";

const emailFieldClasses = `${sharedFieldClasses}`;
const passwordFieldClasses = `${sharedFieldClasses} [&_input]:pr-[42px] [&_input[type=password]]:tracking-[0.2em]`;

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

  // -------------------------------------------------------------------------
  // Handlers
  // -------------------------------------------------------------------------
  const handleSubmit = async (values) => {
    try {
      const response = await api.post("/auth/login", {
        email: values.email.trim().toLowerCase(),
        password: values.password,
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
    }
  };

  const handleGoogleSuccess = useCallback(
    async (credentialResponse) => {
      try {
        const credential = credentialResponse.credential;

        if (!credential) {
          showToast("Google authentication failed.", "error");
          return;
        }
        const response = await api.post("/auth/google", { credential });
        login(response.data);

        showToast("Login successful!", "success");
        navigate("/app", { replace: true });
      } catch (error) {
        showToast(
          error.response?.data?.message || "Google login failed.",
          "error",
        );
      }
    },
    [login, navigate],
  );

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
      <div className="relative min-h-screen overflow-x-hidden bg-(--color-bg-background) text-(--color-text-onSurface)">
        {/* Ambient background glows */}
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          {/* Top-left blue glow */}
          <div className="absolute top-[-18%] left-[-10%] w-145 h-145 opacity-40 dark:opacity-15 blur-[120px] bg-(--color-accent-primaryFixed)" />
          {/* Bottom-right teal glow */}
          <div className="absolute bottom-[-20%] right-[-12%] w-155 h-155 rounded-full bg-(--color-accent-secondaryContainer) blur-[140px] opacity-35 dark:opacity-15" />
          {/* Centre wash */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-180 h-180 rounded-full bg-(--surface-container-low) blur-[100px] opacity-40" />
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Page shell: header + main + footer                               */}
        {/* ---------------------------------------------------------------- */}
        <div className="relative z-10 flex min-h-screen flex-col justify-between p-[clamp(1rem,3vw,2rem)]">
          <AuthPageHeader />

          {/* ---- Main ---------------------------------------------------- */}
          <main className="flex flex-1 w-full items-center justify-center py-2">
            <div className="flex w-full flex-col items-center justify-center">
              {/* Card wrapper with ambient brand glows */}
              <div className="relative w-full max-w-120">
                {/* -------------------------------------------------------- */}
                {/* Authentication Card                                       */}
                {/* -------------------------------------------------------- */}
                <div className="relative p-[clamp(1.5rem,4vw,2.5rem)] shadow-(--shadow-card) bg-(--color-bg-surfaceContainerLowest) border flex flex-col overflow-hidden rounded-2xl border-transparent dark:border-[#2D3A54]">
                  <div className="absolute rounded inset-x-0 top-0 h-1.5 bg-linear-to-r from-[#253C95] via-[#3F55AE] to-[#00696B] dark:from-[#B9C3FF] dark:via-[#7088FE] dark:to-[#44E2CD]" />
                  {/* ------------------------------------------------------ */}
                  {/* Brand logo presentation                                  */}
                  {/* ------------------------------------------------------ */}
                  <div className="flex flex-col items-center text-center gap-4">
                    {/* Logo with glow */}
                    <div className="group relative cursor-pointer">
                      <img
                        src="logos/finflow-logo.svg"
                        alt="Finflow Logo"
                        className="relative w-22.5 h-22.5 object-contain transition-transform duration-300 group-hover:scale-105"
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
                        shape="circle"
                        text="continue_with"
                        width={320}
                      />
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="relative my-6 flex items-center justify-center">
                    <div className="h-px w-full bg-(--color-bg-surfaceContainerHigh)" />
                    <span className="text-(--color-text-onSurfaceVariant) bg-(--color-bg-surfaceContainerLowest) absolute whitespace-nowrap px-3 text-[11px] font-semibold uppercase leading-3.5 tracking-[0.04em]">
                      Or Continue with email
                    </span>
                  </div>
                  {/* ------------------------------------------------------ */}
                  {/* Authentication form                                      */}
                  {/* ------------------------------------------------------ */}
                  <Formik
                    initialValues={initialValues}
                    validationSchema={signInSchema}
                    onSubmit={handleSubmit}
                    validateOnBlur={false}
                    validateOnChange={false}
                  >
                    {({ isSubmitting }) => (
                      <Form noValidate className="flex flex-col gap-4">
                        {/* Email field */}
                        <div className="relative">
                          <span
                            className="material-symbols-outlined text-lg! text-(--color-text-onSurfaceVariant) pointer-events-none absolute top-11 left-3 z-10 -translate-y-1/2"
                          >
                            alternate_email
                          </span>
                          <FormikInput
                            asterisk
                            name="email"
                            type="email"
                            label="Account Email"
                            placeholder="you@finflow.io"
                            className={`${emailFieldClasses} `}
                          />
                        </div>

                        {/* Password field */}
                        <div className="relative">
                          <Link
                            to="/forgot-password"
                            className="absolute top-0 right-0 z-10 text-[13px] leading-4.5 font-medium no-underline transition-colors duration-150 hover:dark:text-(--color-accent-primaryContainer) text-(--color-accent-primaryContainer)"
                           
                            onMouseLeave={(e) =>
                              (e.currentTarget.style.color = C.primary)
                            }
                          >
                            Forgot password?
                          </Link>
                          <span
                            className="material-symbols-outlined pointer-events-none text-(--color-text-onSurfaceVariant) absolute top-11 left-3 z-10 -translate-y-1/2"
                            style={{ fontSize: 18 }}
                          >
                            lock
                          </span>
                          <FormikPasswordInput
                            asterisk
                            name="password"
                            label="Password"
                            placeholder="••••••••••"
                            className={passwordFieldClasses}
                          />
                        </div>

                        {/* Primary CTA button with gradient */}
                        <div style={{ paddingTop: 8 }}>
                          <Button
                            type="submit"
                            disabled={isSubmitting}
                            className={`text-lg! h-11 tracking-[-0.01em] font-semibold group relative flex w-full items-center justify-center overflow-hidden rounded-lg text-(--color-text-onPrimary)! transition-all duration-200 ease-in-out ${
                              isSubmitting
                                ? "bg-(--color-text-onSurfaceVariant) not-allowed opacity-80 shadow-none"
                                : "pointer bg-linear-to-r from-(--color-accent-primary) from-0% via-(--color-accent-primaryContainer) via-55% to-(--color-accent-secondary) to-100% opacity-100 shadow-(--shadow-action)"
                            }`}
                            onMouseEnter={(e) => {
                              if (!isSubmitting) {
                                e.currentTarget.style.boxShadow =
                                  C.actionHoverShadow;
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isSubmitting) {
                                e.currentTarget.style.boxShadow =
                                  C.actionShadow;
                              }
                            }}
                          >
                            {/* Hover shine overlay */}
                            <div className="bg-white/8 absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                            <div className="relative flex items-center justify-center gap-2">
                              <span>
                                {isSubmitting
                                  ? "Signing in…"
                                  : "Authenticate Session"}
                              </span>
                              {!isSubmitting && (
                                <span className="text-lg material-symbols-outlined transition-transform duration-200 group-hover:translate-x-1">
                                  arrow_forward
                                </span>
                              )}
                            </div>
                          </Button>
                        </div>
                      </Form>
                    )}
                  </Formik>
                  {/* ------------------------------------------------------ */}
                  {/* Registration link                                        */}
                  {/* ------------------------------------------------------ */}
                  <div className="mt-6 text-center">
                    <p className="m-0 text-sm text-(--color-text-onSurfaceVariant)">
                      New to Finflow?
                      <Link
                        to="/register"
                        className="text-[13px] text-(--color-accent-primary) leading-4.5 font-semibold no-underline ml-1"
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
            className="mx-auto text-(--color-text-onSurfaceVariant) flex w-full max-w-7xl flex-col items-center justify-between gap-2 py-4 sm:flex-row"
            style={{
              fontSize: 12,
              lineHeight: "16px",
            }}
          >
            <p style={{ margin: 0 }}>
              © 2027 Finflow Technologies. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <a
                className=""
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
