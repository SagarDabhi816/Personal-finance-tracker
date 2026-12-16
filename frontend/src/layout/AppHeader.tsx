import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
  X,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/authStore";
import { useSidebar } from "../context/SidebarContext";
import { ThemeToggleButton } from "../components/common/ThemeToggleButton";

const AppHeader: React.FC = () => {
  const { isExpanded, isMobileOpen, toggleSidebar, toggleDesktopSidebar } =
    useSidebar();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [userOpen, setUserOpen] = useState(false);

  const userName = user?.user?.name || user?.name || "Finflow User";
  const initial = userName.charAt(0).toUpperCase();

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      logout();
      setUserOpen(false);
      navigate("/login", { replace: true });
    }
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-[#DAE2FD] bg-white/90 px-4 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl transition-[background-color,border-color,left] duration-200 dark:border-[#2D3A54] dark:bg-[#080D1D]/90 lg:px-8 ${
        isExpanded
          ? "lg:left-(--sidebar-width)"
          : "lg:left-(--sidebar-collapsed)"
      }`}
    >
      <div className="flex min-w-0 items-center">
        <button
          type="button"
          onClick={toggleDesktopSidebar}
          className={`hidden size-8 shrink-0 items-center justify-center rounded-lg text-[#444652] transition-colors hover:bg-[#F2F3FF] hover:text-[#131B2E] dark:text-[#DEE1F9] dark:hover:bg-[#25293A] dark:hover:text-white lg:flex ${
            isExpanded ? "" : "lg:mx-auto lg:size-6"
          }`}
          aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
          aria-expanded={isExpanded}
          title={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
        >
          {isExpanded ? (
            <PanelLeftClose className="size-6" />
          ) : (
            <PanelLeftOpen className="size-6" />
          )}
        </button>
        <button
          type="button"
          onClick={toggleSidebar}
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#444652] transition-colors hover:bg-[#E2E7FF] hover:text-[#131B2E] dark:text-[#DEE1F9] dark:hover:bg-[#25293A] dark:hover:text-white lg:hidden"
          aria-label={isMobileOpen ? "Close sidebar" : "Open sidebar"}
          aria-expanded={isMobileOpen}
        >
          {isMobileOpen ? (
            <X className="size-5" />
          ) : (
            <Menu className="size-5" />
          )}
        </button>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
        <div className="flex items-center">
          <ThemeToggleButton />
        </div>
        <div
          className="h-6 w-px bg-[#DAE2FD] dark:bg-[#2D3A54]"
          aria-hidden="true"
        />
        <div className="relative">
          <button
            type="button"
            onClick={() => setUserOpen((open) => !open)}
            className="flex h-10 items-center gap-2 rounded-lg px-2 text-sm text-[#131B2E] transition-colors hover:bg-[#F2F3FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#253C95] dark:text-[#DEE1F9] dark:hover:bg-[#1A2238] dark:focus-visible:ring-[#B9C3FF]"
            aria-haspopup="menu"
            aria-expanded={userOpen}
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-[#DDE1FF] text-sm font-semibold text-[#253C95] dark:bg-[#1A2238] dark:text-[#DEE1F9]">
              {initial}
            </span>
            <span className="hidden max-w-40 truncate sm:block">
              {userName}
            </span>
          </button>
          {userOpen && (
            <div
              className="absolute right-0 mt-2 w-52 rounded-lg border border-[#C5C5D4] bg-white p-1.5 text-[#131B2E] shadow-lg dark:border-[#2D3A54] dark:bg-[#161B2B] dark:text-[#DEE1F9]"
              role="menu"
            >
              <div className="flex items-center gap-2 px-2.5 py-2 text-sm text-[#444652] dark:text-[#C5C5D6]">
                <UserRound className="size-4 shrink-0" />
                <span className="truncate">{userName}</span>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-[#444652] transition-colors hover:bg-[#F2F3FF] hover:text-[#131B2E] dark:text-[#C5C5D6] dark:hover:bg-[#25293A] dark:hover:text-[#DEE1F9]"
              >
                <LogOut className="size-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AppHeader;
