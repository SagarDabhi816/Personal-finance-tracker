import * as Yup from "yup";

/** Matches API ActivateAccountDto / ResetPasswordDto / ChangePasswordDto new password */
export const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

export const STRONG_PASSWORD_MESSAGE =
  "Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character (@$!%*?&)";

export const strongPasswordSchema = Yup.string()
  .required("Password is required")
  .min(8, "Password must be at least 8 characters")
  .matches(STRONG_PASSWORD_REGEX, STRONG_PASSWORD_MESSAGE);

export const signInSchema = Yup.object({
  email: Yup.string()
    .trim()
    .required("Email or mobile number is required")
    .test(
      "email-or-mobile",
      "Enter a valid email or 10-digit mobile number",
      (value) => {
        if (!value) return false;
        if (value.includes("@")) {
          return Yup.string().email().isValidSync(value);
        }
        const digits = value.replace(/\D/g, "");
        return /^\d{10}$/.test(digits) || /^91\d{10}$/.test(digits);
      },
    ),
  password: Yup.string()
    .required("Password is required")
    .min(6, "Password must be at least 6 characters"),
});

export type SignInFormValues = Yup.InferType<typeof signInSchema>;

export const forgotPasswordSchema = Yup.object({
  email: Yup.string()
    .trim()
    .required("Email address is required")
    .email("Enter a valid email address"),
});

export type ForgotPasswordFormValues = Yup.InferType<
  typeof forgotPasswordSchema
>;

export const resetPasswordSchema = Yup.object({
  token: Yup.string().trim().required("Reset token is required"),
  password: strongPasswordSchema,
  confirmPassword: Yup.string()
    .required("Please confirm your password")
    .oneOf([Yup.ref("password")], "Passwords do not match"),
});

export type ResetPasswordFormValues = Yup.InferType<typeof resetPasswordSchema>;

export const activateAccountSchema = Yup.object({
  token: Yup.string().trim().required("Activation token is required"),
  password: strongPasswordSchema,
  confirmPassword: Yup.string()
    .required("Please confirm your password")
    .oneOf([Yup.ref("password")], "Passwords do not match"),
});

export type ActivateAccountFormValues = Yup.InferType<
  typeof activateAccountSchema
>;

export const signUpSchema = Yup.object({
  firstName: Yup.string().trim().required("First name is required"),
  lastName: Yup.string().trim().required("Last name is required"),
  email: Yup.string()
    .trim()
    .required("Email address is required")
    .email("Enter a valid email address"),
  password: strongPasswordSchema,
  acceptTerms: Yup.boolean()
    .oneOf([true], "You must accept the terms to continue")
    .required(),
});

export type SignUpFormValues = Yup.InferType<typeof signUpSchema>;

export const changePasswordSchema = Yup.object({
  currentPassword: Yup.string().required("Current password is required"),
  newPassword: strongPasswordSchema.notOneOf(
    [Yup.ref("currentPassword")],
    "New password cannot be the same as current password",
  ),
  confirmPassword: Yup.string()
    .required("Please confirm your password")
    .oneOf([Yup.ref("newPassword")], "Passwords do not match"),
});

export type ChangePasswordFormValues = Yup.InferType<
  typeof changePasswordSchema
>;
