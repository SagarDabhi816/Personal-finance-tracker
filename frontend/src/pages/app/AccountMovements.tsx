import { useEffect, useMemo, useState } from "react";
import { Formik, Form, useFormikContext } from "formik";
import * as Yup from "yup";
import { ArrowLeftRight, Edit, Plus, Trash2 } from "lucide-react";
import Button from "../../components/ui/button/Button";
import { Modal } from "../../components/ui/modal";
import ConfirmationDialog from "../../components/common/ConfirmationDialog";
import FormikInput from "../../components/form/formik/FormikInput";
import FormikSelect from "../../components/form/formik/FormikSelect";
import FormikTextarea from "../../components/form/formik/FormikTextarea";
import { showToast } from "../../components/toaster/Toaster";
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
import {
  depositApi,
  transferApi,
  type MovementInput,
  type MovementRecord,
} from "../../api/transactions";
import type { Account } from "../../types/account";
import { getApiErrorMessage } from "../../utils/apiError";
import { formatPaiseAsRupees, paiseFromRupees } from "../../utils/money";

type MovementKind = "transfer" | "deposit";

interface Props {
  kind: MovementKind;
}

interface FormValues {
  amount: string;
  date: string;
  time: string;
  accountId: string;
  toAccountId: string;
  fromAccountId: string;
  depositSource: "" | "friend" | "cash_deposit" | "unknown";
  notes: string;
}

const EMPTY_META: DataTableMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

const pad = (value: number) => String(value).padStart(2, "0");

const toLocalDateTime = (value?: string) => {
  const date = value ? new Date(value) : new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return {
    date: local.toISOString().slice(0, 10),
    time: local.toISOString().slice(11, 16),
  };
};

const fromLocalDateTime = (date: string, time: string) => {
  const local = new Date(`${date}T${time}`);
  const offsetMinutes = -local.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(offsetMinutes);
  const offset =
    `${sign}${pad(Math.floor(absoluteOffset / 60))}:` +
    pad(absoluteOffset % 60);
  return `${date}T${time}:00${offset}`;
};

const accountLabel = (account?: MovementRecord["accountId"]) => {
  if (!account) return "—";
  return account.type === "bank"
    ? `${account.bankName || "Bank"} •••• ${account.accountLast4 || "----"}`
    : account.name || "Account";
};

const getApi = (kind: MovementKind) =>
  kind === "transfer" ? transferApi : depositApi;

