import { useEffect, useMemo, useState } from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import { Edit, Plus, Trash2 } from "lucide-react";
import Button from "../../components/ui/button/Button";
import { Modal } from "../../components/ui/modal";
import ConfirmationDialog from "../../components/common/ConfirmationDialog";
import FormikInput from "../../components/form/formik/FormikInput";
import FormikSelect from "../../components/form/formik/FormikSelect";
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
import { showToast } from "../../components/toaster/Toaster";
import { listAccounts } from "../../api/accounts";
import { listPaymentMethods } from "../../api/paymentMethods";
import { cardPaymentApi, type CardPaymentRecord } from "../../api/cardPayments";
import type { Account, PaymentMethod } from "../../types/account";
import { getApiErrorMessage } from "../../utils/apiError";
import { formatPaiseAsRupees, paiseFromRupees } from "../../utils/money";

interface FormValues {
  amount: string;
  date: string;
  time: string;
  accountId: string;
  creditCardId: string;
}

const EMPTY_META: DataTableMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

const toLocalDateTime = (value?: string) => {
  const date = value ? new Date(value) : new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return {
    date: local.toISOString().slice(0, 10),
    time: local.toISOString().slice(11, 16),
  };
};

const accountLabel = (account: CardPaymentRecord["accountId"]) =>
  account.type === "bank"
    ? `${account.bankName || "Bank"} •••• ${account.accountLast4 || "----"}`
    : account.name || "Account";

