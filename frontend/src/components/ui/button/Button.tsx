import { ButtonHTMLAttributes, ReactNode } from "react";
import clsx from "clsx";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  children: ReactNode;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
}

const Button = ({
  variant = "primary",
  loading = false,
  disabled,
  children,
  className,
  startIcon,
  endIcon,
  type = "button",
  ...props
}: ButtonProps) => {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      {...props}
      className={clsx(
        "w-fit inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 focus:outline-none focus:ring-2 focus:ring-[#253C95]/30 dark:focus:ring-[#B9C3FF]/40 shadow-xs cursor-pointer",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
        {
          "bg-[#253C95] text-white hover:bg-[#3F55AE] dark:bg-[#4560ea] dark:text-[#f2f2f2] dark:hover:bg-[#B9C3FF] dark:hover:text-[#00218C] shadow-sm font-bold":
            variant === "primary",

          // SECONDARY: Outline/Filled contrast
          "bg-white dark:bg-[#080D1D] text-[#131B2E] dark:text-[#DEE1F9] border border-[#C5C5D4]/30 dark:border-[#2D3A54] hover:bg-[#F2F3FF] dark:hover:bg-[#25293A]":
            variant === "secondary",

          // INFO: Blue
          "bg-[#3B82F6] text-white hover:bg-blue-600 shadow-sm":
            variant === "info",

          // SUCCESS: Green
          "bg-[#22C55E] text-white hover:bg-emerald-600 shadow-sm":
            variant === "success",

          // WARNING: Amber
          "bg-[#F59E0B] text-white hover:bg-amber-600 shadow-sm":
            variant === "warning",

          // DANGER: Red
          "bg-[#EF4444] text-white hover:bg-rose-600 shadow-sm":
            variant === "danger",

          // GHOST: Clean outline
          "bg-[#EAEDFF] border border-transparent text-[#444652] dark:bg-[#1A1F30] dark:border-[#2D3A54]/40 dark:text-[#C5C5D6] hover:text-[#131B2E] dark:hover:text-[#DEE1F9] hover:bg-[#E2E7FF] dark:hover:bg-[#25293A]":
            variant === "ghost",
        },
        className,
      )}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {startIcon && <span className="flex items-center">{startIcon}</span>}
      {children}
      {endIcon && <span className="flex items-center">{endIcon}</span>}
    </button>
  );
};

export default Button;
