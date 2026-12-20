import { useCallback, useEffect, useMemo, useState } from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import {
  ChartNoAxesColumnIncreasing,
  CircleCheck,
  Edit,
  HandCoins,
  Landmark,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { showToast } from "../../components/toaster/Toaster";
import Button from "../../components/ui/button/Button";
import { Modal } from "../../components/ui/modal";
import ConfirmationDialog from "../../components/common/ConfirmationDialog";
import SkeletonLoader from "../../components/common/SkeletonLoader";
import FormikInput from "../../components/form/formik/FormikInput";
import FormikSelect from "../../components/form/formik/FormikSelect";
import FormikTextarea from "../../components/form/formik/FormikTextarea";
import Badge from "../../components/ui/badge/Badge";
import {
  DataTable,
  useServerDataTable,
  type DataTableColumn,
  type DataTableMeta,
} from "../../components/ui/table";
import {
  TableRowActions,
  useTableRowActionsMenu,
} from "../../components/ui/table/TableRowActions";
import { listAccounts } from "../../api/accounts";
import { borrowingApi } from "../../api/borrowings";
import { getApiErrorMessage } from "../../utils/apiError";
import { isValidNotFutureCalendarDate } from "../../utils/calendarDate.js";
import { paiseFromRupees, formatPaiseAsRupees } from "../../utils/money";
import type { Account } from "../../types/account";

const EMPTY_META: DataTableMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};
const EMPTY_SUMMARY = {
  totalBorrowedPaise: 0,
  totalRepaidPaise: 0,
  totalOutstandingPaise: 0,
};

interface BorrowingRecord {
  _id: string;
  counterparty: string;
  occurredAt: string;
  outstandingPaise: number;
}

interface RepaymentRecord {
  _id: string;
  amountPaise: number;
  occurredAt: string;
  accountId?: string | { _id: string } | null;
  notes?: string;
}

interface RepaymentModalProps {
  open: boolean;
  borrowing: BorrowingRecord | null;
  repayment: RepaymentRecord | null;
  accounts: Account[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const localDateTime = (value?: string) => {
  if (!value) {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
    return {
      date: local.toISOString().slice(0, 10),
      time: local.toISOString().slice(11, 16),
    };
  }
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return {
    date: local.toISOString().slice(0, 10),
    time: local.toISOString().slice(11, 16),
  };
};

const accountLabel = (account: any) =>
  account?.type === "bank"
    ? `${account.bankName || "Bank"} •••• ${account.accountLast4 || "----"}`
    : account?.name || "Account";

const borrowingStatus = (
  borrowing: any,
): "Outstanding" | "Partially Repaid" | "Fully Repaid" => {
  if (borrowing.outstandingPaise <= 0) return "Fully Repaid";
  if (borrowing.repaidPaise > 0) return "Partially Repaid";
  return "Outstanding";
};

const borrowingInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : (parts[0]?.slice(0, 2) || "?").toUpperCase();
};

const formattedBorrowingDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const Borrowings = () => {
  const table = useServerDataTable({
    initialLimit: 10,
    initialSortBy: "occurredAt",
    initialSortOrder: "DESC",
  });
  const rowMenu = useTableRowActionsMenu();
  const [items, setItems] = useState<any[]>([]);
  const [meta, setMeta] = useState<DataTableMeta>(EMPTY_META);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [repaymentOpen, setRepaymentOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [selected, setSelected] = useState<any | null>(null);
  const [detail, setDetail] = useState<{
    borrowing: any;
    repayments: any[];
  } | null>(null);
  const [deleting, setDeleting] = useState<any | null>(null);
  const [repaymentEditing, setRepaymentEditing] = useState<any | null>(null);
  const [repaymentDeleting, setRepaymentDeleting] = useState<any | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const response = await borrowingApi.list(table.toApiParams());
      setItems(response.data.items);
      setMeta(response.data.meta || EMPTY_META);
      setSummary(response.data.summary || EMPTY_SUMMARY);
    } catch (error) {
      showToast({
        message: getApiErrorMessage(error, "Unable to load borrowings"),
        type: "error",
      });
      setItems([]);
      setMeta(EMPTY_META);
      setSummary(EMPTY_SUMMARY);
    } finally {
      setLoading(false);
    }
  };