export default function CardPayments() {
  const table = useServerDataTable({
    initialLimit: 10,
    initialSortBy: "occurredAt",
    initialSortOrder: "DESC",
  });
  const rowMenu = useTableRowActionsMenu();
  const [records, setRecords] = useState<CardPaymentRecord[]>([]);
  const [meta, setMeta] = useState<DataTableMeta>(EMPTY_META);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CardPaymentRecord | null>(null);
  const [deleting, setDeleting] = useState<CardPaymentRecord | null>(null);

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
          getApiErrorMessage(error, "Unable to load account and card options"),
        type: "error",
      });
    }
  };

  const loadPayments = async (isCancelled?: () => boolean) => {
    try {
      setLoading(true);
      const response = await cardPaymentApi.list(table.toApiParams());
      if (isCancelled?.()) return;
      setRecords(response.data.items);
      setMeta(response.data.meta);
    } catch (error) {
      if (isCancelled?.()) return;
      showToast({
        message:
          getApiErrorMessage(error, "Unable to load card payments"),
        type: "error",
      });
      setRecords([]);
      setMeta(EMPTY_META);
    } finally {
      if (!isCancelled?.()) setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    void loadOptions();
    void loadPayments(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [table.fetchKey]);

  const initialValues = useMemo<FormValues>(() => {
    if (!editing) {
      const now = toLocalDateTime();
      return {
        amount: "",
        date: now.date,
        time: now.time,
        accountId: "",
        creditCardId: "",
      };
    }
    const dateTime = toLocalDateTime(editing.occurredAt);
    return {
      amount: (editing.amountPaise / 100).toFixed(2),
      date: dateTime.date,
      time: dateTime.time,
      accountId: editing.accountId._id,
      creditCardId: editing.creditCardId._id,
    };
  }, [editing]);

  const activeAccounts = accounts.filter((account) => account.isActive);
  const activeCards = methods.filter(
    (method) =>
      method.type === "credit_card" &&
      method.isActive &&
      (method.outstandingDuePaise || 0) > 0 &&
      activeAccounts.some((account) => account._id === method.accountId),
  );
  const validationSchema = Yup.object({
    amount: Yup.string()
      .required("Amount is required")
      .test("positive-money", "Enter a valid positive amount", (value) => {
        const paise = paiseFromRupees(value || "");
        return paise !== null && paise >= 1;
      }),
    date: Yup.string().required("Date is required"),
    time: Yup.string().required("Time is required"),
    accountId: Yup.string().required("Paying account is required"),
    creditCardId: Yup.string().required("Credit card is required"),
  });

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await cardPaymentApi.delete(deleting._id);
      showToast({ message: "Card payment deleted", type: "success" });
      setDeleting(null);
      await loadPayments();
    } catch (error) {
      showToast({
        message:
          getApiErrorMessage(error, "Unable to delete card payment"),
        type: "error",
      });
    }
  };

  const columns: DataTableColumn<CardPaymentRecord>[] = [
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
      id: "creditCardId",
      header: "Credit Card",
      cell: (record) =>
        `${record.creditCardId.label || "Credit Card"} •••• ${record.creditCardId.last4 || "----"}`,
    },
    {
      id: "accountId",
      header: "Paying Account",
      cell: (record) => accountLabel(record.accountId),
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
      cell: (record) => {
        const canManage =
          record.accountId.isActive &&
          record.creditCardId.isActive &&
          record.creditCardId.accountId.isActive;
        return (
          <TableRowActions
            rowId={record._id}
            actions={[
              {
                id: "edit",
                label: "Edit",
                icon: <Edit />,
                onClick: () => {
                  setEditing(record);
                  setFormOpen(true);
                },
                disabled: !canManage,
              },
              {
                id: "delete",
                label: "Delete",
                icon: <Trash2 />,
                onClick: () => setDeleting(record),
                tone: "danger",
                disabled: !canManage,
              },
            ]}
            menu={rowMenu}
          />
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)] sm:text-3xl">
            Credit Card Payments
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Settle card dues from one of your active accounts.
          </p>
        </div>
        <Button
          type="button"
          startIcon={<Plus className="h-4 w-4" />}
          onClick={openCreate}
          disabled={activeCards.length === 0 || activeAccounts.length === 0}
        >
          Record Payment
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
        searchPlaceholder="Search card payments..."
        sortBy={table.query.sortBy}
        sortOrder={table.query.sortOrder}
        onSort={table.toggleSort}
        onPageChange={table.setPage}
        onLimitChange={table.setLimit}
        emptyTitle="No card payments found"
        emptyDescription="Card bill payments reduce the selected card due and paying account balance."
        emptyActionLabel={
          activeCards.length > 0 && activeAccounts.length > 0
            ? "Record Payment"
            : undefined
        }
        onEmptyAction={
          activeCards.length > 0 && activeAccounts.length > 0
            ? openCreate
            : undefined
        }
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
                occurredAt: new Date(
                  `${values.date}T${values.time}`,
                ).toISOString(),
                accountId: values.accountId,
                creditCardId: values.creditCardId,
              };
              if (editing) {
                await cardPaymentApi.update(editing._id, input);
                showToast({ message: "Card payment updated", type: "success" });
              } else {
                await cardPaymentApi.create(input);
                showToast({
                  message: "Card payment recorded",
                  type: "success",
                });
              }
              resetForm();
              setEditing(null);
              setFormOpen(false);
              await loadPayments();
              await loadOptions();
            } catch (error) {
              showToast({
                message:
                  getApiErrorMessage(error, "Unable to save card payment"),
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
                {editing ? "Edit Card Payment" : "Record Card Payment"}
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
                  name="creditCardId"
                  label="Credit Card"
                  asterisk
                  options={methods
                    .filter(
                      (method) =>
                        method.type === "credit_card" &&
                        method.isActive &&
                        ((method.outstandingDuePaise || 0) > 0 ||
                          method._id === editing?.creditCardId._id) &&
                        activeAccounts.some(
                          (account) => account._id === method.accountId,
                        ),
                    )
                    .map((method) => ({
                      value: method._id,
                      label: `${method.label || "Credit Card"} •••• ${method.last4 || "----"} — ${formatPaiseAsRupees(method.outstandingDuePaise)}`,
                    }))}
                />
                <FormikSelect
                  name="accountId"
                  label="Paying Account"
                  asterisk
                  options={activeAccounts.map((account) => ({
                    value: account._id,
                    label: accountLabel(account),
                  }))}
                />
                <FormikInput name="date" label="Date" type="date" required />
                <FormikInput name="time" label="Time" type="time" required />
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
                  {editing ? "Save changes" : "Record payment"}
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleting)}
        title="Delete card payment"
        description="Delete this card payment? The paying account balance and card due will be recalculated."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
