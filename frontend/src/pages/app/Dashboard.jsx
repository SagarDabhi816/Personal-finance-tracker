import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowRightLeft,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Plus,
  ReceiptText,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import { dashboardApi } from "../../api/dashboard";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import PageMeta from "../../components/common/PageMeta";
import SkeletonLoader from "../../components/common/SkeletonLoader";
import { useTheme } from "../../context/ThemeContext";
import { formatPaiseAsRupees } from "../../utils/money";
import {
  localDateRangeToUtc,
  localMonthDateRange,
} from "../../utils/localDateRange";

const currentMonthValue = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

const localDateValue = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const monthLabel = (month) => {
  const [year, value] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, value - 1, 1));
};

const accountLabel = (account) => {
  if (!account) return "Account";
  return account.type === "bank"
    ? `${account.bankName || "Bank"} •••• ${account.accountLast4 || "----"}`
    : account.name || "Account";
};

const transactionLabel = (type) =>
  ({
    card_payment: "Card payment",
    repayment: "Borrowing repayment",
  })[type] || type.replaceAll("_", " ");

const transactionAccountLabel = (transaction) => {
  const source = accountLabel(transaction.accountId);
  if (transaction.type === "transfer") {
    return `${source} → ${accountLabel(transaction.toAccountId)}`;
  }
  if (transaction.type === "deposit" && transaction.fromAccountId) {
    return `${accountLabel(transaction.fromAccountId)} → ${source}`;
  }
  return source;
};

const transactionDescription = (transaction) => {
  if (transaction.type === "transfer") {
    return `To ${accountLabel(transaction.toAccountId)}`;
  }
  if (transaction.type === "deposit") {
    return transaction.fromAccountId
      ? `Cash deposit from ${accountLabel(transaction.fromAccountId)}`
      : transaction.depositSource?.replaceAll("_", " ") || "Deposit";
  }
  return (
    transaction.counterparty ||
    transaction.category ||
    transaction.notes ||
    transactionLabel(transaction.type)
  );
};

const transactionAmountClass = (type) => {
  if (type === "income") return "text-[#00696B] dark:text-[#44E2CD]";
  if (type === "expense") return "text-[#BA1A1A] dark:text-[#FFB4AB]";
  return "text-[#131B2E] dark:text-[#DEE1F9]";
};

const transactionAmountPrefix = (type) => {
  if (type === "income") return "+";
  if (type === "expense") return "−";
  return "";
};

const MetricCard = ({ title, value, detail, icon: Icon, tone = "neutral" }) => {
  const tones = {
    income:
      "bg-[#96EEF0] text-[#006E70] dark:bg-[#03C6B2] dark:text-[#004D44]",
    expense:
      "bg-[#FFDAD6] text-[#93000A] dark:bg-[#93000A] dark:text-[#FFDAD6]",
    neutral:
      "bg-[#E2E7FF] text-[#283F97] dark:bg-[#2F3446] dark:text-[#C5C5D6]",
  };
  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-xl bg-white p-6 shadow-sm transition-shadow duration-200 hover:shadow-md dark:border dark:border-[#2D3A54]/60 dark:bg-[#080D1D] motion-reduce:transition-none">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-4 -top-4 h-24 w-24 rounded-bl-[4rem] opacity-30 ${tones[tone]}`}
      />
      <div className="relative flex items-center justify-between gap-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#444652] dark:text-[#C5C5D6]">
          {title}
        </h2>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}
        >
          <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
        </span>
      </div>
      <div className="relative mt-2">
        <p className="whitespace-nowrap text-3xl font-bold tracking-[-0.025em] text-[#131B2E] dark:text-[#DEE1F9] 2xl:text-4xl">
          {value}
        </p>
        {detail ? (
          <p className="mt-2 text-xs leading-relaxed text-[#444652] dark:text-[#C5C5D6]">
            {detail}
          </p>
        ) : null}
      </div>
    </article>
  );
};