  const loadAccounts = async () => {
    try {
      const response = await listAccounts();
      setAccounts(response.data.items.filter((account) => account.isActive));
    } catch (error) {
      showToast({
        message: getApiErrorMessage(error, "Unable to load accounts"),
        type: "error",
      });
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    let cancelled = false;
    borrowingApi
      .list(table.toApiParams())
      .then((response) => {
        if (!cancelled) {
          setItems(response.data.items);
          setMeta(response.data.meta || EMPTY_META);
          setSummary(response.data.summary || EMPTY_SUMMARY);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          showToast({
            message: getApiErrorMessage(error, "Unable to load borrowings"),
            type: "error",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [table.fetchKey]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (borrowing: any) => {
    setEditing(borrowing);
    setFormOpen(true);
  };

  const openDetail = useCallback(async (borrowing: any) => {
    setSelected(borrowing);
    setDetail(null);
    try {
      const response = await borrowingApi.detail(borrowing._id);
      setDetail(response.data);
    } catch (error) {
      showToast({
        message: getApiErrorMessage(error, "Unable to load borrowing details"),
        type: "error",
      });
    }
  }, []);

  useEffect(() => {
    if (!items.length) {
      setSelected(null);
      setDetail(null);
      return;
    }

    const currentSelection = items.find((item) => item._id === selected?._id);
    if (!currentSelection) {
      void openDetail(items[0]);
    } else if (currentSelection !== selected) {
      setSelected(currentSelection);
    }
  }, [items, selected, openDetail]);

  const openRepayment = async (borrowing: any) => {
    setSelected(borrowing);
    setRepaymentEditing(null);
    setRepaymentOpen(true);
  };

  const openRepaymentEdit = (repayment: any) => {
    if (
      !detail?.borrowing?.accountId?.isActive ||
      !repayment.accountId?.isActive
    ) {
      return;
    }
    setSelected(detail.borrowing);
    setRepaymentEditing(repayment);
    setRepaymentOpen(true);
  };

  const handleRepaymentDelete = async () => {
    if (!repaymentDeleting) return;
    try {
      await borrowingApi.repaymentDelete(repaymentDeleting._id);
      showToast({ message: "Repayment deleted", type: "success" });
      setRepaymentDeleting(null);
      await loadData();
      if (detail?.borrowing) {
        const response = await borrowingApi.detail(detail.borrowing._id);
        setDetail(response.data);
      }
    } catch (error) {
      showToast({
        message: getApiErrorMessage(error, "Unable to delete repayment"),
        type: "error",
      });
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await borrowingApi.delete(deleting._id);
      showToast({ message: "Borrowing deleted", type: "success" });
      setDeleting(null);
      await loadData();
    } catch (error) {
      showToast({
        message: getApiErrorMessage(error, "Unable to delete borrowing"),
        type: "error",
      });
    }
  };

  const initialBorrowingValues = useMemo(() => {
    if (!editing) {
      const now = localDateTime();
      return {
        counterparty: "",
        amount: "",
        date: now.date,
        time: now.time,
        accountId: "",
        notes: "",
      };
    }
    const dateTime = localDateTime(editing.occurredAt);
    return {
      counterparty: editing.counterparty || "",
      amount: ((editing.amountPaise || 0) / 100).toFixed(2),
      date: dateTime.date,
      time: dateTime.time,
      accountId:
        typeof editing.accountId === "string"
          ? editing.accountId
          : editing.accountId?._id || "",
      notes: editing.notes || "",
    };
  }, [editing]);

  const borrowingSchema = Yup.object({
    counterparty: Yup.string()
      .trim()
      .required("Person/lender name is required")
      .max(100, "Person/lender name must be 100 characters or fewer"),
    amount: Yup.string()
      .required("Amount is required")
      .test("money", "Enter a valid positive amount", (value) => {
        const paise = paiseFromRupees(value || "");
        return paise !== null && paise >= 1;
      }),
    date: Yup.string()
      .required("Date is required")
      .test(
        "not-future",
        "Date cannot be in the future",
        (value) =>
          !value || isValidNotFutureCalendarDate(value, localDateTime().date),
      ),
    time: Yup.string()
      .required("Time is required")
      .test(
        "not-future",
        "Date and time cannot be in the future",
        function (value) {
          return (
            !this.parent.date ||
            !value ||
            new Date(`${this.parent.date}T${value}`).getTime() <= Date.now()
          );
        },
      ),
    accountId: Yup.string().required("Receiving account is required"),
    notes: Yup.string().max(500, "Notes must be 500 characters or fewer"),
  });

  const accountOptions = accounts.map((account) => ({
    value: account._id,
    label: accountLabel(account),
  }));

  const columns: DataTableColumn<any>[] = [
    {
      id: "counterparty",
      header: "Person Name",
      sortable: true,
      className: "min-w-[220px]",
      cell: (row) => {
        const status = borrowingStatus(row);
        const avatarClass =
          status === "Outstanding"
            ? "bg-[#FFDCC2] text-[#2E1500] dark:bg-[#FFDCC1] dark:text-[#2E1500]"
            : status === "Partially Repaid"
              ? "bg-[#DDE1FF] text-[#001454] dark:bg-[#DEE1FF] dark:text-[#001258]"
              : "bg-[#96EEF0] text-[#002021] dark:bg-[#62FAE3] dark:text-[#00201C]";

        return (
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarClass}`}
            >
              {borrowingInitials(row.counterparty)}
            </span>
            <div className="flex min-w-0 flex-col">
              <button
                type="button"
                aria-label={`View details for ${row.counterparty}`}
                onClick={() => void openDetail(row)}
                className="truncate text-left text-sm font-semibold text-[#131B2E] transition-colors hover:text-[#253C95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#253C95]/40 dark:text-[#DEE1F9] dark:hover:text-[#B9C3FF] dark:focus-visible:ring-[#B9C3FF]/50"
              >
                {row.counterparty}
              </button>
              {row.notes ? (
                <span className="max-w-55 truncate text-xs text-[#757683] dark:text-[#8F909F]">
                  {row.notes}
                </span>
              ) : null}
            </div>
          </div>
        );
      },
    },
    {
      id: "occurredAt",
      header: "Borrowed Date",
      sortable: true,
      className: "whitespace-nowrap",
      cell: (row) => formattedBorrowingDate(row.occurredAt),
    },
    {
      id: "amountPaise",
      header: "Original (₹)",
      sortable: true,
      headerClassName: "text-right",
      className: "text-right font-medium tabular-nums whitespace-nowrap",
      cell: (row) => formatPaiseAsRupees(row.amountPaise),
    },
    {
      id: "repaidPaise",
      header: "Repaid (₹)",
      headerClassName: "text-right",
      className:
        "text-right font-medium tabular-nums whitespace-nowrap text-[#00696B] dark:text-[#44E2CD]",
      cell: (row) => formatPaiseAsRupees(row.repaidPaise),
    },
    {
      id: "outstandingPaise",
      header: "Outstanding (₹)",
      headerClassName: "text-right",
      className: "text-right font-semibold tabular-nums whitespace-nowrap",
      cell: (row) => (
        <span
          className={
            row.outstandingPaise > 0
              ? "text-[#8C4B00] dark:text-[#D37B1C]"
              : "text-[#757683] dark:text-[#8F909F]"
          }
        >
          {formatPaiseAsRupees(row.outstandingPaise)}
        </span>
      ),
    },
    {
      id: "progress",
      header: "Repayment Progress",
      className: "min-w-[150px]",
      cell: (row) => {
        const percent =
          row.amountPaise > 0
            ? Math.min(
                100,
                Math.round((row.repaidPaise / row.amountPaise) * 100),
              )
            : 0;
        const progressClass =
          borrowingStatus(row) === "Outstanding"
            ? "bg-[#8C4B00] dark:bg-[#D37B1C]"
            : borrowingStatus(row) === "Partially Repaid"
              ? "bg-[#253C95] dark:bg-[#B9C3FF]"
              : "bg-[#00696B] dark:bg-[#44E2CD]";

        return (
          <div className="flex min-w-30 flex-col gap-1">
            <div className="flex justify-between gap-2 text-[11px] text-[#757683] dark:text-[#8F909F]">
              <span className="font-semibold text-[#253C95] dark:text-[#B9C3FF]">
                {percent}%
              </span>
              <span className="whitespace-nowrap">
                {formatPaiseAsRupees(row.outstandingPaise)} left
              </span>
            </div>
            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E7FF] dark:bg-[#25293A]"
              role="progressbar"
              aria-label={`Repayment progress for ${row.counterparty}`}
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none ${progressClass}`}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      id: "status",
      header: "Status",
      className: "whitespace-nowrap",
      cell: (row) => <BorrowingStatusBadge borrowing={row} />,
    },
    {
      id: "actions",
      header: "Actions",
      headerClassName: "text-right",
      className: "text-right",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          {row.outstandingPaise > 0 ? (
            <button
              type="button"
              onClick={() => void openRepayment(row)}
              className="rounded bg-[#EAEDFF] px-2.5 py-1 text-[11px] font-semibold text-[#253C95] transition-colors hover:bg-[#3F55AE] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#253C95]/40 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 dark:bg-[#25293A] dark:text-[#B9C3FF] dark:hover:bg-[#7088FE] dark:hover:text-[#001C7B]"
            >
              Record Repay
            </button>
          ) : null}
          <TableRowActions
            rowId={row._id}
            menu={rowMenu}
            actions={[
              {
                id: "details",
                label: "View Details",
                onClick: () => void openDetail(row),
              },
              {
                id: "repay",
                label: "Add Repayment",
                onClick: () => void openRepayment(row),
                disabled: row.outstandingPaise <= 0,
              },
              {
                id: "edit",
                label: "Edit",
                icon: <Edit />,
                onClick: () => openEdit(row),
              },
              {
                id: "delete",
                label: "Delete",
                icon: <Trash2 />,
                onClick: () => setDeleting(row),
                tone: "danger",
              },
            ]}
          />
        </div>
      ),
    },
  ];

  const activeBorrowing = detail?.borrowing || selected;
  const activeRepaidPaise =
    activeBorrowing?.repaidPaise ||
    Math.max(
      0,
      (activeBorrowing?.amountPaise || 0) -
        (activeBorrowing?.outstandingPaise || 0),
    );
  const activeOutstandingPaise = activeBorrowing?.outstandingPaise || 0;
  const activeProgress =
    activeBorrowing?.amountPaise > 0
      ? Math.min(
          100,
          Math.round((activeRepaidPaise / activeBorrowing.amountPaise) * 100),
        )
      : 0;
  const otherOpenBorrowings = items.filter(
    (item) => item._id !== activeBorrowing?._id && item.outstandingPaise > 0,
  );

  return (
    <div className="min-h-screen  bg-[#FAF8FF] flex flex-col gap-6 dark:bg-[#0E1323]">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-[#131B2E] dark:text-[#DEE1F9] sm:text-3xl">
            Borrowed Money
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#444652] dark:text-[#C5C5D6]">
            Track personal loans, repayments, and outstanding liabilities.
          </p>
        </div>
      </div>

      <div
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-busy={loading}
      >
        {loading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <SkeletonLoader
              key={index}
              type="card"
              variant="finflow"
              className="min-h-36"
            />
          ))
        ) : (
          <>
            <SummaryCard
              label="Total Borrowed"
              value={formatPaiseAsRupees(summary.totalBorrowedPaise)}
              icon={<HandCoins className="h-5 w-5" />}
              tone="primary"
              note="Cumulative borrowing"
            />
            <SummaryCard
              label="Total Repaid"
              value={formatPaiseAsRupees(summary.totalRepaidPaise)}
              icon={<CircleCheck className="h-5 w-5" />}
              tone="secondary"
              note={
                summary.totalBorrowedPaise > 0
                  ? `${Math.round(
                      (summary.totalRepaidPaise / summary.totalBorrowedPaise) *
                        100,
                    )}% of total borrowed`
                  : "No repayments yet"
              }
            />
            <SummaryCard
              label="Outstanding Liability"
              value={formatPaiseAsRupees(summary.totalOutstandingPaise)}
              icon={<TriangleAlert className="h-5 w-5" />}
              tone="tertiary"
              note="Remaining balance"
            />
            <SummaryCard
              label="Borrowing Records"
              value={meta.total.toLocaleString("en-IN")}
              icon={<ChartNoAxesColumnIncreasing className="h-5 w-5" />}
              tone="neutral"
              note="Records in the current result"
            />
          </>
        )}
      </div>

      <DataTable
        variant="finflow"
        columns={columns}
        rows={items}
        rowKey={(row) => row._id}
        rowClassName={(row) =>
          selected?._id === row._id ? "bg-[#E2E7FF]/60 dark:bg-[#25293A]" : ""
        }
        loading={loading}
        meta={meta}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search by person name..."
        sortBy={table.query.sortBy}
        sortOrder={table.query.sortOrder}
        onSort={table.toggleSort}
        onPageChange={table.setPage}
        onLimitChange={table.setLimit}
        emptyTitle="No borrowings found"
        emptyDescription="Add your first borrowing to start tracking it."
        emptyActionLabel="Add Borrowing"
        onEmptyAction={openCreate}
        customToolbar={
          <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between lg:p-6">
            <label className="relative flex min-w-0 w-full max-w-md items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#757683] dark:text-[#8F909F]"
              />
              <input
                type="search"
                value={table.searchInput}
                onChange={(event) => table.setSearchInput(event.target.value)}
                placeholder="Search by person name..."
                aria-label="Search borrowings by person"
                className="h-10 w-full rounded-lg border-0 bg-[#F2F3FF] py-2 pl-9 pr-3 text-sm text-[#131B2E] outline-none transition focus:bg-white focus:ring-2 focus:ring-[#253C95]/30 placeholder:text-[#757683] dark:bg-[#161B2B] dark:text-[#DEE1F9] dark:focus:bg-[#0E1323] dark:focus:ring-[#B9C3FF]/40 dark:placeholder:text-[#8F909F]"
              />
            </label>
            <Button
              startIcon={<Plus className="h-4 w-4" />}
              onClick={openCreate}
              className="h-9 shrink-0 px-3 py-1.5 text-xs"
            >
              Record Borrowing
            </Button>
          </div>
        }
      />

      {activeBorrowing && detail ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
          <section className="flex flex-col gap-4 rounded-xl border border-[#C5C5D4]/30 bg-white p-4 shadow-sm dark:border-[#2D3A54]/50 dark:bg-[#080D1D] sm:p-6 lg:col-span-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#DDE1FF] text-base font-bold text-[#001454] dark:bg-[#DEE1FF] dark:text-[#001258]">
                  {borrowingInitials(activeBorrowing.counterparty)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-xl font-semibold text-[#131B2E] dark:text-[#DEE1F9]">
                      {activeBorrowing.counterparty}
                    </h2>
                    <BorrowingStatusBadge borrowing={activeBorrowing} />
                  </div>
                  <p className="mt-1 text-xs text-[#757683] dark:text-[#8F909F]">
                    Borrowed{" "}
                    {formattedBorrowingDate(activeBorrowing.occurredAt)}
                    {activeBorrowing.notes ? ` · ${activeBorrowing.notes}` : ""}
                  </p>
                </div>
              </div>
              {activeOutstandingPaise > 0 ? (
                <Button
                  startIcon={<Plus className="h-4 w-4" />}
                  onClick={() => void openRepayment(activeBorrowing)}
                  className="h-9 shrink-0 px-3 py-1.5 text-xs dark:bg-[#25293A] dark:text-[#B9C3FF]"
                >
                  Pay {activeBorrowing.counterparty}
                </Button>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl bg-[#F2F3FF] p-4 dark:bg-[#161B2B] md:grid-cols-4">
              <DetailMetric
                label="Original Borrowing"
                value={formatPaiseAsRupees(activeBorrowing.amountPaise)}
              />
              <DetailMetric
                label="Receiving Account"
                value={accountLabel(activeBorrowing.accountId)}
                icon={
                  <Landmark className="h-4 w-4 text-[#253C95] dark:text-[#B9C3FF]" />
                }
              />
              <DetailMetric
                label="Total Repaid"
                value={formatPaiseAsRupees(activeRepaidPaise)}
                tone="secondary"
              />
              <DetailMetric
                label="Current Outstanding"
                value={formatPaiseAsRupees(activeOutstandingPaise)}
                tone="tertiary"
              />
            </div>

            <div className="flex flex-col gap-2 rounded-xl bg-[#EAEDFF] p-4 dark:bg-[#1A1F30]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#131B2E] dark:text-[#DEE1F9]">
                  Repayment Progress
                </span>
                <span className="font-semibold text-[#253C95] dark:text-[#B9C3FF]">
                  {activeProgress}% repaid
                </span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full bg-[#DAE2FD] dark:bg-[#2F3446]"
                role="progressbar"
                aria-label={`Repayment progress for ${activeBorrowing.counterparty}`}
                aria-valuenow={activeProgress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-[#00696B] transition-[width] duration-500 motion-reduce:transition-none dark:bg-[#44E2CD]"
                  style={{ width: `${activeProgress}%` }}
                />
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-[11px]">
                <span className="text-[#00696B] dark:text-[#44E2CD]">
                  {formatPaiseAsRupees(activeRepaidPaise)} repaid
                </span>
                <span className="text-[#8C4B00] dark:text-[#D37B1C]">
                  {formatPaiseAsRupees(activeOutstandingPaise)} outstanding
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-[#131B2E] dark:text-[#DEE1F9]">
                  Repayment History
                </h3>
                <span className="text-xs text-[#757683] dark:text-[#8F909F]">
                  {detail.repayments.length}{" "}
                  {detail.repayments.length === 1 ? "payment" : "payments"}
                </span>
              </div>
              {detail.repayments.length === 0 ? (
                <p className="rounded-lg bg-[#F2F3FF] p-4 text-sm text-[#444652] dark:bg-[#161B2B] dark:text-[#C5C5D6]">
                  No repayments have been recorded for this borrowing.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg bg-[#F2F3FF] dark:bg-[#161B2B]">
                  <table className="min-w-170 w-full text-left text-xs">
                    <thead className="bg-[#E2E7FF]/70 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#757683] dark:bg-[#25293A] dark:text-[#8F909F]">
                      <tr>
                        <th className="px-3 py-2.5">Repayment Date</th>
                        <th className="px-3 py-2.5">Paid From Account</th>
                        <th className="px-3 py-2.5">Notes</th>
                        <th className="px-3 py-2.5 text-right">Amount (₹)</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C5C5D4]/40 dark:divide-[#2D3A54]">
                      {detail.repayments.map((repayment) => (
                        <tr
                          key={repayment._id}
                          className="transition-colors hover:bg-[#E2E7FF]/40 dark:hover:bg-[#25293A]/70"
                        >
                          <td className="whitespace-nowrap px-3 py-3 text-[#131B2E] dark:text-[#DEE1F9]">
                            {formattedBorrowingDate(repayment.occurredAt)}
                          </td>
                          <td className="px-3 py-3 text-[#444652] dark:text-[#C5C5D6]">
                            {accountLabel(repayment.accountId)}
                          </td>
                          <td className="max-w-48 truncate px-3 py-3 text-[#444652] dark:text-[#C5C5D6]">
                            {repayment.notes || "—"}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-[#00696B] dark:text-[#44E2CD]">
                            {formatPaiseAsRupees(repayment.amountPaise)}
                          </td>
                          <td className="px-3 py-3 text-right">
                            {activeBorrowing.accountId?.isActive &&
                            repayment.accountId?.isActive ? (
                              <div className="flex justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => openRepaymentEdit(repayment)}
                                  className="rounded px-2 py-1 text-[11px] font-medium text-[#253C95] transition-colors hover:bg-[#E2E7FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#253C95]/40 dark:text-[#B9C3FF] dark:hover:bg-[#25293A]"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRepaymentDeleting(repayment)
                                  }
                                  className="rounded px-2 py-1 text-[11px] font-medium text-[#BA1A1A] transition-colors hover:bg-[#FFDAD6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BA1A1A]/30 dark:text-[#FFB4AB] dark:hover:bg-[#93000A]/40"
                                >
                                  Delete
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-[#757683] dark:text-[#8F909F]">
                                Read only
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          <aside className="flex flex-col gap-4 lg:col-span-4">
            <section className="rounded-xl border border-[#C5C5D4]/30 bg-white p-5 shadow-sm dark:border-[#2D3A54]/50 dark:bg-[#080D1D]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#757683] dark:text-[#8F909F]">
                Liability Overview
              </p>
              <h3 className="mt-1 text-lg font-semibold text-[#131B2E] dark:text-[#DEE1F9]">
                Other Open Borrowings
              </h3>
              <p className="mt-1 text-xs text-[#757683] dark:text-[#8F909F]">
                Outstanding records on this page.
              </p>
              {otherOpenBorrowings.length === 0 ? (
                <p className="mt-4 rounded-lg bg-[#F2F3FF] p-3 text-sm text-[#444652] dark:bg-[#161B2B] dark:text-[#C5C5D6]">
                  No other outstanding borrowings on this page.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#F2F3FF] dark:divide-[#2D3A54]">
                  {otherOpenBorrowings.map((borrowing) => (
                    <button
                      type="button"
                      key={borrowing._id}
                      onClick={() => void openDetail(borrowing)}
                      className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[#FAF8FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#253C95]/40 dark:hover:bg-[#161B2B] dark:focus-visible:ring-[#B9C3FF]/50"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFDCC2] text-[10px] font-bold text-[#2E1500] dark:bg-[#FFDCC1]">
                          {borrowingInitials(borrowing.counterparty)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-[#131B2E] dark:text-[#DEE1F9]">
                            {borrowing.counterparty}
                          </span>
                          <span className="block text-[11px] text-[#757683] dark:text-[#8F909F]">
                            {borrowingStatus(borrowing)}
                          </span>
                        </span>
                      </span>
                      <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-[#8C4B00] dark:text-[#D37B1C]">
                        {formatPaiseAsRupees(borrowing.outstandingPaise)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-4 rounded-lg bg-[#F2F3FF] p-3 dark:bg-[#161B2B]">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#444652] dark:text-[#C5C5D6]">
                    Total outstanding
                  </span>
                  <span className="font-semibold tabular-nums text-[#8C4B00] dark:text-[#D37B1C]">
                    {formatPaiseAsRupees(summary.totalOutstandingPaise)}
                  </span>
                </div>
              </div>
            </section>
          </aside>
        </div>
      ) : null}

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        closeOnOutsideClick
      >
        <Formik
          enableReinitialize
          initialValues={initialBorrowingValues}
          validationSchema={borrowingSchema}
          validateOnBlur
          validateOnChange={false}
          onSubmit={async (
            values,
            { setSubmitting, setFieldError, resetForm },
          ) => {
            const amountPaise = paiseFromRupees(values.amount);
            if (amountPaise === null) {
              setFieldError("amount", "Enter a valid positive amount");
              setSubmitting(false);
              return;
            }
            try {
              const payload = {
                counterparty: values.counterparty,
                amountPaise,
                occurredAt: new Date(
                  `${values.date}T${values.time}`,
                ).toISOString(),
                accountId: values.accountId,
                notes: values.notes.trim() || undefined,
              };
              if (editing) {
                await borrowingApi.update(editing._id, payload);
                showToast({ message: "Borrowing updated", type: "success" });
              } else {
                await borrowingApi.create(payload);
                showToast({ message: "Borrowing recorded", type: "success" });
              }
              resetForm();
              setEditing(null);
              setFormOpen(false);
              await loadData();
            } catch (error) {
              showToast({
                message: getApiErrorMessage(error, "Unable to save borrowing"),
                type: "error",
              });
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting }) => (
            <Form className="flex flex-col gap-5 p-6 text-[#131B2E] dark:text-[#DEE1F9]">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#253C95] dark:text-[#B9C3FF]">
                  Liabilities &amp; Obligations
                </p>
                <h2 className="mt-1 text-xl font-semibold">
                  {editing ? "Edit Borrowing" : "Record Borrowing"}
                </h2>
                <p className="mt-1 text-sm text-[#444652] dark:text-[#C5C5D6]">
                  Enter the borrowing details and receiving account.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormikInput
                  name="counterparty"
                  label="Person / lender"
                  required
                  showLimit={100}
                  inputClassName="!h-10 !rounded-lg !border-0 !bg-[#F2F3FF] !px-3 !py-2 !text-sm !text-[#131B2E] placeholder:!text-[#757683] focus:!bg-white focus:!ring-2 focus:!ring-[#253C95]/30 dark:!bg-[#161B2B] dark:!text-[#DEE1F9] dark:placeholder:!text-[#8F909F] dark:focus:!bg-[#0E1323]"
                  labelClassName="!mb-1.5 !text-[13px] !font-medium !tracking-[0.01em] !text-[#131B2E] dark:!text-[#DEE1F9]"
                />
                <FormikInput
                  name="amount"
                  label="Amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  inputClassName="!h-10 !rounded-lg !border-0 !bg-[#F2F3FF] !px-3 !py-2 !text-sm !text-[#131B2E] placeholder:!text-[#757683] focus:!bg-white focus:!ring-2 focus:!ring-[#253C95]/30 dark:!bg-[#161B2B] dark:!text-[#DEE1F9] dark:placeholder:!text-[#8F909F] dark:focus:!bg-[#0E1323]"
                  labelClassName="!mb-1.5 !text-[13px] !font-medium !tracking-[0.01em] !text-[#131B2E] dark:!text-[#DEE1F9]"
                />
                <FormikInput
                  name="date"
                  label="Date"
                  type="date"
                  max={localDateTime().date}
                  required
                  inputClassName="!h-10 !rounded-lg !border-0 !bg-[#F2F3FF] !px-3 !py-2 !text-sm !text-[#131B2E] focus:!bg-white focus:!ring-2 focus:!ring-[#253C95]/30 dark:!bg-[#161B2B] dark:!text-[#DEE1F9] dark:focus:!bg-[#0E1323]"
                  labelClassName="!mb-1.5 !text-[13px] !font-medium !tracking-[0.01em] !text-[#131B2E] dark:!text-[#DEE1F9]"
                />
                <FormikInput
                  name="time"
                  label="Time"
                  type="time"
                  required
                  inputClassName="!h-10 !rounded-lg !border-0 !bg-[#F2F3FF] !px-3 !py-2 !text-sm !text-[#131B2E] focus:!bg-white focus:!ring-2 focus:!ring-[#253C95]/30 dark:!bg-[#161B2B] dark:!text-[#DEE1F9] dark:focus:!bg-[#0E1323]"
                  labelClassName="!mb-1.5 !text-[13px] !font-medium !tracking-[0.01em] !text-[#131B2E] dark:!text-[#DEE1F9]"
                />
                <div className="sm:col-span-2">
                  <FormikTextarea
                    name="notes"
                    label="Notes"
                    showLimit={500}
                    inputClassName="!rounded-lg !border-0 !bg-[#F2F3FF] !px-3 !py-2 !text-sm !text-[#131B2E] placeholder:!text-[#757683] focus:!bg-white focus:!ring-2 focus:!ring-[#253C95]/30 dark:!bg-[#161B2B] dark:!text-[#DEE1F9] dark:placeholder:!text-[#8F909F] dark:focus:!bg-[#0E1323]"
                    labelClassName="!mb-1.5 !text-[13px] !font-medium !tracking-[0.01em] !text-[#131B2E] dark:!text-[#DEE1F9]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <FormikSelect
                    name="accountId"
                    label="Receiving Account"
                    asterisk
                    options={accountOptions}
                    triggerClassName="!h-10 !rounded-lg !border-0 !bg-[#F2F3FF] !px-3 !text-sm !text-[#131B2E] focus:!ring-2 focus:!ring-[#253C95]/30 dark:!bg-[#161B2B] dark:!text-[#DEE1F9]"
                    labelClassName="!mb-1.5 !text-[13px] !font-medium !tracking-[0.01em] !text-[#131B2E] dark:!text-[#DEE1F9]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 border-t border-[#C5C5D4]/40 pt-4 dark:border-[#2D3A54]">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={isSubmitting}>
                  {editing ? "Save changes" : "Add Borrowing"}
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </Modal>

      <RepaymentModal
        open={repaymentOpen}
        borrowing={selected}
        repayment={repaymentEditing}
        accounts={accounts}
        onClose={() => {
          setRepaymentOpen(false);
          setRepaymentEditing(null);
        }}
        onSaved={async () => {
          await loadData();
          if (selected) {
            const response = await borrowingApi.detail(selected._id);
            setDetail(response.data);
          }
        }}
      />

      <ConfirmationDialog
        open={Boolean(deleting)}
        title="Delete Borrowing"
        description="Delete this borrowing permanently?"
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
      <ConfirmationDialog
        open={Boolean(repaymentDeleting)}
        title="Delete Repayment"
        description="Delete this repayment permanently?"
        confirmLabel="Delete"
        onConfirm={handleRepaymentDelete}
        onCancel={() => setRepaymentDeleting(null)}
      />
    </div>
  );
};

const BorrowingStatusBadge = ({ borrowing }: { borrowing: any }) => {
  const status = borrowingStatus(borrowing);
  const styleByStatus = {
    Outstanding:
      "!border-0 !bg-[#FFDCC2] !text-[#8C4B00] dark:!bg-[#FFDCC1] dark:!text-[#D37B1C] [&>span]:!bg-[#8C4B00] dark:[&>span]:!bg-[#D37B1C]",
    "Partially Repaid":
      "!border-0 !bg-[#DDE1FF] !text-[#253C95] dark:!bg-[#DEE1FF] dark:!text-[#001258] [&>span]:!bg-[#253C95] dark:[&>span]:!bg-[#001258]",
    "Fully Repaid":
      "!border-0 !bg-[#96EEF0] !text-[#006E70] dark:!bg-[#03C6B2] dark:!text-[#004D44] [&>span]:!bg-[#006E70] dark:[&>span]:!bg-[#004D44]",
  };

  return (
    <Badge color="neutral" size="sm" withDot className={styleByStatus[status]}>
      {status}
    </Badge>
  );
};

const DetailMetric = ({
  label,
  value,
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  tone?: "default" | "secondary" | "tertiary";
}) => (
  <div className="flex min-w-0 flex-col">
    <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#757683] dark:text-[#8F909F]">
      {label}
    </span>
    <span
      className={`mt-1 flex min-w-0 items-center gap-1 text-sm font-semibold tabular-nums ${
        tone === "secondary"
          ? "text-[#00696B] dark:text-[#44E2CD]"
          : tone === "tertiary"
            ? "text-[#8C4B00] dark:text-[#D37B1C]"
            : "text-[#131B2E] dark:text-[#DEE1F9]"
      }`}
    >
      {icon}
      <span className="truncate">{value}</span>
    </span>
  </div>
);

const SummaryCard = ({
  label,
  value,
  icon,
  tone,
  note,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone: "primary" | "secondary" | "tertiary" | "neutral";
  note: string;
}) => {
  const tones = {
    primary: {
      label: "text-[#757683] dark:text-[#8F909F]",
      icon: "bg-[#E2E7FF] text-[#253C95] dark:bg-[#25293A] dark:text-[#B9C3FF]",
      accent: "bg-[#3F55AE] dark:bg-[#7088FE]",
    },
    secondary: {
      label: "text-[#00696B] dark:text-[#44E2CD]",
      icon: "bg-[#96EEF0] text-[#006E70] dark:bg-[#03C6B2] dark:text-[#004D44]",
      accent: "bg-[#00696B] dark:bg-[#44E2CD]",
    },
    tertiary: {
      label: "text-[#6A3700] dark:text-[#FFB779]",
      icon: "bg-[#FFDCC2] text-[#8C4B00] dark:bg-[#FFDCC1] dark:text-[#D37B1C]",
      accent: "bg-[#8C4B00] dark:bg-[#D37B1C]",
    },
    neutral: {
      label: "text-[#757683] dark:text-[#8F909F]",
      icon: "bg-[#E2E7FF] text-[#444652] dark:bg-[#25293A] dark:text-[#C5C5D6]",
      accent: "bg-[#96EEF0] dark:bg-[#62FAE3]",
    },
  };
  const style = tones[tone];
  const formattedAmount = /^(.*)(\.\d{2})$/.exec(value);

  return (
    <div className="relative flex min-h-36 flex-col justify-between overflow-hidden rounded-xl border border-[#C5C5D4]/20 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-[#2D3A54]/40 dark:bg-[#080D1D]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${style.label}`}
          >
            {label}
          </p>
          <p className="mt-1 truncate text-3xl font-semibold tracking-tight text-[#131B2E] dark:text-[#DEE1F9] sm:text-4xl">
            {formattedAmount ? (
              <>
                {formattedAmount[1]}
                <span className="text-sm font-medium text-[#757683] tracking-wider dark:text-[#8F909F]">
                  {formattedAmount[2]}
                </span>
              </>
            ) : (
              value
            )}
          </p>
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${style.icon}`}
        >
          {icon}
        </span>
      </div>
      <p className="mt-4 text-xs text-[#444652] dark:text-[#C5C5D6]">{note}</p>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-[#E2E7FF] dark:bg-[#25293A]">
        <div className={`h-full w-full ${style.accent}`} />
      </div>
    </div>
  );
};

const RepaymentModal = ({
  open,
  borrowing,
  repayment,
  accounts,
  onClose,
  onSaved,
}: RepaymentModalProps) => {
  if (!borrowing) return null;
  const dateTime = localDateTime(repayment?.occurredAt);
  const outstandingPaise =
    (borrowing.outstandingPaise || 0) + (repayment?.amountPaise || 0);
  const schema = Yup.object({
    amount: Yup.string()
      .required("Amount is required")
      .test("money", "Enter a valid positive amount", (value) => {
        const paise = paiseFromRupees(value || "");
        return paise !== null && paise >= 1 && paise <= outstandingPaise;
      }),
    date: Yup.string()
      .required("Date is required")
      .test(
        "not-future",
        "Date cannot be in the future",
        (value) =>
          !value || isValidNotFutureCalendarDate(value, localDateTime().date),
      ),
    time: Yup.string()
      .required("Time is required")
      .test(
        "not-future",
        "Date and time cannot be in the future",
        function (value) {
          return (
            !this.parent.date ||
            !value ||
            new Date(`${this.parent.date}T${value}`).getTime() <= Date.now()
          );
        },
      )
      .test(
        "after-borrowing",
        "Repayment cannot be before the borrowing date",
        function (value) {
          if (!this.parent.date || !value) return true;
          return (
            new Date(`${this.parent.date}T${value}`).getTime() >=
            new Date(borrowing.occurredAt).getTime()
          );
        },
      ),
    accountId: Yup.string().required("Paying account is required"),
    notes: Yup.string().max(500, "Notes must be 500 characters or fewer"),
  });

  return (
    <Modal isOpen={open} onClose={onClose} closeOnOutsideClick>
      <Formik
        enableReinitialize
        initialValues={{
          amount: repayment ? (repayment.amountPaise / 100).toFixed(2) : "",
          date: dateTime.date,
          time: dateTime.time,
          accountId:
            typeof repayment?.accountId === "string"
              ? repayment.accountId
              : repayment?.accountId?._id || "",
          notes: repayment?.notes || "",
        }}
        validationSchema={schema}
        validateOnBlur
        validateOnChange={false}
        onSubmit={async (
          values,
          { setSubmitting, setFieldError, resetForm },
        ) => {
          const amountPaise = paiseFromRupees(values.amount);
          if (amountPaise === null) {
            setFieldError("amount", "Enter a valid positive amount");
            setSubmitting(false);
            return;
          }
          try {
            const payload = {
              borrowingId: borrowing._id,
              amountPaise,
              occurredAt: new Date(
                `${values.date}T${values.time}`,
              ).toISOString(),
              accountId: values.accountId,
              notes: values.notes.trim() || undefined,
            };
            if (repayment) {
              await borrowingApi.repaymentUpdate(repayment._id, payload);
            } else {
              await borrowingApi.repaymentCreate(payload);
            }
            showToast({
              message: repayment ? "Repayment updated" : "Repayment recorded",
              type: "success",
            });
            resetForm();
            onClose();
            await onSaved();
          } catch (error) {
            showToast({
              message: getApiErrorMessage(error, "Unable to record repayment"),
              type: "error",
            });
          } finally {
            setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting }) => (
          <Form className="p-6">
            <h2 className="mb-5 text-lg font-bold">
              {repayment ? "Edit Repayment" : "Add Repayment"}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormikInput
                name="amount"
                label="Amount"
                type="number"
                min="0.01"
                step="0.01"
                required
              />
              <FormikSelect
                name="accountId"
                label="Paying Account"
                asterisk
                options={accounts.map((account) => ({
                  value: account._id,
                  label: accountLabel(account),
                }))}
              />
              <FormikInput
                name="date"
                label="Date"
                type="date"
                max={localDateTime().date}
                required
              />
              <FormikInput name="time" label="Time" type="time" required />
              <div className="sm:col-span-2">
                <FormikTextarea name="notes" label="Notes" showLimit={500} />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" loading={isSubmitting}>
                {repayment ? "Save changes" : "Add Repayment"}
              </Button>
            </div>
          </Form>
        )}
      </Formik>
    </Modal>
  );
};

export default Borrowings;
