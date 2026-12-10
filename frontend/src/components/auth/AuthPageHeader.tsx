import { LockKeyhole, WalletCards } from "lucide-react";
import AuthThemeToggle from "./AuthThemeToggle";

export default function AuthPageHeader() {
  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <span className="text-base font-bold tracking-tight text-[#253C95] dark:text-[#B9C3FF]">
          Finflow
        </span>
      </div>
      <div className="flex items-center gap-3">
        <AuthThemeToggle />
      </div>
    </header>
  );
}
