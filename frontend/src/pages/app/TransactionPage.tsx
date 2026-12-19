import { useEffect, useMemo, useState } from "react";
import { Formik, Form, useFormikContext } from "formik";
import * as Yup from "yup";
import { showToast } from "../../components/toaster/Toaster";
import Button from "../../components/ui/button/Button";
import { Modal } from "../../components/ui/modal";
import ConfirmationDialog from "../../components/common/ConfirmationDialog";
import FormikInput from "../../components/form/formik/FormikInput";
import FormikSelect from "../../components/form/formik/FormikSelect";
import FormikTextarea from "../../components/form/formik/FormikTextarea";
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
import { listPaymentMethods } from "../../api/paymentMethods";
import {
  expenseApi,
  incomeApi,
  type TransactionRecord,
} from "../../api/transactions";
import { formatPaiseAsRupees, paiseFromRupees } from "../../utils/money";
import type { Account, PaymentMethod } from "../../types/account";

import { Edit, Eye, Trash2, Plus } from "lucide-react";
import PageMeta from "../../components/common/PageMeta";
import { getApiErrorMessage } from "../../utils/apiError";

interface Props {
  kind: "income" | "expense";
}

interface FormValues {
  amount: string;
  date: string;
  time: string;
  category: string;
  accountId: string;
  paymentMethodId: string;
  counterparty: string;
}

