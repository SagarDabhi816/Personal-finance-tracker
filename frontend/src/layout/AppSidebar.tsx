import { Link, NavLink } from "react-router-dom";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CreditCard,
  Grid,
  HandCoins,
  History as HistoryIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Wallet,
} from "lucide-react";
import BrandLogo from "../components/common/BrandLogo";
import { useSidebar } from "../context/SidebarContext";

const financeNav = [
  { label: "Dashboard", to: "/app", icon: Grid },
  { label: "Accounts", to: "/app/accounts", icon: Wallet },
  { label: "Income", to: "/app/income", icon: ArrowDownCircle },
  { label: "Expenses", to: "/app/expenses", icon: ArrowUpCircle },
  { label: "Card Payments", to: "/app/card-payments", icon: CreditCard },
  { label: "Borrowings", to: "/app/borrowings", icon: HandCoins },
  { label: "History", to: "/app/history", icon: HistoryIcon },
];

const AppSidebar: React.FC = () => {
  const {
    isExpanded,
    isMobileOpen,
    closeSidebar,
    toggleDesktopSidebar,
  } = useSidebar();

  return (
    <aside
      className={`fixed top-0 left-0 z-50 flex h-screen w-[var(--sidebar-width)] flex-col border-r border-[#C5C5D4]/60 bg-white text-[#131B2E] shadow-[0_1px_8px_rgba(0,0,0,0.04)] transition-[width,transform] duration-300 ease-in-out dark:border-[#2D3A54] dark:bg-[#080D1D] dark:text-[#DEE1F9] dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] lg:overflow-x-hidden ${
        isMobileOpen ? "translate-x-0" : "-translate-x-full"
      } lg:translate-x-0 ${
        isExpanded ? "" : "lg:w-[var(--sidebar-collapsed)]"
      }`}
      aria-label="Primary sidebar"
    >
      <div
        className={`flex min-h-16 items-center justify-between border-b border-[#C5C5D4]/60 py-4 dark:border-[#2D3A54] ${
          isExpanded ? "gap-2 px-3" : "gap-0 px-3 lg:px-2"
        }`}
      >
        <Link
          to="/app"
          className={`flex min-w-0 items-center gap-3 ${
            isExpanded ? "" : "lg:mx-auto lg:gap-0"
          }`}
          aria-label="Finflow dashboard"
        >
          <BrandLogo
            variant="icon"
            size="sm"
            priority
            className="bg-gradient-to-br from-[#3F55AE] to-[#00696B] dark:from-[#7088FE] dark:to-[#44E2CD]"
          />
          <span className={`min-w-0 ${isExpanded ? "" : "lg:hidden"}`}>
            <span className="block truncate text-base font-semibold leading-5 text-[#253C95] dark:text-[#B9C3FF]">
              Finflow
            </span>
            <span className="block truncate text-xs leading-4 text-[#444652] dark:text-[#C5C5D6]">
              Finance Manager
            </span>
          </span>
        </Link>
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
            <PanelLeftClose className="size-5" />
          ) : (
            <PanelLeftOpen className="size-5" />
          )}
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-4">
        <nav aria-label="Main navigation">
          <ul className="flex flex-col gap-1">
            {financeNav.map(({ label, to, icon: Icon }) => {
              return (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={to === "/app"}
                    onClick={closeSidebar}
                    title={isExpanded ? undefined : label}
                    className={({ isActive }) =>
                      `flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium leading-[18px] transition-colors duration-200 lg:transition-[width,background-color,color] ${
                        isExpanded
                          ? ""
                          : "lg:mx-auto lg:w-10 lg:justify-center lg:px-0"
                      } ${
                        isActive
                          ? "bg-[#3F55AE] text-[#CAD2FF] dark:bg-[#7088FE] dark:text-[#001C7B]"
                          : "text-[#444652] hover:bg-[#E2E7FF] hover:text-[#131B2E] dark:text-[#DEE1F9] dark:hover:bg-[#1A2238] dark:hover:text-white"
                      }`
                    }
                  >
                    <Icon className="size-5 shrink-0" strokeWidth={1.75} />
                    <span className={`min-w-0 truncate ${isExpanded ? "" : "lg:hidden"}`}>
                      {label}
                    </span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
