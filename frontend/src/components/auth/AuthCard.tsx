import type { ReactNode } from "react";
import BrandLogo from "../common/BrandLogo";

type AuthCardProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
};

/** Compact glass auth panel sized for a single viewport */
export default function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: AuthCardProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-white/80 px-5 py-5 shadow-[0_20px_60px_rgba(36,19,32,0.12)] backdrop-blur-2xl sm:px-7 sm:py-6 dark:border-[#D4AF37]/15 dark:bg-[#0C1018]/80 dark:shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
      <div
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-transparent"
        aria-hidden
      />

      <header className="mb-5 flex flex-col items-center text-center">
        <BrandLogo
          variant="full"
          size="md"
          priority
          className="mb-3 h-[7.5rem]! w-[7.5rem]!"
        />
        <h1 className="text-lg font-bold tracking-tight text-[#111827] dark:text-white">
          {title}
        </h1>
        <p className="mt-1 max-w-[300px] text-[11px] font-medium leading-snug text-[#6B7280] dark:text-slate-400">
          {subtitle}
        </p>
      </header>

      {children}

      {footer ? <div className="mt-4">{footer}</div> : null}
    </div>
  );
}
