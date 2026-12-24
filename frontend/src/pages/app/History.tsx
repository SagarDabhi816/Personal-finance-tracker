import { useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../../components/ui/badge/Badge";
import { Modal } from "../../components/ui/modal";
import { showToast } from "../../components/toaster/Toaster";
import {
  DataTable,
  useServerDataTable,
  type DataTableColumn,
  type DataTableMeta,
} from "../../components/ui/table";
import { TableRowActions, useTableRowActionsMenu } from "../../components/ui/table/TableRowActions";
import { listAccounts } from "../../api/accounts";
import { dashboardApi } from "../../api/dashboard";
import { formatPaiseAsRupees } from "../../utils/money";
import { localDateRangeToUtc } from "../../utils/localDateRange";
import { getApiErrorMessage } from "../../utils/apiError";
import type { Account } from "../../types/account";

const EMPTY_META: DataTableMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

const INCOME_CATEGORIES = ["Salary", "Business", "Interest", "Gift", "Other"];
const EXPENSE_CATEGORIES = [
  "Food",
  "Groceries",
  "Transport",
  "Fuel",
  "Rent",
  "Utilities",
  "Shopping",
  "Health",
  "Education",
  "Entertainment",
  "Travel",
  "Other",
];
const TRANSACTION_TYPES = [
  { value: "income", label: "Income" },
  { value: "expense", label: "Expense" },
  { value: "transfer", label: "Transfer" },
  { value: "deposit", label: "Deposit" },
  { value: "borrowing", label: "Borrowing" },
  { value: "repayment", label: "Borrowing repayment" },
  { value: "card_payment", label: "Card payment" },
];

const typeBadge = (type: string) => {
  if (type === "income") return "success";
  if (type === "expense") return "error";
  if (type === "borrowing") return "warning";
  if (type === "repayment") return "info";
  return "light";
};

const typeLabel: Record<string, string> = {
  card_payment: "Card payment",
  repayment: "Borrowing repayment",
  transfer: "Transfer",
  deposit: "Deposit",
};

const accountLabel = (account: Account | null | undefined) => {
  if (!account || typeof account === "string") return "—";
  return account.type === "bank"
    ? `${account.bankName || "Bank"} •••• ${account.accountLast4 || "----"}`
    : account.name || "Account";
};

const dateInputClass =
  "h-10 rounded-xl border border-[var(--color-border)] bg-white px-3 text-sm text-[var(--color-text-primary)] dark:bg-[#111726]";

const EMPTY_FILTERS: Record<string, string> = {};

const History = () => {
  const table = useServerDataTable({
    initialLimit: 10,
    initialSortBy: "occurredAt",
    initialSortOrder: "DESC",
  });
  const rowMenu = useTableRowActionsMenu();
  const [items, setItems] = useState<any[]>([]);
  const [meta, setMeta] = useState<DataTableMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<any | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);

  const requestParams = useMemo(() => {
    const params = table.toApiParams();
    delete params.startDate;
    delete params.endDate;
    const dateRange = localDateRangeToUtc(
      table.query.filters.startDate,
      table.query.filters.endDate,
    );
    if (!dateRange) return null;
    return { ...params, ...dateRange };
  }, [table.toApiParams, table.query.filters]);

  const dateFilterInvalid =
    Boolean(table.query.filters.startDate || table.query.filters.endDate) &&
    !localDateRangeToUtc(
      table.query.filters.startDate,
      table.query.filters.endDate,
    );

  useEffect(() => {
    let cancelled = false;
    listAccounts()
      .then((response) => {
        if (!cancelled) setAccounts(response.data.items);
      })
      .catch((error) => {
        if (!cancelled) {
          showToast({
            message:
              getApiErrorMessage(error, "Unable to load account filters"),
            type: "error",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!requestParams) {
      setItems([]);
      setMeta(EMPTY_META);
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setLoading(true);
    dashboardApi
      .history(requestParams)
      .then((response) => {
        if (!cancelled) {
          setItems(response.data.items);
          setMeta(response.data.meta || EMPTY_META);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          showToast({
            message:
              getApiErrorMessage(error, "Unable to load transaction history"),
            type: "error",
          });
          setItems([]);
          setMeta(EMPTY_META);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [requestParams]);

  const openDetail = async (record: any) => {
    try {
      const response = await dashboardApi.detail(record._id);
      setDetail(response.data.transaction);
    } catch (error) {
      showToast({
        message:
          getApiErrorMessage(error, "Unable to load transaction details"),
        type: "error",
      });
    }
  };

  const columns: DataTableColumn<any>[] = [
    {
      id: "occurredAt",
      header: "Date",
      sortable: true,
      cell: (record) =>
        new Date(record.occurredAt).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
    },
    {
      id: "type",
      header: "Type",
      sortable: true,
      cell: (record) => (
        <Badge withDot className="capitalize" color={typeBadge(record.type) as any}>
          {typeLabel[record.type] || record.type.replace("_", " ")}
        </Badge>
      ),
    },
    {
      id: "counterparty",
      header: "Description",
      cell: (record) =>
        record.type === "transfer"
          ? `To ${accountLabel(record.toAccountId)}`
          : record.type === "deposit"
            ? record.fromAccountId
              ? `Cash from ${accountLabel(record.fromAccountId)}`
              : record.depositSource?.replace("_", " ") || "Deposit"
            : record.counterparty || record.category || record.notes || "—",
    },
    {
      id: "category",
      header: "Category",
      cell: (record) => record.category || "—",
    },
    {
      id: "accountId",
      header: "Account",
      cell: (record) => accountLabel(record.accountId),
    },
    {
      id: "paymentMethodId",
      header: "Payment Method",
      cell: (record) =>
        record.paymentMethodId?.label || record.creditCardId?.label || "—",
    },
    {
      id: "amountPaise",
      header: "Amount",
      sortable: true,
      className: "text-right tabular-nums",
      headerClassName: "text-right",
      cell: (record) => formatPaiseAsRupees(record.amountPaise),
    },
    {
      id: "actions",
      header: "Actions",
      headerClassName: "text-center",
      className: "text-center",
      cell: (record) => (
        <TableRowActions
          rowId={record._id}
          menu={rowMenu}
          actions={[
            {
              id: "details",
              label: "View Details",
              icon: <Eye />,
              onClick: () => openDetail(record),
            },
          ]}
        />
      ),
    },
  ];

  const filterFields = [
    {
      id: "type",
      label: "Transaction type",
      type: "select" as const,
      options: TRANSACTION_TYPES,
    },
    {
      id: "category",
      label: "Category",
      type: "select" as const,
      options: [...new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES])].map(
        (category) => ({ value: category, label: category }),
      ),
    },
    {
      id: "accountId",
      label: "Account",
      type: "select" as const,
      options: accounts.map((account) => ({
        value: account._id,
        label: accountLabel(account),
      })),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-(--color-text-primary)">
            Transaction History
          </h1>
          <p className="mt-1 text-sm text-(--color-text-secondary)">
            Review and filter your complete financial ledger.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/app/transfers"
            className="rounded-lg border border-(--color-border) px-3 py-2 text-sm font-medium text-(--color-text-primary) hover:bg-(--color-accent-subtle)"
          >
            New transfer
          </Link>
          <Link
            to="/app/deposits"
            className="rounded-lg border border-(--color-border) px-3 py-2 text-sm font-medium text-(--color-text-primary) hover:bg-(--color-accent-subtle)"
          >
            New deposit
          </Link>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={items}
        rowKey={(record) => record._id}
        loading={loading}
        meta={meta}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search descriptions, notes, or categories..."
        filterFields={filterFields}
        filterValues={table.query.filters || EMPTY_FILTERS}
        onFilterChange={table.setFilter}
        onClearFilters={table.clearFilters}
        toolbarSecondary={
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-xs font-medium text-(--color-text-secondary)">
              From
              <input
                type="date"
                aria-label="Filter from date"
                value={table.query.filters.startDate || ""}
                onChange={(event) =>
                  table.setFilter("startDate", event.target.value)
                }
                className={`${dateInputClass}  [&::-webkit-calendar-picker-indicator]:cursor-pointer dark:[&::-webkit-calendar-picker-indicator]:invert `}
              />
            </label>
            <label className="grid gap-1 text-xs font-medium text-(--color-text-secondary)">
              To
              <input
                type="date"
                aria-label="Filter to date"
                value={table.query.filters.endDate || ""}
                onChange={(event) =>
                  table.setFilter("endDate", event.target.value)
                }
                className={` ${dateInputClass}  [&::-webkit-calendar-picker-indicator]:cursor-pointer dark:[&::-webkit-calendar-picker-indicator]:invert `}
              />
            </label>
            <p className="pb-2 text-xs text-(--color-text-muted)">
              Dates use your local calendar.
            </p>
            {dateFilterInvalid ? (
              <p role="alert" className="pb-2 text-xs font-medium text-rose-600">
                Choose valid dates with the start on or before the end.
              </p>
            ) : null}
          </div>
        }
        sortBy={table.query.sortBy}
        sortOrder={table.query.sortOrder}
        onSort={table.toggleSort}
        serverSide
        onPageChange={table.setPage}
        onLimitChange={table.setLimit}
        emptyTitle="No transactions found"
        emptyDescription="Transactions will appear here after they are recorded, or adjust the selected filters."
      />

      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        closeOnOutsideClick
      >
        {detail && (
          <div className="p-6">
            <h2 className="text-lg font-bold">Transaction Details</h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <Detail
                label="Type"
                value={typeLabel[detail.type] || detail.type.replace("_", " ")}
              />
              <Detail
                label="Amount"
                value={formatPaiseAsRupees(detail.amountPaise)}
              />
              <Detail
                label="Date"
                value={new Date(detail.occurredAt).toLocaleString("en-IN")}
              />
              <Detail label="Category" value={detail.category || "—"} />
              <Detail label="Account" value={accountLabel(detail.accountId)} />
              {detail.type === "transfer" && (
                <Detail
                  label="Destination account"
                  value={accountLabel(detail.toAccountId)}
                />
              )}
              {detail.type === "deposit" && (
                <>
                  <Detail
                    label="Deposit source"
                    value={detail.depositSource?.replaceAll("_", " ") || "—"}
                  />
                  {detail.fromAccountId && (
                    <Detail
                      label="Cash source account"
                      value={accountLabel(detail.fromAccountId)}
                    />
                  )}
                </>
              )}
              <Detail
                label="Payment method"
                value={
                  detail.paymentMethodId?.label ||
                  detail.creditCardId?.label ||
                  "—"
                }
              />
              {detail.counterparty ? (
                <Detail label="Counterparty" value={detail.counterparty} />
              ) : null}
              <Detail label="Notes" value={detail.notes || "—"} />
              {detail.borrowingId && (
                <Detail
                  label="Related borrowing"
                  value={
                    detail.borrowingId.counterparty || "Related borrowing"
                  }
                />
              )}
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
};

const Detail = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-lg border border-(--color-border) p-3">
    <dt className="text-sm text-(--color-text-secondary)">{label}</dt>
    <dd className="mt-1 wrap-break-word font-semibold">{value}</dd>
  </div>
);

export default History;
