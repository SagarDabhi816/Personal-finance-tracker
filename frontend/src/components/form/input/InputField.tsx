import type React from "react";
import type { FC } from "react";

interface InputProps {
  type?: "text" | "number" | "email" | "password" | "date" | "time" | string;
  id?: string;
  name?: string;
  placeholder?: string;
  value?: string | number;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  min?: string;
  max?: string;
  step?: number;
  disabled?: boolean;
  success?: boolean;
  error?: boolean;
  hint?: string;
}

const Input: FC<InputProps> = ({
  type = "text",
  id,
  name,
  placeholder,
  value,
  onChange,
  className = "",
  min,
  max,
  step,
  disabled = false,
  success = false,
  error = false,
  hint,
}) => {
  let inputClasses = `h-10 w-full rounded-xl border appearance-none px-3.5 py-2 text-sm bg-white dark:bg-[#111726] text-[#18181B] dark:text-white placeholder-[#9CA3AF] dark:placeholder-[#64748B] transition-all shadow-xs ${className}`;

  if (disabled) {
    inputClasses += ` border-[#E8EAF0] dark:border-slate-800 opacity-50 bg-gray-100 dark:bg-slate-900 cursor-not-allowed text-gray-400`;
  } else if (error) {
    inputClasses += ` border-[#EF4444] focus:border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/20 text-[#18181B] dark:text-white`;
  } else if (success) {
    inputClasses += ` border-[#22C55E] focus:border-[#22C55E] focus:ring-2 focus:ring-[#22C55E]/20 text-[#18181B] dark:text-white`;
  } else {
    inputClasses += ` border-[#E8EAF0] dark:border-white/[0.08] focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/30`;
  }

  return (
    <div className="relative">
      <input
        type={type}
        id={id}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        className={inputClasses}
      />

      {hint && (
        <p
          className={`mt-1.5 text-xs ${
            error
              ? "text-[#EF4444]"
              : success
                ? "text-[#22C55E]"
                : "text-[#6B7280] dark:text-gray-400"
          }`}
        >
          {hint}
        </p>
      )}
    </div>
  );
};

export default Input;
