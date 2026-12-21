import { useState } from "react";
import { useField } from "formik";
import InputWithLabel from "../input/InputWithLabel";
import { Eye, EyeClosed } from "lucide-react";
import { clsx } from "clsx";

interface FormikPasswordInputProps {
  name: string;
  label: React.ReactNode;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  maxLength?: number;
  showLimit?: number;
  asterisk?: boolean;
}

const FormikPasswordInput = ({
  name,
  label,
  placeholder,
  disabled,
  required,
  asterisk,
  className,
  maxLength,
  showLimit,
}: FormikPasswordInputProps) => {
  const [field, meta, helpers] = useField(name);
  const [showPassword, setShowPassword] = useState(false);

  const showError = Boolean(meta.touched && meta.error);
  const resolvedMaxLength = maxLength ?? showLimit;

  return (
    <div className={clsx(className)}>
      <InputWithLabel
        {...field}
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
        type={showPassword ? "text" : "password"}
        label={label}
        placeholder={placeholder}
        asterisk={asterisk}
        disabled={disabled}
        required={required}
        error={showError}
        hint={showError ? meta.error : undefined}
        maxLength={resolvedMaxLength}
        showLimit={showLimit}
        endAdornment={
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="text-[#9CA3AF] transition-colors hover:text-[#18181B] dark:text-slate-400 dark:hover:text-white"
            tabIndex={-1}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <Eye size={18} /> : <EyeClosed size={18} />}
          </button>
        }
      />
    </div>
  );
};

export default FormikPasswordInput;