const AccountMovements = ({ kind }: Props) => {
  const isTransfer = kind === "transfer";
  const api = getApi(kind);
  const title = isTransfer ? "Transfers" : "Deposits";
  const table = useServerDataTable({
    initialLimit: 10,
    initialSortBy: "occurredAt",
    initialSortOrder: "DESC",
  });
  const rowMenu = useTableRowActionsMenu();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [records, setRecords] = useState<MovementRecord[]>([]);
  const [meta, setMeta] = useState<DataTableMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MovementRecord | null>(null);
  const [deleting, setDeleting] = useState<MovementRecord | null>(null);

  const load = async (isCancelled?: () => boolean) => {
    try {
      setLoading(true);
      const [accountResponse, movementResponse] = await Promise.all([
        listAccounts(),
        api.list(table.toApiParams()),
      ]);
      if (isCancelled?.()) return;
      setAccounts(accountResponse.data.items);
      setRecords(movementResponse.data.items);
      setMeta(movementResponse.data.meta || EMPTY_META);
    } catch (error) {
      if (isCancelled?.()) return;
      showToast({
        message: getApiErrorMessage(
          error,
          `Unable to load ${title.toLowerCase()}`,
        ),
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
    void load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [table.fetchKey, kind]);

  const initialValues = useMemo<FormValues>(() => {
    const dateTime = toLocalDateTime(editing?.occurredAt);
    return {
      amount: editing ? (editing.amountPaise / 100).toFixed(2) : "",
      date: dateTime.date,
      time: dateTime.time,
      accountId: editing?.accountId._id || "",
      toAccountId: editing?.toAccountId?._id || "",
      fromAccountId: editing?.fromAccountId?._id || "",
      depositSource: editing?.depositSource || "",
      notes: editing?.notes || "",
    };
  }, [editing]);

  const validationSchema = Yup.object({
    amount: Yup.string()
      .required("Amount is required")
      .test("positive-money", "Enter a valid positive amount", (value) => {
        const paise = paiseFromRupees(value || "");
        return paise !== null && paise >= 1;
      }),
    date: Yup.string().required("Date is required"),
    time: Yup.string().required("Time is required"),
    accountId: Yup.string().required(
      isTransfer ? "Source account is required" : "Target account is required",
    ),
    toAccountId: isTransfer
      ? Yup.string()
          .required("Destination account is required")
          .test(
            "different-accounts",
            "Source and destination accounts must differ",
            function (value) {
              return !value || value !== this.parent.accountId;
            },
          )
      : Yup.string().optional(),
    fromAccountId: !isTransfer
      ? Yup.string().when("depositSource", {
          is: "cash_deposit",
          then: (schema) => schema.required("Cash account is required"),
          otherwise: (schema) => schema.optional(),
        })
      : Yup.string().optional(),
    depositSource: isTransfer
      ? Yup.string().optional()
      : Yup.string()
          .oneOf(
            ["friend", "cash_deposit", "unknown"],
            "Select a deposit source",
          )
          .required("Deposit source is required"),
    notes: Yup.string().max(500, "Notes must be 500 characters or fewer"),
  });

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (record: MovementRecord) => {
    setEditing(record);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(deleting._id);
      showToast({ message: `${title.slice(0, -1)} deleted`, type: "success" });
      setDeleting(null);
      await load();
    } catch (error) {
      showToast({
        message: getApiErrorMessage(
          error,
          `Unable to delete ${title.toLowerCase().slice(0, -1)}`,
        ),
        type: "error",
      });
    }
  };

  const columns: DataTableColumn<MovementRecord>[] = [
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
      id: "source",
      header: isTransfer ? "From" : "Source",
      cell: (record) =>
        isTransfer
          ? accountLabel(record.accountId)
          : record.fromAccountId
            ? accountLabel(record.fromAccountId)
            : record.depositSource?.replace("_", " ") || "—",
    },
    {
      id: "destination",
      header: isTransfer ? "To" : "Account",
      cell: (record) =>
        accountLabel(isTransfer ? record.toAccountId : record.accountId),
    },
    {
      id: "amountPaise",
      header: "Amount",
      sortable: true,
      cell: (record) => formatPaiseAsRupees(record.amountPaise),
    },
    {
      id: "notes",
      header: "Notes",
      cell: (record) => record.notes || "—",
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
              id: "edit",
              label: `Edit ${kind}`,
              icon: <Edit />,
              onClick: () => openEdit(record),
            },
            {
              id: "delete",
              label: `Delete ${kind}`,
              icon: <Trash2 />,
              onClick: () => setDeleting(record),
              tone: "danger",
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-(--color-text-primary) sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-(--color-text-secondary)">
            {isTransfer
              ? "Move money between your own accounts."
              : "Record deposits, including Cash-to-Bank movements."}
          </p>
        </div>
        <Button
          type="button"
          startIcon={
            isTransfer ? (
              <ArrowLeftRight className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )
          }
          onClick={openCreate}
        >
          Add {kind}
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
        searchPlaceholder={`Search ${title.toLowerCase()}...`}
        sortBy={table.query.sortBy}
        sortOrder={table.query.sortOrder}
        onSort={table.toggleSort}
        onPageChange={table.setPage}
        onLimitChange={table.setLimit}
        emptyTitle={`No ${title.toLowerCase()} found`}
        emptyDescription={`Add your first ${kind} to get started.`}
        emptyActionLabel={`Add ${kind}`}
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
            if (amountPaise === null || amountPaise < 1) {
              showToast({
                message: "Enter a valid positive amount",
                type: "error",
              });
              setSubmitting(false);
              return;
            }
            try {
              const input: MovementInput = {
                amountPaise,
                occurredAt: fromLocalDateTime(values.date, values.time),
                accountId: values.accountId,
                notes: values.notes.trim() || undefined,
                ...(isTransfer
                  ? { toAccountId: values.toAccountId }
                  : {
                      depositSource:
                        values.depositSource as MovementInput["depositSource"],
                      ...(values.depositSource === "cash_deposit"
                        ? { fromAccountId: values.fromAccountId }
                        : {}),
                    }),
              };
              if (editing) {
                await api.update(editing._id, input);
                showToast({ message: `${kind} updated`, type: "success" });
              } else {
                await api.create(input);
                showToast({ message: `${kind} recorded`, type: "success" });
              }
              resetForm();
              setEditing(null);
              setFormOpen(false);
              await load();
            } catch (error) {
              showToast({
                message: getApiErrorMessage(error, `Unable to save ${kind}`),
                type: "error",
              });
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting }) => (
            <Form className="space-y-4 p-6">
              <h2 className="text-lg font-bold">
                {editing ? `Edit ${kind}` : `Add ${kind}`}
              </h2>
              <FormikInput
                name="amount"
                label="Amount"
                type="number"
                min="0.01"
                step="0.01"
                required
              />
              <FormikInput name="date" label="Date" type="date" required />
              <FormikInput name="time" label="Time" type="time" required />
              {!isTransfer && (
                <FormikSelect
                  name="depositSource"
                  label="Deposit source"
                  asterisk
                  options={[
                    { value: "friend", label: "Friend" },
                    { value: "cash_deposit", label: "Cash deposit to bank" },
                    { value: "unknown", label: "Unknown" },
                  ]}
                />
              )}
              <MovementAccountSelect
                kind={kind}
                accounts={accounts}
                editing={editing}
              />
              <FormikTextarea
                name="notes"
                label="Notes (optional)"
                showLimit={500}
              />
              <div className="flex justify-end gap-3">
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
        description={`Delete this ${kind} permanently?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

const MovementAccountSelect = ({
  kind,
  accounts,
  editing,
}: {
  kind: MovementKind;
  accounts: Account[];
  editing: MovementRecord | null;
}) => {
  const isTransfer = kind === "transfer";
  const { values, setFieldValue } = useFormikContext<FormValues>();
  const activeAccounts = accounts.filter(
    (account) => account.isActive || account._id === editing?.accountId._id,
  );
  const accountOptions = activeAccounts
    .filter((account) =>
      isTransfer || values.depositSource !== "cash_deposit"
        ? true
        : account.type === "bank",
    )
    .map((account) => ({ value: account._id, label: accountLabel(account) }));
  const destinationOptions = activeAccounts
    .filter((account) => account._id !== values.accountId)
    .map((account) => ({ value: account._id, label: accountLabel(account) }));
  const cashOptions = activeAccounts
    .filter((account) => account.type === "cash")
    .map((account) => ({ value: account._id, label: accountLabel(account) }));

  useEffect(() => {
    if (isTransfer && values.toAccountId === values.accountId) {
      setFieldValue("toAccountId", "");
    }
  }, [isTransfer, values.accountId, values.toAccountId, setFieldValue]);

  return (
    <>
      <FormikSelect
        name="accountId"
        label={isTransfer ? "Source account" : "Target account"}
        asterisk
        options={accountOptions}
      />
      {isTransfer ? (
        <FormikSelect
          name="toAccountId"
          label="Destination account"
          asterisk
          options={destinationOptions}
        />
      ) : values.depositSource === "cash_deposit" ? (
        <FormikSelect
          name="fromAccountId"
          label="Cash account"
          asterisk
          options={cashOptions}
        />
      ) : null}
    </>
  );
};

export default AccountMovements;