const incomeCategories = ["Salary", "Business", "Interest", "Gift", "Other"];
const expenseCategories = [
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

const EMPTY_META: DataTableMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

const localCalendarDate = (value = new Date()) => {
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};

const isFutureLocalDateTime = (date: string, time: string) =>
  new Date(`${date}T${time}`).getTime() > Date.now();

const toLocalDateTime = (value?: string) => {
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

const occurredAtFromForm = (date: string, time: string) => {
  const localDateTime = new Date(`${date}T${time}`);
  const offsetMinutes = -localDateTime.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(offsetMinutes);
  const pad = (value: number) => String(value).padStart(2, "0");
  const offset =
    `${sign}${pad(Math.floor(absoluteOffset / 60))}:` +
    pad(absoluteOffset % 60);
  return `${date}T${time}:00${offset}`;
};

const accountLabel = (account: TransactionRecord["accountId"]) =>
  account.type === "bank"
    ? `${account.bankName || "Bank"} •••• ${account.accountLast4 || "----"}`
    : account.name || "Account";

export default function TransactionPage({ kind }: Props) {
  const api = kind === "income" ? incomeApi : expenseApi;
  const title = kind === "income" ? "Income" : "Expenses";
  const categories = kind === "income" ? incomeCategories : expenseCategories;
  const table = useServerDataTable({
    initialLimit: 10,
    initialSortBy: "occurredAt",
    initialSortOrder: "DESC",
  });
  const rowMenu = useTableRowActionsMenu();

  const [records, setRecords] = useState<TransactionRecord[]>([]);
  const [meta, setMeta] = useState<DataTableMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionRecord | null>(null);
  const [deleting, setDeleting] = useState<TransactionRecord | null>(null);
  const [details, setDetails] = useState<TransactionRecord | null>(null);

  const loadTable = async (isCancelled?: () => boolean) => {
    try {
      setLoading(true);
      const params = table.toApiParams();
      const response = await api.list(params);
      if (isCancelled?.()) return;
      setRecords(response.data.items);
      setMeta(
        response.data.meta || {
          page: table.query.page,
          limit: table.query.limit,
          total: response.data.items.length,
          totalPages: 1,
        },
      );
    } catch (error) {
      if (isCancelled?.()) return;
      showToast({
        message:
          getApiErrorMessage(error, `Unable to load ${kind} records`),
        type: "error",
      });
      setRecords([]);
      setMeta(EMPTY_META);
    } finally {
      if (!isCancelled?.()) setLoading(false);
    }
  };

  const loadOptions = async () => {
    try {
      const [accountResponse, methodResponse] = await Promise.all([
        listAccounts(),
        listPaymentMethods(),
      ]);
      setAccounts(accountResponse.data.items);
      setMethods(methodResponse.data.items);
    } catch (error) {
      showToast({
        message:
          getApiErrorMessage(
            error,
            "Unable to load account and payment method options",
          ),
        type: "error",
      });
    }
  };

  useEffect(() => {
    let cancelled = false;
    void loadOptions();
    void loadTable(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [kind, table.fetchKey]);

  const initialValues = useMemo(() => {
    if (!editing) {
      const now = toLocalDateTime();
      return {
        amount: "",
        date: now.date,
        time: now.time,
        category: "",
        accountId: "",
        paymentMethodId: "",
        counterparty: "",
      };
    }
    const dateTime = toLocalDateTime(editing.occurredAt);
    return {
      amount: ((editing.amountPaise || 0) / 100).toFixed(2),
      date: dateTime.date,
      time: dateTime.time,
      category: editing.category,
      accountId: editing.accountId._id,
      paymentMethodId: editing.paymentMethodId._id,
      counterparty: editing.counterparty || "",
    };
  }, [editing]);

  const validationSchema = Yup.object({
    amount: Yup.string()
      .required("Amount is required")
      .test("positive-money", "Enter a valid positive amount", (value) => {
        const paise = paiseFromRupees(value || "");
        return paise !== null && paise >= 1;
      }),
    date: Yup.string()
      .required("Date is required")
      .test(
        "transaction-not-future",
        "Transaction date and time cannot be in the future",
        (value) => !value || value <= localCalendarDate(),
      ),
    time: Yup.string()
      .required("Time is required")
      .test(
        "transaction-not-future-time",
        "Transaction date and time cannot be in the future",
        function (value) {
          const date = this.parent.date;
          return (
            kind === "income" ||
            !date ||
            !value ||
            !isFutureLocalDateTime(date, value)
          );
        },
      ),
    category: Yup.string()
      .oneOf(categories, `Select a valid ${kind} category`)
      .required("Category is required"),
    accountId: Yup.string().required("Account is required"),
    paymentMethodId: Yup.string().required("Payment method is required"),
    counterparty: Yup.string()
      .optional()
      .max(100, "Description must be 100 characters or fewer"),
  });

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (record: TransactionRecord) => {
    setEditing(record);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(deleting._id);
      showToast({ message: `${title} deleted`, type: "success" });
      setDeleting(null);
      await loadTable();
    } catch (error) {
      showToast({
        message:
          getApiErrorMessage(error, `Unable to delete ${kind.toLowerCase()}`),
        type: "error",
      });
    }
  };

  const handleDetails = async (record: TransactionRecord) => {
    try {
      const response = await api.get(record._id);
      setDetails(response.data.transaction);
    } catch (error) {
      showToast({
        message:
          getApiErrorMessage(
            error,
            `Unable to load ${kind.toLowerCase()} details`,
          ),
        type: "error",
      });
    }
  };

  const columns: DataTableColumn<TransactionRecord>[] = [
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
      id: "counterparty",
      header: "Description",
      cell: (record) => record.counterparty || "—",
    },
    {
      id: "category",
      header: "Category",
      sortable: true,
      cell: (record) => record.category,
    },
    {
      id: "accountId",
      header: "Account",
      cell: (record) => accountLabel(record.accountId),
    },
    {
      id: "paymentMethodId",
      header: "Payment Method",
      cell: (record) => record.paymentMethodId.label,
    },
    {
      id: "amountPaise",
      header: "Amount",
      sortable: true,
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
          actions={[
            {
              id: "details",
              label: "View details",
              icon: <Eye />,
              onClick: () => void handleDetails(record),
            },
            {
              id: "edit",
              label: "Edit",
              icon: <Edit />,
              onClick: () => openEdit(record),
            },
            {
              id: "delete",
              label: "Delete",
              icon: <Trash2 />,
              onClick: () => setDeleting(record),
              tone: "danger",
            },
          ]}
          menu={rowMenu}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-(--color-text-primary) tracking-tight">
            {title}
          </h1>
          <p className="mt-1 text-sm text-(--color-text-secondary)">
            Record and manage {kind} transactions.
          </p>
        </div>
        <Button
          type="button"
          startIcon={<Plus className="h-4 w-4" />}
          onClick={openCreate}
        >
          Add {kind === "income" ? "Income" : "Expense"}
        </Button>
      </div>

      <DataTable
        columns={columns}
        rows={records}
        rowKey={(record) => record._id}
        loading={loading}
        meta={meta}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder={`Search ${kind} records...`}
        sortBy={table.query.sortBy}
        sortOrder={table.query.sortOrder}
        onSort={table.toggleSort}
        onPageChange={table.setPage}
        onLimitChange={table.setLimit}
        emptyTitle={`No ${kind} records found`}
        emptyDescription={`Add your first ${kind} record to get started.`}
        emptyActionLabel={`Add ${kind === "income" ? "Income" : "Expense"}`}
        onEmptyAction={openCreate}
      />

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        closeOnOutsideClick
        closeOnEscape
      >
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={validationSchema}
          validateOnBlur
          validateOnChange={false}
          onSubmit={async (values, { setSubmitting, resetForm }) => {
            const amountPaise = paiseFromRupees(values.amount);
            if (amountPaise === null) {
              setSubmitting(false);
              return;
            }
            try {
              const input = {
                amountPaise,
                occurredAt: occurredAtFromForm(values.date, values.time),
                accountId: values.accountId,
                paymentMethodId: values.paymentMethodId,
                category: values.category,
                counterparty: values.counterparty.trim() || undefined,
              };
              if (editing) {
                await api.update(editing._id, input);
                showToast({ message: `${title} updated`, type: "success" });
              } else {
                await api.create(input);
                showToast({ message: `${title} recorded`, type: "success" });
              }
              resetForm();
              setEditing(null);
              setFormOpen(false);
              await loadTable();
            } catch (error) {
              showToast({
                message:
                  getApiErrorMessage(
                    error,
                    `Unable to save ${kind.toLowerCase()}`,
                  ),
                type: "error",
              });
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, setFieldValue }) => (
            <Form className="p-6">
              <h2 className="mb-5 text-lg font-bold">
                {editing ? `Edit ${kind}` : `Add ${kind}`}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormikInput
                  name="amount"
                  label="Amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  required
                />
                <FormikSelect
                  name="category"
                  label="Category"
                  asterisk
                  options={categories.map((category) => ({
                    value: category,
                    label: category,
                  }))}
                />
                <FormikInput
                  name="date"
                  label="Date"
                  type="date"
                  max={localCalendarDate()}
                  required
                />
                <FormikInput name="time" label="Time" type="time" required />
                <FormikSelect
                  name="accountId"
                  label="Account"
                  asterisk
                  options={accounts
                    .filter((account) => account.isActive)
                    .map((account) => ({
                      value: account._id,
                      label:
                        account.type === "bank"
                          ? `${account.bankName || "Bank"} •••• ${account.accountLast4 || "----"}`
                          : account.name || "Account",
                    }))}
                />
                <TransactionMethodSelect
                  methods={methods}
                  kind={kind}
                  setFieldValue={setFieldValue}
                />
                <div className="sm:col-span-2">
                  <FormikTextarea
                    name="counterparty"
                    label={
                      kind === "income"
                        ? "Description / source"
                        : "Description / payee"
                    }
                    showLimit={100}
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={isSubmitting}>
                  {editing ? "Save changes" : `Add ${kind}`}
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleting)}
        title={`Delete ${kind}`}
        description={`Delete this ${kind} record permanently?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />

      <Modal
        isOpen={Boolean(details)}
        onClose={() => setDetails(null)}
        closeOnOutsideClick
        closeOnEscape
      >
        {details && (
          <div className="space-y-4 p-6">
            <h2 className="text-lg font-bold">
              {kind === "income" ? "Income details" : "Expense details"}
            </h2>
            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-[var(--color-text-secondary)]">
                  Amount
                </dt>
                <dd className="font-semibold">
                  {formatPaiseAsRupees(details.amountPaise)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--color-text-secondary)]">
                  Date and time
                </dt>
                <dd>{new Date(details.occurredAt).toLocaleString("en-IN")}</dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--color-text-secondary)]">
                  Category
                </dt>
                <dd>{details.category}</dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--color-text-secondary)]">
                  Account
                </dt>
                <dd>{accountLabel(details.accountId)}</dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--color-text-secondary)]">
                  Payment method
                </dt>
                <dd>{details.paymentMethodId.label}</dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--color-text-secondary)]">
                  Description / source
                </dt>
                <dd>{details.counterparty || "—"}</dd>
              </div>
            </dl>
            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDetails(null)}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const TransactionMethodSelect = ({
  methods,
  kind,
  setFieldValue,
}: {
  methods: PaymentMethod[];
  kind: "income" | "expense";
  setFieldValue: (field: string, value: unknown) => void;
}) => {
  const { values } = useFormikContext<{
    accountId: string;
    paymentMethodId: string;
  }>();
  const options = useMemo(() => {
    return methods
      .filter((method) => {
        if (method.accountId !== values.accountId) return false;
        if (!method.isActive) return false;
        if (kind === "income") {
          return (
            method.type === "cash" ||
            method.type === "upi" ||
            method.type === "debit_card" ||
            method.type === "bank_transfer"
          );
        }
        return true;
      })
      .map((method) => ({
        value: method._id,
        label:
          method.type === "credit_card"
            ? `${method.label} (Credit Card)`
            : method.label,
      }));
  }, [methods, values.accountId, kind]);

  useEffect(() => {
    if (
      values.paymentMethodId &&
      !options.some((option) => option.value === values.paymentMethodId)
    ) {
      setFieldValue("paymentMethodId", "");
    }
  }, [options, values.paymentMethodId, setFieldValue]);

  return (
    <FormikSelect
      name="paymentMethodId"
      label="Payment Method"
      asterisk
      options={options}
    />
  );
};
