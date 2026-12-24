import React, { FC, ReactNode } from "react";
import clsx from "clsx";
import { Info } from "lucide-react";
import { twMerge } from "tailwind-merge";
import {
  applyInputMask,
  INPUT_MASK_MAX_LENGTH,
  type InputMaskPreset,
} from "../../../utils/inputMasks";

export interface InputWithLabelProps {
  type?: "text" | "number" | "email" | "password" | "date" | "time" | string;
  id?: string;
  name?: string;
  label: ReactNode;
  placeholder?: string;
  value?: string | number | any;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  min?: string;
  max?: string;
  minLength?: number;
  maxLength?: number;
  step?: number;
  disabled?: boolean;
  required?: boolean;
  readOnly?: boolean;
  success?: boolean;
  error?: boolean;
  hint?: string;
  asterisk?: boolean;
  showLimit?: number;
  className?: string;
  inputClassName?: string;
  labelClassName?: string;
  onlyAlphabets?: boolean;
  decimalAllowed?: boolean;
  allowDashUnderscore?: boolean;
  digitsOnly?: boolean;
  uppercase?: boolean;
  /** Character-class mask preset */
  mask?: InputMaskPreset;
  /** Content rendered inside the input wrapper (e.g. password visibility toggle) */
  endAdornment?: React.ReactNode;
  tooltipDescription?: string;
  tooltipExamples?: string[];
}

const InputWithLabel: FC<InputWithLabelProps> = ({
  type = "text",
  id,
  name,
  label,
  placeholder,
  value,
  onChange,
  onBlur,
  onKeyDown,
  className = "",
  inputClassName = "",
  labelClassName = "",
  min,
  max,
  minLength,
  maxLength,
  step,
  disabled = false,
  required = false,
  readOnly = false,
  success = false,
  error = false,
  hint,
  asterisk,
  showLimit,
  onlyAlphabets,
  decimalAllowed,
  allowDashUnderscore,
  digitsOnly,
  uppercase,
  mask,
  endAdornment,
  tooltipDescription,
  tooltipExamples,
}) => {
  const hardMax =
    maxLength ?? showLimit ?? (mask ? INPUT_MASK_MAX_LENGTH[mask] : undefined);

  const handleValidatedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value;

    if (mask) {
      val = applyInputMask(val, mask);
    } else {
      if (uppercase) {
        val = val.toUpperCase();
      }

      if (digitsOnly || type === "tel") {
        val = val.replace(/\D/g, "");
      }

      if (allowDashUnderscore) {
        if (!/^[A-Za-z_-]*$/.test(val)) return;
      }

      if (onlyAlphabets) {
        if (!/^[A-Za-z ]*$/.test(val)) return;
      }

      if (type === "number") {
        if (decimalAllowed) {
          if (!/^\d*\.?\d*$/.test(val)) return;
        } else {
          if (!/^\d*$/.test(val)) return;
        }
      }
    }

    if (hardMax != null && val.length > hardMax) {
      val = val.slice(0, hardMax);
    }

    if (val !== e.target.value) {
      const next = {
        ...e,
        target: { ...e.target, value: val },
        currentTarget: { ...e.currentTarget, value: val },
      } as React.ChangeEvent<HTMLInputElement>;
      onChange?.(next);
      return;
    }

    onChange?.(e);
  };

  const currentLength =
    value !== undefined && value !== null ? String(value).length : 0;
  const limitExceeded =
    showLimit != null && currentLength > showLimit;

  return (
    <div className={clsx("flex min-w-0 w-full flex-col", className)}>
      {label && (
        <label
          htmlFor={id || name}
          className={twMerge(
            "mb-1.5 flex min-w-0 flex-wrap items-center gap-1 text-xs font-bold tracking-[0.08em] text-[#18181B] dark:text-white",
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
                  : "text-[#9CA3AF] dark:text-gray-400",
              )}
            >
              ({currentLength} / {showLimit})
            </span>
          )}

          {(required || asterisk) && (
            <sup className="ml-0.5 font-bold text-[#EF4444]">*</sup>
          )}

          {(tooltipDescription || tooltipExamples?.length) && (
            <div className="group relative ml-1">
              <Info
                size={14}
                tabIndex={0}
                className="cursor-pointer text-[#9CA3AF] hover:text-[#18181B] dark:text-gray-400 dark:hover:text-white"
              />
              <div className="absolute bottom-full left-0 z-50 mb-2 hidden w-72 max-w-[min(18rem,calc(100vw-2rem))] rounded-2xl border border-[#E8EAF0] bg-white p-3.5 text-xs text-[#18181B] shadow-xl transition-all duration-200 group-hover:block group-focus-within:block dark:border-white/[0.08] dark:bg-[#182032] dark:text-white">
                {tooltipDescription && (
                  <p className="mb-2 leading-snug text-[#6B7280] dark:text-gray-300">
                    {tooltipDescription}
                  </p>
                )}
                {tooltipExamples && tooltipExamples.length > 0 && (
                  <>
                    <p className="mb-1 font-bold text-[#18181B] dark:text-white">
                      Example:
                    </p>
                    <ul className="list-inside list-disc space-y-0.5 font-mono text-[11px]">
                      {tooltipExamples.map((ex, idx) => (
                        <li
                          key={idx}
                          className="text-[#6B7280] dark:text-gray-400"
                        >
                          {ex}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
          )}
        </label>
      )}

      <div className="relative min-w-0">
        <input
          type={type}
          id={id || name}
          name={name}
          placeholder={placeholder || (typeof label === "string" ? `Enter ${label}` : "")}
          value={value ?? ""}
          onChange={handleValidatedChange}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          min={min}
          max={max}
          minLength={minLength}
          maxLength={hardMax}
          step={step}
          disabled={disabled}
          required={required}
          readOnly={readOnly}
          inputMode={digitsOnly ? "numeric" : undefined}
          autoComplete={
            type === "password" ? "new-password" : undefined
          }
          aria-invalid={error ? "true" : "false"}
          className={clsx(
            "scheme-light dark:scheme-dark h-11 w-full min-w-0 rounded-[14px] border bg-white px-4 py-2.5 text-sm text-[#18181B] shadow-xs transition-all placeholder-[#9CA3AF] dark:bg-[#111726] dark:text-white dark:placeholder-[#64748B]",
            endAdornment && "pr-11",
            {
              "cursor-not-allowed border-[#E8EAF0] bg-gray-100 text-[#9CA3AF] opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-gray-500":
                disabled,
              "border-[#EF4444] focus:border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/20":
                error,
              "border-[#22C55E] focus:border-[#22C55E] focus:ring-2 focus:ring-[#22C55E]/20":
                success,
              "border-[#E8EAF0] focus:border-(--color-accent-primary) focus:ring-2 focus:ring-(--color-accent)/30 dark:border-white/8":
                !error && !success && !disabled,
            },
            className,
            inputClassName,
          )}
        />
        {endAdornment && (
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
            <div className="pointer-events-auto flex items-center">{endAdornment}</div>
          </div>
        )}
      </div>

      {hint && (
        <p
          className={clsx("mt-1.5 text-xs font-semibold", {
            "text-[#EF4444]": error,
            "text-[#22C55E]": success,
            "text-[#6B7280] dark:text-gray-400": !error && !success,
          })}
        >
          {hint}
        </p>
      )}
    </div>
  );
};

export default InputWithLabel;
