import { useState } from "react";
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

// ---------------------------------------------------------------------------
// Validation — matches existing backend: name, email, password(min6, max128)
// No confirmPassword field sent to API; validated client-side only.
// ---------------------------------------------------------------------------
const registerSchema = Yup.object({
  name: Yup.string()
    .trim()
    .required("Full name is required")
    .max(100, "Name is too long"),
  email: Yup.string()
    .trim()
    .email("Enter a valid email address")
    .required("Email is required")
    .max(254),
  password: Yup.string()
    .required("Password is required")
    .min(6, "Password must be at least 6 characters")
    .max(128, "Password is too long"),
  confirmPassword: Yup.string()
    .required("Please confirm your password")
    .oneOf([Yup.ref("password")], "Passwords do not match"),
});

// ---------------------------------------------------------------------------
// Design-token palette — identical to Login / ResetPassword / ForgotPassword
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Password strength helpers
// ---------------------------------------------------------------------------
function getStrength(pw) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || /[0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}
const getStrengthMeta = (C) => [
  { label: "", color: C.outlineVariant },
  { label: "Weak", color: C.error },
  { label: "Fair", color: C.warning },
  { label: "Good", color: C.info },
  { label: "Strong", color: C.secondary },
];

// ---------------------------------------------------------------------------
// Reusable text input — Stitch styling
// ---------------------------------------------------------------------------
function StitchInput({
  id,
  type = "text",
  placeholder,
  value,
  onChange,
  error,
  icon,
  rightSlot,
  palette,
  isDark,
}) {
  const C = palette;
  return (
    <div className="relative flex items-center">
      <span
        className="material-symbols-outlined pointer-events-none absolute left-3"
        style={{ fontSize: 18, color: error ? C.error : C.outline }}
      >
        {icon}
      </span>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required
        style={{
          width: "100%",
          height: 40,
          paddingLeft: 36,
          paddingRight: rightSlot ? 40 : 12,
          background: error
            ? isDark
              ? "#2D1B25"
              : "#FFF5F5"
            : C.surfaceContainerLow,
          color: C.onSurface,
          fontSize: 14,
          lineHeight: "20px",
          borderRadius: 8,
          border: error ? `1.5px solid ${C.error}` : "1.5px solid transparent",
          outline: "none",
          boxSizing: "border-box",
          transition: "all 0.15s ease",
          fontFamily: "inherit",
          boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
        }}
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
          e.target.style.boxShadow = error
            ? "none"
            : "0 1px 2px rgba(0,0,0,0.04)";
        }}
      />
      {rightSlot}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Password field with visibility toggle
// ---------------------------------------------------------------------------
function PasswordField({
  id,
  placeholder,
  value,
  onChange,
  error,
  icon = "lock",
  showPw,
  onToggle,
  palette,
  isDark,
}) {
  const C = palette;
  return (
    <StitchInput
      id={id}
      type={showPw ? "text" : "password"}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      error={error}
      icon={icon}
      palette={palette}
      isDark={isDark}
      rightSlot={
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
            color: C.outline,
            display: "flex",
            alignItems: "center",
            transition: "color 0.15s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = C.onSurface)}
          onMouseLeave={(e) => (e.currentTarget.style.color = C.outline)}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
            {showPw ? "visibility_off" : "visibility"}
          </span>
        </button>
      }
    />
  );
}

// ---------------------------------------------------------------------------
// Field label
// ---------------------------------------------------------------------------
function FieldLabel({ htmlFor, children, palette }) {
  const C = palette;
  return (
    <label
      htmlFor={htmlFor}
      style={{
        display: "block",
        fontSize: 13,
        lineHeight: "18px",
        fontWeight: 500,
        letterSpacing: "0.01em",
        color: C.onSurface,
        marginBottom: 6,
      }}
    >
      {children}
    </label>
  );
}