const Dashboard = () => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const shouldReduceMotion = useReducedMotion();
  const [rangePreset, setRangePreset] = useState("this_month");
  const [selectedMonth, setSelectedMonth] = useState(currentMonthValue());
  const [customStart, setCustomStart] = useState(localDateValue());
  const [customEnd, setCustomEnd] = useState(localDateValue());
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [showTransactionChoices, setShowTransactionChoices] = useState(false);

  const range = useMemo(() => {
    const now = new Date();
    const today = localDateValue(now);
    if (rangePreset === "this_month") {
      return localMonthDateRange(currentMonthValue(now));
    }
    if (rangePreset === "last_month") {
      return localMonthDateRange(
        currentMonthValue(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      );
    }
    if (rangePreset === "year_to_date") {
      return localDateRangeToUtc(`${now.getFullYear()}-01-01`, today);
    }
    if (rangePreset === "custom_month") {
      return localMonthDateRange(selectedMonth);
    }
    if (rangePreset === "custom_dates" && customStart && customEnd) {
      return localDateRangeToUtc(customStart, customEnd);
    }
    return null;
  }, [rangePreset, selectedMonth, customStart, customEnd]);

  useEffect(() => {
    let cancelled = false;
    if (!range?.from || !range?.to) return;

    Promise.resolve()
      .then(() => {
        if (cancelled) return null;
        setLoading(true);
        setLoadError("");
        return dashboardApi.summary({ from: range.from, to: range.to });
      })
      .then((response) => {
        if (!cancelled && response) setSummary(response.data);
      })
      .catch((error) => {
        if (!cancelled) {
          setSummary(null);
          setLoadError(
            error.response?.data?.message || "Unable to load dashboard data.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [range, retryCount]);

  const rangeLabel = useMemo(() => {
    if (rangePreset === "this_month") return "This month";
    if (rangePreset === "last_month") return "Last month";
    if (rangePreset === "year_to_date") return "Year to date";
    if (rangePreset === "custom_month") return monthLabel(selectedMonth);
    if (customStart && customEnd) return `${customStart} – ${customEnd}`;
    return "Custom date range";
  }, [rangePreset, selectedMonth, customStart, customEnd]);

  const chartData = useMemo(
    () => [
      { name: "Income", amountPaise: summary?.incomePaise || 0 },
      { name: "Expenses", amountPaise: summary?.expensePaise || 0 },
    ],
    [summary],
  );

  const netPeriodPaise =
    (summary?.incomePaise || 0) - (summary?.expensePaise || 0);
  const hasPeriodActivity =
    (summary?.incomePaise || 0) > 0 || (summary?.expensePaise || 0) > 0;
  const customRangeInvalid =
    rangePreset === "custom_dates" && (!customStart || !customEnd || !range);

  return (
    <div
      className="space-y-6 bg-[#FAF8FF] font-[Inter] text-[#131B2E] transition-colors duration-200 dark:bg-[#0E1323] dark:text-[#DEE1F9] motion-reduce:transition-none"
    >
      <PageMeta
        title="Dashboard | Finflow"
        description="Personal finance dashboard"
      />

      <header className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#444652] dark:text-[#C5C5D6]"
          >
            <span>Finflow Core</span>
            <ChevronRight aria-hidden="true" className="h-3 w-3" />
            <span className="text-[#253C95] dark:text-[#B9C3FF]">Overview</span>
          </nav>
          <h1 className="text-2xl font-bold tracking-tight text-[#131B2E] dark:text-[#DEE1F9] sm:text-3xl">
            Financial Overview
          </h1>
          <p className="mt-1 text-sm text-[#444652] dark:text-[#C5C5D6]">
            Your ledger totals and calculated balances for {rangeLabel.toLowerCase()}.
          </p>
        </div>

        <div className="flex min-w-0 flex-wrap items-end gap-2">
          <div
            aria-label="Dashboard date range"
            className="flex max-w-full flex-wrap items-center gap-1 rounded-xl bg-[#E2E7FF] p-1 dark:border dark:border-[#2D3A54]/60 dark:bg-[#25293A]"
          >
            {[
              ["this_month", "This Month"],
              ["last_month", "Last Month"],
              ["year_to_date", "YTD"],
              ["custom_dates", "Date Range"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={rangePreset === value}
                onClick={() => setRangePreset(value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none ${
                  rangePreset === value
                    ? "bg-white text-[#253C95] shadow-sm dark:bg-[#080D1D] dark:text-[#B9C3FF]"
                    : "text-[#444652] hover:text-[#131B2E] dark:text-[#C5C5D6] dark:hover:text-[#DEE1F9]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="relative flex h-10 items-center gap-2 overflow-hidden rounded-xl bg-white px-3 text-sm font-semibold shadow-sm transition-colors duration-150 focus-within:ring-2 focus-within:ring-[#253C95] dark:border dark:border-[#2D3A54]/60 dark:bg-[#080D1D] dark:focus-within:ring-[#B9C3FF] motion-reduce:transition-none">
            <CalendarDays
              aria-hidden="true"
              className="h-4 w-4 text-[#253C95] dark:text-[#B9C3FF]"
            />
            <span className="min-w-0 flex-1 truncate text-xs text-[#131B2E] dark:text-[#DEE1F9]">
              {monthLabel(selectedMonth)}
            </span>
            <ChevronDown
              aria-hidden="true"
              className="h-4 w-4 text-[#757683] dark:text-[#8F909F]"
            />
            <input
              aria-label="Choose a month"
              type="month"
              value={selectedMonth}
              onChange={(event) => {
                setSelectedMonth(event.target.value);
                setRangePreset("custom_month");
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>

          <div className="relative">
            <button
              type="button"
              aria-controls="dashboard-transaction-choices"
              aria-expanded={showTransactionChoices}
              onClick={() => setShowTransactionChoices((current) => !current)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#253C95] px-4 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-[#3F55AE] active:scale-[0.98] dark:bg-[#B9C3FF] dark:text-[#00218C] dark:hover:bg-[#7088FE] dark:hover:text-white motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              Add Transaction
            </button>
            <div
              id="dashboard-transaction-choices"
              role="menu"
              aria-label="Choose transaction type"
              aria-hidden={!showTransactionChoices}
              inert={!showTransactionChoices}
              className={`absolute right-0 z-20 mt-2 w-48 rounded-xl border border-[#C5C5D4] bg-white p-1 shadow-lg transition-[opacity,transform] duration-150 ease-out dark:border-[#2D3A54] dark:bg-[#080D1D] motion-reduce:transition-none ${
                showTransactionChoices
                  ? "translate-y-0 opacity-100"
                  : "pointer-events-none -translate-y-1 opacity-0"
              }`}
            >
              <Link
                role="menuitem"
                to="/app/income"
                onClick={() => setShowTransactionChoices(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 hover:bg-[#F2F3FF] dark:text-[#DEE1F9] dark:hover:bg-[#25293A] motion-reduce:transition-none"
              >
                Record income
              </Link>
              <Link
                role="menuitem"
                to="/app/expenses"
                onClick={() => setShowTransactionChoices(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 hover:bg-[#F2F3FF] dark:text-[#DEE1F9] dark:hover:bg-[#25293A] motion-reduce:transition-none"
              >
                Record expense
              </Link>
            </div>
          </div>
        </div>
      </header>

      {rangePreset === "custom_dates" ? (
        <div className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4 shadow-sm transition-colors duration-200 dark:border dark:border-[#2D3A54]/60 dark:bg-[#080D1D] motion-reduce:transition-none">
          <label className="grid gap-1 text-xs font-semibold text-[#444652] dark:text-[#C5C5D6]">
            From
            <input
              aria-label="Start date"
              type="date"
              value={customStart}
              max={customEnd || undefined}
              onChange={(event) => setCustomStart(event.target.value)}
              className="h-10 rounded-lg bg-[#F2F3FF] px-3 text-sm text-[#131B2E] transition-colors duration-150 dark:border dark:border-[#2D3A54]/60 dark:bg-[#161B2B] dark:text-[#DEE1F9] motion-reduce:transition-none"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-[#444652] dark:text-[#C5C5D6]">
            To
            <input
              aria-label="End date"
              type="date"
              value={customEnd}
              min={customStart || undefined}
              max={localDateValue()}
              onChange={(event) => setCustomEnd(event.target.value)}
              className="h-10 rounded-lg bg-[#F2F3FF] px-3 text-sm text-[#131B2E] transition-colors duration-150 dark:border dark:border-[#2D3A54]/60 dark:bg-[#161B2B] dark:text-[#DEE1F9] motion-reduce:transition-none"
            />
          </label>
          {customRangeInvalid ? (
            <p role="alert" className="pb-2 text-xs font-medium text-[#BA1A1A]">
              Choose a valid start and end date.
            </p>
          ) : null}
        </div>
      ) : null}

      {customRangeInvalid ? null : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonLoader
              key={index}
              type="card"
              className="min-h-40"
            />
          ))}
        </div>
      ) : loadError ? (
        <ErrorState
          title="Dashboard unavailable"
          description={loadError}
          onRetry={() => setRetryCount((count) => count + 1)}
        />
      ) : !range ? null : (
        <>
          <section
            aria-label="Financial summary"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              title="Total Income"
              value={formatPaiseAsRupees(summary?.incomePaise)}
              detail={rangeLabel}
              icon={ArrowDownRight}
              tone="income"
            />
            <MetricCard
              title="Total Expenses"
              value={formatPaiseAsRupees(summary?.expensePaise)}
              detail={rangeLabel}
              icon={ArrowUpRight}
              tone="expense"
            />
            <MetricCard
              title="Available Liquidity"
              value={formatPaiseAsRupees(summary?.availableBalancePaise)}
              detail="Calculated from opening balances and ledger activity"
              icon={Wallet}
              tone="neutral"
            />
            <MetricCard
              title="Outstanding Borrowed"
              value={formatPaiseAsRupees(summary?.outstandingLiabilityPaise)}
              detail={
                summary?.outstandingLiabilityPaise > 0
                  ? "Across unsettled borrowings"
                  : "No active liabilities"
              }
              icon={ReceiptText}
              tone="neutral"
            />
          </section>

          <section className="grid gap-6 xl:grid-cols-3">
            <article className="rounded-xl bg-white p-6 shadow-sm transition-colors duration-200 dark:border dark:border-[#2D3A54]/60 dark:bg-[#080D1D] xl:col-span-2 xl:p-8 motion-reduce:transition-none">
              <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#131B2E] dark:text-[#DEE1F9]">
                    Income vs Expenses
                  </h2>
                  <p className="mt-1 text-xs text-[#444652] dark:text-[#C5C5D6]">
                    Income and expenses for {rangeLabel.toLowerCase()}; transfers, deposits, borrowings, repayments and card payments are excluded.
                  </p>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#253C95] dark:bg-[#B9C3FF]" />
                    Income
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#BA1A1A] dark:bg-[#FFB4AB]" />
                    Expenses
                  </span>
                </div>
              </div>
              {hasPeriodActivity ? (
                <div className="h-64 rounded-xl bg-[#F2F3FF]/70 p-4 dark:border dark:border-[#2D3A54]/40 dark:bg-[#161B2B]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{ top: 8, right: 12, left: 8, bottom: 4 }}
                    >
                      <CartesianGrid
                        stroke={isDark ? "#2F3446" : "#DAE2FD"}
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: isDark ? "#C5C5D6" : "#444652",
                          fontSize: 12,
                        }}
                      />
                      <YAxis
                        width={76}
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: isDark ? "#8F909F" : "#757683",
                          fontSize: 11,
                        }}
                        tickFormatter={(value) =>
                          formatPaiseAsRupees(Number(value)).replace("₹", "")
                        }
                      />
                      <Tooltip
                        formatter={(value) => [
                          formatPaiseAsRupees(Number(value)),
                          "Amount",
                        ]}
                        contentStyle={{
                          backgroundColor: isDark ? "#080D1D" : "#FFFFFF",
                          borderRadius: 8,
                          borderColor: isDark ? "#2D3A54" : "#C5C5D4",
                          color: isDark ? "#DEE1F9" : "#131B2E",
                        }}
                      />
                      <Bar
                        dataKey="amountPaise"
                        name="Amount"
                        radius={[8, 8, 0, 0]}
                        maxBarSize={96}
                        isAnimationActive={!shouldReduceMotion}
                        animationDuration={250}
                      >
                        <Cell fill={isDark ? "#B9C3FF" : "#253C95"} />
                        <Cell fill={isDark ? "#FFB4AB" : "#BA1A1A"} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState
                  title="No income or expenses in this period"
                  description="These totals include only income and expenses. Transfers, deposits, borrowings, repayments and card payments are excluded."
                />
              )}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F2F3FF] px-4 py-2 text-xs dark:bg-[#161B2B]">
                <span className="text-[#444652] dark:text-[#C5C5D6]">
                  Net for period
                </span>
                <strong
                  className={
                    netPeriodPaise >= 0
                      ? "tabular-nums text-[#00696B] dark:text-[#44E2CD]"
                      : "tabular-nums text-[#BA1A1A] dark:text-[#FFB4AB]"
                  }
                >
                  {netPeriodPaise >= 0 ? "+" : "−"}
                  {formatPaiseAsRupees(Math.abs(netPeriodPaise))}
                </strong>
              </div>
            </article>

            <article className="flex flex-col rounded-xl bg-white p-6 shadow-sm transition-colors duration-200 dark:border dark:border-[#2D3A54]/60 dark:bg-[#080D1D] xl:p-8 motion-reduce:transition-none">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E2E7FF] text-[#253C95] dark:bg-[#25293A] dark:text-[#B9C3FF]">
                    <CreditCard aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <h2 className="text-base font-bold">Credit Card Dues</h2>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    summary?.creditCardDuePaise > 0
                      ? "bg-[#FFDCC2] text-[#6A3700] dark:bg-[#D37B1C] dark:text-[#422100]"
                      : "bg-[#96EEF0] text-[#006E70] dark:bg-[#03C6B2] dark:text-[#004D44]"
                  }`}
                >
                  {summary?.creditCardDuePaise > 0 ? "Outstanding" : "Settled"}
                </span>
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#444652] dark:text-[#C5C5D6]">
                Total outstanding
              </p>
              <p className="mt-1 text-[36px] leading-[44px] font-bold tracking-[-0.025em] tabular-nums">
                {formatPaiseAsRupees(summary?.creditCardDuePaise)}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#444652] dark:text-[#C5C5D6]">
                Card dues are shown separately and are not deducted from account balances.
              </p>
              <div className="mt-5 flex-1 space-y-2">
                {summary?.creditCards?.length ? (
                  summary.creditCards.map((card) => (
                    <div
                      key={card._id}
                      className="rounded-xl bg-[#F2F3FF] p-4 dark:border dark:border-[#2D3A54]/40 dark:bg-[#161B2B]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {card.label || "Credit card"}
                          </p>
                          <p className="mt-0.5 text-xs text-[#757683] dark:text-[#8F909F]">
                            {accountLabel(card.account)}{" "}
                            {card.last4 ? `•••• ${card.last4}` : ""}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-bold tabular-nums">
                          {formatPaiseAsRupees(card.outstandingDuePaise)}
                        </p>
                      </div>
                      <p className="mt-2 text-[11px] text-[#444652] dark:text-[#C5C5D6]">
                        {card.isActive ? "Active card" : "Inactive card"}
                      </p>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    title="No credit cards linked"
                    description="Linked credit cards and their calculated dues will appear here."
                    className="p-5"
                  />
                )}
              </div>
              <div className="mt-4 flex gap-2">
                <Link
                  to="/app/accounts"
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#E2E7FF] px-3 text-xs font-semibold text-[#283F97] transition-colors duration-150 hover:bg-[#DAE2FD] dark:bg-[#1A1F30] dark:text-[#DEE1F9] dark:hover:bg-[#25293A] motion-reduce:transition-none"
                >
                  View cards
                </Link>
                <Link
                  to="/app/card-payments"
                  aria-disabled={summary?.creditCardDuePaise <= 0}
                  className={`inline-flex h-10 flex-1 items-center justify-center rounded-xl px-3 text-xs font-semibold transition ${
                    summary?.creditCardDuePaise > 0
                      ? "bg-[#253C95] text-white hover:bg-[#3F55AE] dark:bg-[#B9C3FF] dark:text-[#00218C] dark:hover:bg-[#7088FE] dark:hover:text-white"
                      : "cursor-not-allowed bg-[#E2E7FF] text-[#757683] dark:bg-[#25293A] dark:text-[#8F909F]"
                  }`}
                  onClick={(event) => {
                    if (summary?.creditCardDuePaise <= 0) event.preventDefault();
                  }}
                >
                  Pay dues
                </Link>
              </div>
            </article>
          </section>

          <section className="grid gap-6 xl:grid-cols-3">
            <article className="rounded-xl bg-white p-6 shadow-sm transition-colors duration-200 dark:border dark:border-[#2D3A54]/60 dark:bg-[#080D1D] xl:p-8 motion-reduce:transition-none">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold">Linked Accounts</h2>
                  <span className="rounded-full bg-[#E2E7FF] px-2 py-0.5 text-[11px] font-semibold text-[#444652] dark:bg-[#25293A] dark:text-[#C5C5D6]">
                    {summary?.accounts?.length || 0}
                  </span>
                </div>
                <Link
                  to="/app/accounts"
                  className="text-xs font-semibold text-[#253C95] transition-colors duration-150 hover:text-[#3F55AE] dark:text-[#B9C3FF] dark:hover:text-[#DEE1F9] motion-reduce:transition-none"
                >
                  Manage
                </Link>
              </div>
              {summary?.accounts?.length ? (
                <div className="space-y-2">
                  {summary.accounts.map((account) => (
                    <Link
                      key={account._id}
                      to={`/app/accounts`}
                      className="flex items-center justify-between gap-3 rounded-xl bg-[#F2F3FF] p-4 transition-colors duration-150 hover:bg-[#EAEDFF] dark:border dark:border-[#2D3A54]/40 dark:bg-[#161B2B] dark:hover:bg-[#1A1F30] motion-reduce:transition-none"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                            account.type === "bank"
                              ? "bg-[#DDE1FF] text-[#283F97] dark:bg-[#2F3446] dark:text-[#DEE1F9]"
                              : "bg-[#DAE2FD] text-[#444652] dark:bg-[#25293A] dark:text-[#C5C5D6]"
                          }`}
                        >
                          {account.type === "bank" ? (
                            <Banknote aria-hidden="true" className="h-5 w-5" />
                          ) : (
                            <Wallet aria-hidden="true" className="h-5 w-5" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold">
                              {accountLabel(account)}
                            </span>
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                account.isActive
                                  ? "bg-[#00696B] dark:bg-[#44E2CD]"
                                  : "bg-[#757683] dark:bg-[#8F909F]"
                              }`}
                              title={account.isActive ? "Active" : "Inactive"}
                            />
                          </span>
                          <span className="mt-0.5 block text-xs text-[#757683] dark:text-[#8F909F]">
                            {account.ownerName
                              ? `${account.ownerName} • `
                              : ""}
                            {account.isActive ? "Active" : "Inactive"}{" "}
                            {account.type} account
                          </span>
                        </span>
                      </div>
                      <span className="shrink-0 text-right">
                        <span className="block text-2xl font-bold leading-8 tabular-nums">
                          {formatPaiseAsRupees(account.currentBalancePaise)}
                        </span>
                        {account.creditCardDuePaise > 0 ? (
                          <span className="mt-0.5 block text-[11px] text-[#6A3700] dark:text-[#FFB779]">
                            Card dues{" "}
                            {formatPaiseAsRupees(account.creditCardDuePaise)}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No accounts yet"
                  description="Create an account to see calculated balances here."
                />
              )}
            </article>

            <article className="overflow-hidden rounded-xl bg-white shadow-sm transition-colors duration-200 dark:border dark:border-[#2D3A54]/60 dark:bg-[#080D1D] xl:col-span-2 motion-reduce:transition-none">
              <div className="flex flex-wrap items-center justify-between gap-3 p-5 xl:p-6">
                <div>
                  <h2 className="text-base font-bold">
                    Recent Financial Activities
                  </h2>
                  <p className="mt-1 text-xs text-[#444652] dark:text-[#C5C5D6]">
                    Latest entries across all transaction types.
                  </p>
                </div>
                <Link
                  to="/app/history"
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#253C95] transition-colors duration-150 hover:bg-[#E2E7FF] dark:text-[#B9C3FF] dark:hover:bg-[#25293A] motion-reduce:transition-none"
                >
                  View all
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
              {summary?.recentTransactions?.length ? (
                <div className="divide-y divide-[#EAEDFF] dark:divide-[#2D3A54]/60">
                  {summary.recentTransactions.map((transaction) => {
                    const isIncome = transaction.type === "income";
                    const isExpense = transaction.type === "expense";
                    const Icon = isIncome
                      ? ArrowDownRight
                      : isExpense
                        ? ArrowUpRight
                        : transaction.type === "transfer"
                          ? ArrowRightLeft
                          : transaction.type === "card_payment"
                            ? CreditCard
                            : ReceiptText;
                    const method =
                      transaction.paymentMethodId?.label ||
                      transaction.creditCardId?.label;
                    return (
                      <div
                        key={transaction._id}
                        className="flex min-w-0 items-center justify-between gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-[#FAF8FF] dark:hover:bg-[#161B2B] motion-reduce:transition-none xl:px-6"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                              isIncome
                                ? "bg-[#96EEF0] text-[#006E70] dark:bg-[#03C6B2] dark:text-[#004D44]"
                                : isExpense
                                  ? "bg-[#FFDAD6] text-[#93000A] dark:bg-[#93000A] dark:text-[#FFDAD6]"
                                  : "bg-[#E2E7FF] text-[#283F97] dark:bg-[#2F3446] dark:text-[#C5C5D6]"
                            }`}
                          >
                            <Icon aria-hidden="true" className="h-4.5 w-4.5" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">
                              {transactionDescription(transaction)}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-[#757683] dark:text-[#8F909F]">
                              {transactionLabel(transaction.type)} ·{" "}
                              {new Date(transaction.occurredAt).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                },
                              )}
                            </span>
                            <span className="mt-0.5 block truncate text-[11px] text-[#8F909F]">
                              {transactionAccountLabel(transaction)}
                              {method ? ` · ${method}` : ""}
                            </span>
                          </span>
                        </div>
                        <span
                          className={`shrink-0 text-right text-base font-bold tabular-nums ${transactionAmountClass(
                            transaction.type,
                          )}`}
                        >
                          {transactionAmountPrefix(transaction.type)}
                          {formatPaiseAsRupees(transaction.amountPaise)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-5 pt-0 xl:p-6 xl:pt-0">
                  <EmptyState
                    title="No recent transactions"
                    description="Income, expenses, transfers and other ledger activity will appear here."
                  />
                </div>
              )}
              {summary?.recentTransactions?.length ? (
                <Link
                  to="/app/history"
                  className="flex items-center justify-center gap-1 border-t border-[#EAEDFF] bg-[#F2F3FF]/70 px-4 py-3 text-xs font-semibold text-[#253C95] transition-colors duration-150 hover:bg-[#EAEDFF] dark:border-[#2D3A54]/60 dark:bg-[#161B2B] dark:text-[#B9C3FF] dark:hover:bg-[#1A1F30] motion-reduce:transition-none"
                >
                  Open transaction history
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              ) : null}
            </article>
          </section>
        </>
      )}
    </div>
  );
};

export default Dashboard;
