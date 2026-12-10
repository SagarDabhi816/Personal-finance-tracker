import React from "react";
import { useField } from "formik";
import clsx from "clsx";

interface FormikTextareaProps {
  name: string;
  label: React.ReactNode;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  asterisk?: boolean;
  showLimit?: number;
  maxLength?: number;
  rows?: number;
  className?: string;
  inputClassName?: string;
  labelClassName?: string;
}

const FormikTextarea = ({
  name,
  label,
  placeholder,
  disabled,
  required,
  asterisk,
  showLimit,
  maxLength,
  rows = 3,
  className,
  inputClassName,
  labelClassName,
}: FormikTextareaProps) => {
  const [field, meta, helpers] = useField(name);

  const showError = Boolean(meta.touched && meta.error);
  const resolvedMaxLength = maxLength ?? showLimit;
  const currentLength =
    field.value !== undefined && field.value !== null
      ? String(field.value).length
      : 0;
  const limitExceeded = showLimit != null && currentLength > showLimit;

  return (
    <div className={clsx("flex flex-col", className)}>
      {label && (
        <label
          htmlFor={name}
          className={clsx(
            "mb-1.5 flex items-center gap-1 text-xs font-bold tracking-[0.08em] text-[#18181B] dark:text-white",
            labelClassName,
          )}
        >
          <span>{label}</span>

          {showLimit != null && (
            <span
              className={clsx(
                "ml-1 font-mono text-[11px] font-normal",
                limitExceeded || currentLength === showLimit
                  ? "text-[#EF4444]"
                  : "text-[#9CA3AF] dark:text-gray-400"
              )}
            >
              ({currentLength} / {showLimit})
            </span>
          )}

          {(required || asterisk) && (
            <sup className="ml-0.5 font-bold text-[#EF4444]">*</sup>
          )}
        </label>
      )}

      <textarea
        id={name}
        name={name}
        rows={rows}
        placeholder={
          placeholder || (typeof label === "string" ? `Enter ${label}` : "")
        }
        value={field.value ?? ""}
        onChange={(e) => {
          let value = e.target.value;
          if (resolvedMaxLength != null && value.length > resolvedMaxLength) {
            value = value.slice(0, resolvedMaxLength);
          }
          helpers.setValue(value);
          helpers.setTouched(true, false);
        }}
        onBlur={(e) => {
          field.onBlur(e);
          void helpers.setTouched(true);
        }}
        disabled={disabled}
        required={required}
        maxLength={resolvedMaxLength}
        aria-invalid={showError ? "true" : "false"}
        className={clsx(
          "w-full rounded-[14px] border bg-white px-4 py-2.5 text-sm text-[#18181B] shadow-xs transition-all placeholder-[#9CA3AF] dark:bg-[#111726] dark:text-white dark:placeholder-[#64748B] resize-y",
          {
            "cursor-not-allowed border-[#E8EAF0] bg-gray-100 text-[#9CA3AF] opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-gray-500":
              disabled,
            "border-[#EF4444] focus:border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/20":
              showError,
            "border-[#E8EAF0] focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/30 dark:border-white/[0.08]":
              !showError && !disabled,
          },
          inputClassName,
        )}
      />

      {showError && meta.error && (
        <p className="mt-1.5 text-xs font-semibold text-[#EF4444]">
          {meta.error}
        </p>
      )}
    </div>
  );
};

export default FormikTextarea;