// ---------------------------------------------------------------------------
// Inline error message
// ---------------------------------------------------------------------------
function FieldError({ msg, palette }) {
  if (!msg) return null;
  return (
    <span
      style={{
        fontSize: 12,
        color: palette.error,
        fontWeight: 500,
        marginTop: 4,
        display: "block",
      }}
    >
      {msg}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Main Register component
// ---------------------------------------------------------------------------
const Register = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { resolvedTheme } = useTheme();
  const C = getAuthPalette(resolvedTheme);
  const isDark = resolvedTheme === "dark";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [termsAccepted, setTerms] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = getStrength(password);
  const strengthInfo = getStrengthMeta(C)[strength];

  // -------------------------------------------------------------------------
  // Validation
  // -------------------------------------------------------------------------
  const validate = async () => {
    const fieldErrors = {};
    try {
      await registerSchema.validate(
        { name, email, password, confirmPassword },
        { abortEarly: false },
      );
    } catch (err) {
      err.inner.forEach((e) => {
        fieldErrors[e.path] = e.message;
      });
    }
    if (!termsAccepted) {
      fieldErrors.terms = "You must accept the Terms of Service to continue.";
    }
    setErrors(fieldErrors);
    return Object.keys(fieldErrors).length === 0;
  };

  // -------------------------------------------------------------------------
  // Submit — calls the same endpoint as the original component
  // Payload: { name, email, password }  (confirmPassword NOT sent to API)
  // -------------------------------------------------------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    const valid = await validate();
    if (!valid) return;

    setIsSubmitting(true);
    try {
      const response = await api.post("/auth/register", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      const data = response.data;
      const loggedIn = login({
        token: data.token,
        user: data.user || {
          _id: data._id,
          name: data.name || name.trim(),
          email: data.email || email.trim().toLowerCase(),
        },
      });
      if (!loggedIn) throw new Error("Invalid registration response");
      showToast({ message: "Account created successfully", type: "success" });
      navigate("/app", { replace: true });
    } catch (error) {
      showToast({
        message:
          error.response?.data?.message ||
          "Registration failed. Please try again.",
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
        title="Finflow | Create Account"
        description="Create a Finflow personal finance account"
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
        {/* Ambient background glows */}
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
              opacity: isDark ? 0.15 : 0.35,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%,-50%)",
              width: 720,
              height: 720,
              borderRadius: "50%",
              background: C.surfaceContainerLow,
              filter: "blur(100px)",
              opacity: 0.4,
            }}
          />
        </div>

        {/* Page shell */}
        <div
          className="relative z-10 flex min-h-screen flex-col justify-between"
          style={{ padding: "clamp(1rem, 2vw, 1.5rem)" }}
        >
          <AuthPageHeader />

          {/* ---- Main ---------------------------------------------------- */}
          <main className="flex flex-1 w-full items-center justify-center py-8">
            <div className="flex w-full flex-col items-center justify-center">
              <div className="relative w-full max-w-120">
                {/* Card ambient glows */}
                <div
                  className="pointer-events-none absolute -left-12 -top-10 h-64 w-64 rounded-full"
                  style={{
                    background: C.secondaryContainer,
                    filter: "blur(48px)",
                    opacity: 0.4,
                  }}
                />
                <div
                  className="pointer-events-none absolute -bottom-8 -right-10 h-72 w-72 rounded-full"
                  style={{
                    background: C.primaryFixed,
                    filter: "blur(48px)",
                    opacity: 0.45,
                  }}
                />

                {/* ---------------------------------------------------------- */}
                {/* Registration Card — max-w-[540px] matching Stitch          */}
                {/* ---------------------------------------------------------- */}

                <div
                  className="relative w-full overflow-hidden rounded-xl border"
                  style={{
                    maxWidth: 540,
                    background: C.surfaceContainerLowest,
                    borderColor: isDark ? "#2D3A54" : "transparent",
                    boxShadow: C.cardShadow,
                  }}
                >
                  {/* Accent top gradient bar — Stitch-specific to Register */}
                  {/* <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#253C95] via-[#3F55AE] to-[#00696B] dark:from-[#B9C3FF] dark:via-[#7088FE] dark:to-[#44E2CD]" /> */}
                  <div
                    style={{
                      padding: "clamp(1.5rem, 4vw, 2.5rem)",
                      paddingTop: "calc(clamp(1.5rem, 4vw, 2.5rem) + 6px)",
                    }}
                  >
                    {/* ---------------------------------------------------- */}
                    {/* Logo spotlight header                                  */}
                    {/* ---------------------------------------------------- */}
                    <div className="mb-6 flex flex-col items-center text-center">
                      {/* Logo badge */}
                      <div className="group relative mb-4">
                        <div
                          className="relative flex items-center justify-center overflow-hidden rounded-xl"
                          style={{
                            width: 130,
                            height: 130,
                            borderRadius: "50%",
                          }}
                        >
                          <img
                            src={finflowLogo}
                            alt="Finflow Logo"
                            className="h-full w-full object-contain"
                          />
                        </div>
                      </div>

                      {/* Headline */}
                      <h1
                        style={{
                          fontSize: 30,
                          lineHeight: "38px",
                          letterSpacing: "-0.02em",
                          fontWeight: 600,
                          color: C.onSurface,
                          margin: "6px 0 4px",
                        }}
                      >
                        Create your Finflow Account
                      </h1>
                    </div>

                    {/* ---------------------------------------------------- */}
                    {/* Google Sign-In button (disabled) */}

                    <div className="mb-6">
                      <button
                        type="button"
                        disabled
                        title="Google Sign-In is not available. Please use email and password."
                        className="flex w-full items-center justify-center gap-2.5 rounded-lg transition-all duration-150"
                        style={{
                          height: 40,
                          background: C.surfaceContainerLow,
                          border: "none",
                          cursor: "not-allowed",
                          opacity: 0.65,
                          fontFamily: "inherit",
                          fontSize: 13,
                          lineHeight: "18px",
                          fontWeight: 500,
                          color: C.onSurface,
                        }}
                      >
                        {/* Google logo SVG */}
                        <svg width="16" height="16" viewBox="0 0 24 24">
                          <path
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            fill="#4285F4"
                          />
                          <path
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            fill="#34A853"
                          />
                          <path
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                            fill="#FBBC05"
                          />
                          <path
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                            fill="#EA4335"
                          />
                        </svg>
                        <span>Continue with Google</span>
                      </button>
                      <p
                        className="mt-1.5 text-center"
                        style={{
                          fontSize: 11,
                          color: C.outline,
                          lineHeight: "14px",
                        }}
                      >
                        Google Sign-In is not available for now — use email and
                        password below.
                      </p>
                    </div>

                    {/* Divider — "or register with email"                     */}
                    {/* ---------------------------------------------------- */}
                    <div className="relative mb-5 flex items-center justify-center">
                      <div
                        className="w-full"
                        style={{
                          height: 1,
                          background: C.surfaceContainerHigh,
                        }}
                      />
                      <span
                        className="absolute px-3 uppercase"
                        style={{
                          background: C.surfaceContainerLowest,
                          fontSize: 11,
                          lineHeight: "14px",
                          letterSpacing: "0.04em",
                          fontWeight: 600,
                          color: C.outline,
                          whiteSpace: "nowrap",
                        }}
                      >
                        Register with email
                      </span>
                    </div>

                    {/* ---------------------------------------------------- */}
                    {/* Registration form                                      */}
                    {/* ---------------------------------------------------- */}
                    <form
                      onSubmit={handleSubmit}
                      noValidate
                      className="flex flex-col gap-4"
                    >
                      {/* Full Name */}
                      <div>
                        <FieldLabel htmlFor="reg-name" palette={C}>
                          Full Name
                        </FieldLabel>
                        <StitchInput
                          id="reg-name"
                          type="text"
                          placeholder="Your full name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          error={errors.name}
                          icon="person"
                          palette={C}
                          isDark={isDark}
                        />
                        <FieldError msg={errors.name} palette={C} />
                      </div>

                      {/* Email */}
                      <div>
                        <FieldLabel htmlFor="reg-email" palette={C}>
                          Account Email
                        </FieldLabel>
                        <StitchInput
                          id="reg-email"
                          type="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          error={errors.email}
                          icon="alternate_email"
                          palette={C}
                          isDark={isDark}
                        />
                        <FieldError msg={errors.email} palette={C} />
                      </div>

                      {/* Password + strength meter */}
                      <div>
                        <div
                          className="flex items-center justify-between"
                          style={{ marginBottom: 6 }}
                        >
                          <FieldLabel htmlFor="reg-password" palette={C}>
                            Password
                          </FieldLabel>
                          {password && (
                            <span
                              style={{
                                fontSize: 11,
                                lineHeight: "14px",
                                fontWeight: 600,
                                color: strengthInfo.color,
                              }}
                            >
                              {strengthInfo.label}
                            </span>
                          )}
                        </div>
                        <PasswordField
                          id="reg-password"
                          placeholder="Create a strong password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          error={errors.password}
                          showPw={showPassword}
                          onToggle={() => setShowPassword((v) => !v)}
                          palette={C}
                          isDark={isDark}
                        />
                        {/* 4-bar strength indicator */}
                        <div
                          className="mt-2 grid gap-1.5"
                          style={{ gridTemplateColumns: "repeat(4, 1fr)" }}
                        >
                          {[1, 2, 3, 4].map((bar) => (
                            <div
                              key={bar}
                              style={{
                                height: 4,
                                borderRadius: 9999,
                                background:
                                  bar <= strength
                                    ? strengthInfo.color
                                    : C.surfaceContainerHigh,
                                transition: "background 0.25s ease",
                              }}
                            />
                          ))}
                        </div>
                        <FieldError msg={errors.password} palette={C} />
                      </div>

                      {/* Confirm password */}
                      <div>
                        <FieldLabel htmlFor="reg-confirm" palette={C}>
                          Confirm Password
                        </FieldLabel>
                        <PasswordField
                          id="reg-confirm"
                          placeholder="Re-enter your password"
                          value={confirmPassword}
                          onChange={(e) => setConfirm(e.target.value)}
                          error={errors.confirmPassword}
                          icon="verified_user"
                          showPw={showConfirm}
                          onToggle={() => setShowConfirm((v) => !v)}
                          palette={C}
                          isDark={isDark}
                        />
                        <FieldError msg={errors.confirmPassword} palette={C} />
                      </div>

                      {/* Terms checkbox */}
                      <div
                        className="flex items-start gap-2.5"
                        style={{ paddingTop: 4 }}
                      >
                        <input
                          id="terms-checkbox"
                          type="checkbox"
                          checked={termsAccepted}
                          onChange={(e) => setTerms(e.target.checked)}
                          style={{
                            marginTop: 2,
                            width: 16,
                            height: 16,
                            accentColor: C.primary,
                            cursor: "pointer",
                            flexShrink: 0,
                          }}
                        />
                        <label
                          htmlFor="terms-checkbox"
                          style={{
                            fontSize: 12,
                            lineHeight: "16px",
                            color: C.onSurfaceVariant,
                            cursor: "pointer",
                            userSelect: "none",
                          }}
                        >
                          I agree to the{" "}
                          <a
                            href="#"
                            style={{ color: C.primary, fontWeight: 500 }}
                          >
                            Terms of Service
                          </a>{" "}
                          and{" "}
                          <a
                            href="#"
                            style={{ color: C.primary, fontWeight: 500 }}
                          >
                            Privacy Policy
                          </a>
                          , and acknowledge data encryption standards.
                        </label>
                      </div>
                      {errors.terms && (
                        <span
                          style={{
                            fontSize: 12,
                            color: C.error,
                            fontWeight: 500,
                            marginTop: -8,
                          }}
                        >
                          {errors.terms}
                        </span>
                      )}

                      {/* Submit button — same gradient as Login */}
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
                              e.currentTarget.style.background =
                                C.primaryContainer;
                              e.currentTarget.style.boxShadow =
                                C.actionHoverShadow;
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!isSubmitting) {
                              e.currentTarget.style.background = C.primary;
                              e.currentTarget.style.boxShadow = C.actionShadow;
                            }
                          }}
                        >
                          {/* Hover shine */}
                          <div
                            className="absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                            style={{ background: "rgba(255,255,255,0.08)" }}
                          />
                          <div className="relative flex items-center justify-center gap-2">
                            <span>
                              {isSubmitting
                                ? "Creating account…"
                                : "Create Finflow Account"}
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
                    {/* Trust credentials bar                                  */}
                    {/* ---------------------------------------------------- */}
                    {/* <div
                    className="mt-6 flex items-center justify-center rounded-full px-4 py-2 mx-auto"
                    style={{ background:C.surfaceContainerLow, display:"inline-flex", gap:8, alignSelf:"center", width:"auto" }}
                  >
                    <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:11, lineHeight:"14px", fontWeight:600, color:C.onSurfaceVariant }}>
                      <span className="material-symbols-outlined" style={{ fontSize:15, color:C.secondary }}>verified</span>
                      <span>End-to-End Encrypted</span>
                    </div>
                    <span style={{ fontSize:11, fontWeight:600, color:C.outlineVariant }}>•</span>
                    <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:11, lineHeight:"14px", fontWeight:600, color:C.onSurfaceVariant }}>
                      <span className="material-symbols-outlined" style={{ fontSize:15, color:C.secondary }}>security</span>
                      <span>Secure HTTPS Connection</span>
                    </div>
                  </div> */}

                    {/* ---------------------------------------------------- */}
                    {/* Sign-in navigation link                                */}
                    {/* ---------------------------------------------------- */}
                    <div className="mt-5 text-center">
                      <p
                        style={{
                          fontSize: 14,
                          lineHeight: "20px",
                          color: C.onSurfaceVariant,
                          margin: 0,
                        }}
                      >
                        Already have a Finflow account?{" "}
                        <Link
                          to="/login"
                          className="inline-flex items-center gap-0.5"
                          style={{
                            fontSize: 13,
                            lineHeight: "18px",
                            fontWeight: 600,
                            color: C.primary,
                            textDecoration: "none",
                          }}
                          onMouseEnter={(e) =>
                            (e.currentTarget.style.textDecoration = "underline")
                          }
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.textDecoration = "none")
                          }
                        >
                          Sign in
                          <span
                            className="material-symbols-outlined"
                            style={{ fontSize: 14 }}
                          >
                            chevron_right
                          </span>
                        </Link>
                      </p>
                    </div>
                  </div>
                  {/* end padding wrapper */}
                </div>
              </div>

              {/* end card */}
            </div>
          </main>

          {/* ---- Footer (identical to all auth pages) -------------------- */}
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
      </div>
    </>
  );
};

export default Register;
