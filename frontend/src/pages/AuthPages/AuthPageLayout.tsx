import React from "react";
import { ThemeToggleButton } from "../../components/common/ThemeToggleButton";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex h-dvh max-h-dvh flex-col overflow-hidden bg-[#EDE6D9] text-[#111827] transition-colors duration-500 ease-out selection:bg-[#D4AF37]/30 dark:bg-[#03050A] dark:text-[#F8F9FA]">
      {/* Immersive full-bleed atmosphere */}
      <div
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        aria-hidden
      >
        {/* Base depth wash */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-10%,rgba(212,175,55,0.22),transparent_55%),radial-gradient(ellipse_90%_70%_at_100%_100%,rgba(184,134,11,0.18),transparent_50%),radial-gradient(ellipse_80%_60%_at_0%_80%,rgba(212,175,55,0.12),transparent_45%)] dark:bg-[radial-gradient(ellipse_120%_80%_at_50%_-10%,rgba(212,175,55,0.14),transparent_55%),radial-gradient(ellipse_90%_70%_at_100%_100%,rgba(245,215,110,0.08),transparent_50%),radial-gradient(ellipse_80%_60%_at_0%_80%,rgba(212,175,55,0.07),transparent_45%)]" />

        {/* Moving gold orbs */}
        <div className="auth-orb auth-orb-a absolute -left-[18%] -top-[12%] h-[70vmin] w-[70vmin] rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.45)_0%,transparent_65%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(212,175,55,0.22)_0%,transparent_65%)]" />
        <div className="auth-orb auth-orb-b absolute -bottom-[18%] -right-[14%] h-[65vmin] w-[65vmin] rounded-full bg-[radial-gradient(circle,rgba(166,124,0,0.35)_0%,transparent_68%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(245,215,110,0.12)_0%,transparent_68%)]" />
        <div className="auth-orb auth-orb-c absolute left-1/2 top-[42%] h-[45vmin] w-[45vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.35)_0%,transparent_70%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(212,175,55,0.06)_0%,transparent_70%)]" />

        {/* Mesh / lattice */}
        <div
          className="absolute inset-0 opacity-40 mix-blend-multiply dark:opacity-25 dark:mix-blend-screen"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='72' height='72' viewBox='0 0 72 72' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M36 0L72 36L36 72L0 36Z' fill='none' stroke='%23B8860B' stroke-opacity='0.14' stroke-width='0.7'/%3E%3C/svg%3E")`,
          }}
        />

        {/* Soft vignette so the card reads as the focus */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(80,55,20,0.12)_100%)] dark:bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.65)_100%)]" />

        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/35 to-transparent" />
      </div>

      <div className="absolute right-3 top-3 z-50 sm:right-5 sm:top-5">
        <ThemeToggleButton />
      </div>

      {/* Single viewport — no page scroll */}
      <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-y-auto overscroll-contain px-4 py-3 sm:px-6">
        <div className="auth-card-enter my-auto w-full max-w-[400px]">
          {children}
        </div>
      </main>
    </div>
  );
}
