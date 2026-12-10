import { Formik, Form as FormikForm } from "formik";
import * as Yup from "yup";
import FormikInput from "../../components/form/formik/FormikInput";
import Button from "../../components/ui/button/Button";
import { Modal } from "../../components/ui/modal";
import api from "../../utils/axiosInstance";
import { showToast } from "../../components/toaster/Toaster";
import { User } from "../../types";
import {
  getApiErrorMessage,
  isAdmin403HandledByInterceptor,
} from "../../utils/apiError";

export type EditUserFormValues = {
  name: string;
  email: string;
  mobileNumber: string;
};

const validationSchema = Yup.object({
  name: Yup.string()
    .required("Name is required")
    .min(2, "Name must be at least 2 characters")
    .max(200, "Name cannot exceed 200 characters"),
  email: Yup.string()
    .required("Email is required")
    .email("Invalid email address")
    .max(255, "Email cannot exceed 255 characters"),
  mobileNumber: Yup.string()
    .transform((v) =>
      typeof v === "string" && v.trim() === "" ? undefined : v,
    )
    .notRequired()
    .matches(/^\d{10}$/, "Mobile number must be 10 digits"),
});

interface UserEditModalProps {
  isOpen: boolean;
  user: User | null;
  onClose: () => void;
  onUpdated: () => void;
}

export default function UserEditModal({
  isOpen,
  user,
  onClose,
  onUpdated,
}: UserEditModalProps) {
  const initialValues: EditUserFormValues = {
    name: user?.name || "",
    email: user?.email || "",
    mobileNumber: user?.mobileNumber || "",
  };

  const handleSubmit = async (
    values: EditUserFormValues,
    {
      setSubmitting,
    }: {
      setSubmitting: (v: boolean) => void;
    },
  ) => {
    if (!user) return;
    try {
      await api.put(`/users/${user.id}`, {
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        mobileNumber: values.mobileNumber
          ? values.mobileNumber.trim()
          : undefined,
      });

      showToast({
        message: "User updated successfully.",
        type: "success",
      });
      onUpdated();
      onClose();
    } catch (err: unknown) {
      if (isAdmin403HandledByInterceptor(err)) return;
      showToast({
        message: getApiErrorMessage(err, "Failed to update user"),
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      className="max-w-2xl w-full max-h-[min(90vh,720px)] flex min-w-0 flex-col overflow-hidden p-0"
      closeOnOutsideClick={false}
    >
      <div className="flex max-h-[min(90vh,720px)] min-w-0 flex-col overflow-hidden bg-white dark:bg-[#182032]">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E8EAF0] dark:border-white/[0.08] px-5 py-4 sm:px-6">
          <div className="min-w-0 pr-2">
            <h3 className="text-lg font-bold tracking-[0.04em] text-gray-900 dark:text-white">
              Edit User
            </h3>
            <p className="mt-1 text-xs tracking-[0.02em] text-gray-500 dark:text-gray-400">
              Update user profile details. Requires{" "}
              <span className="font-mono">user.update</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E8EAF0] dark:border-white/[0.08] bg-black/[0.03] dark:bg-white/[0.06] text-[#6B7280] dark:text-gray-300 transition-colors hover:bg-black/[0.06] dark:hover:bg-white/[0.1] hover:text-[#18181B] dark:hover:text-white"
            aria-label="Close modal"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M6.04289 16.5413C5.65237 16.9318 5.65237 17.565 6.04289 17.9555C6.43342 18.346 7.06658 18.346 7.45711 17.9555L11.9987 13.4139L16.5408 17.956C16.9313 18.3466 17.5645 18.3466 17.955 17.956C18.3455 17.5655 18.3455 16.9323 17.955 16.5418L13.4129 11.9997L17.955 7.4576C18.3455 7.06707 18.3455 6.43391 17.955 6.04338C17.5645 5.65286 16.9313 5.65286 16.5408 6.04338L11.9987 10.5855L7.45711 6.0439C7.06658 5.65338 6.43342 5.65338 6.04289 6.0439C5.65237 6.43442 5.65237 7.06759 6.04289 7.45811L10.5845 11.9997L6.04289 16.5413Z"
                fill="currentColor"
              />
            </svg>
          </button>
        </div>

        <Formik
          initialValues={initialValues}
          validationSchema={validationSchema}
          onSubmit={handleSubmit}
          validateOnBlur
          validateOnChange={false}
          enableReinitialize
        >
          {({ isSubmitting, resetForm }) => (
            <FormikForm className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
                <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 [&>*]:min-w-0">
                  <FormikInput
                    name="name"
                    asterisk
                    label="Full Name"
                    placeholder="Enter full name"
                    maxLength={200}
                  />
                  <FormikInput
                    name="email"
                    label="Email Address"
                    placeholder="Enter email"
                    type="email"
                    asterisk
                    maxLength={255}
                  />
                  <FormikInput
                    name="mobileNumber"
                    label="Mobile Number"
                    placeholder="10-digit mobile number"
                    mask="mobile"
                    showLimit={10}
                    type="tel"
                  />
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[#E8EAF0] dark:border-white/[0.08] px-5 py-4 sm:px-6">
                <Button
                  type="button"
                  variant="ghost"
                  className="text-xs"
                  onClick={() => {
                    resetForm();
                    onClose();
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="text-xs"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </FormikForm>
          )}
        </Formik>
      </div>
    </Modal>
  );
}
