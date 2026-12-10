import { useEffect, useState } from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import { StatusBadge } from "../../components/StatusBadge";
import FormikInput from "../../components/form/formik/FormikInput";
import { formatPaiseAsRupees, paiseFromRupees } from "../../utils/money";
import {
  createAccount,
  deactivateAccount,
  getAccount,
  listAccounts,
  reactivateAccount,
  updateAccount,
} from "../../api/accounts";
import {
  createPaymentMethod,
  deactivatePaymentMethod,
  reactivatePaymentMethod,
  updatePaymentMethod,
} from "../../api/paymentMethods";
import PageMeta from "../../components/common/PageMeta.tsx";
import EmptyState from "../../components/common/EmptyState";
import SkeletonLoader from "../../components/common/SkeletonLoader";
import Button from "../../components/ui/button/Button";
import { Modal } from "../../components/ui/modal";
import { showToast } from "../../components/toaster/Toaster";
import { Banknote, Ellipsis, Landmark } from "lucide-react";

// ─── Validation Schemas ──────────────────────────────────────────────────────

const accountInitialValues = {
  type: "bank",
  name: "",
  bankName: "",
  accountLast4: "",
  ownerName: "",
  openingBalance: "",
};

const accountValidationSchema = Yup.object({
  type: Yup.string()
    .oneOf(["bank", "cash", "other"], "Select a valid account type")
    .required("Account type is required"),
  name: Yup.string().when("type", {
    is: "bank",
    then: (schema) => schema.optional().max(100),
    otherwise: (schema) =>
      schema
        .trim()
        .required("Account name is required")
        .max(100, "Account name must be 100 characters or fewer"),
  }),
  bankName: Yup.string().when("type", {
    is: "bank",
    then: (schema) =>
      schema
        .trim()
        .required("Bank name is required")
        .max(100, "Bank name must be 100 characters or fewer"),
    otherwise: (schema) => schema.optional(),
  }),
  accountLast4: Yup.string().when("type", {
    is: "bank",
    then: (schema) =>
      schema
        .required("Last 4 digits are required")
        .matches(/^\d{4}$/, "Enter exactly 4 digits"),
    otherwise: (schema) => schema.optional(),
  }),
  ownerName: Yup.string()
    .optional()
    .max(100, "Owner name must be 100 characters or fewer"),
  openingBalance: Yup.string()
    .required("Opening balance is required")
    .test(
      "money",
      "Enter a valid non-negative amount with at most 2 decimal places",
      (value) => paiseFromRupees(value || "") !== null,
    ),
});

const accountDialogInputClass =
  "!h-10 !rounded-lg !border-[#C5C5D4]/40 !bg-[#F2F3FF] !px-3 !py-2 !text-sm !text-[#131B2E] !shadow-none placeholder:!text-[#757683] focus:!border-[#253C95] focus:!bg-white focus:!ring-2 focus:!ring-[#253C95]/20 dark:!border-[#444653]/40 dark:!bg-[#161B2B] dark:!text-[#DEE1F9] dark:placeholder:!text-[#8F909F] dark:focus:!border-[#B9C3FF] dark:focus:!bg-[#080D1D]";
const accountDialogLabelClass =
  "!mb-1 !text-[13px] !font-medium !tracking-[0.01em] !text-[#131B2E] dark:!text-[#DEE1F9]";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const getAccountTypeLabel = (type) => {
  if (type === "bank") return "Bank Account";
  if (type === "cash") return "Cash Reserve";
  return "Other";
};

const getAccountIcon = (type) => {
  if (type === "bank") return "account_balance";
  if (type === "cash") return "payments";
  return "wallet";
};

const getAccountDisplayName = (account) => {
  if (account.type === "bank") {
    const abbr = (account.bankName || "Bank")
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 4);
    return {
      title: account.bankName || "Bank",
      abbr,
      sub: `${abbr} •••• ${account.accountLast4 || "----"}`,
    };
  }
  return {
    title: account.name || "Account",
    abbr: (account.name || "A")[0].toUpperCase(),
    sub: getAccountTypeLabel(account.type),
  };
};

const PM_META = {
  credit_card: {
    icon: "credit_card",
    color: "#c01818",
    bg: "#fff0f0",
    border: "#fecaca",
    pillClass: "bg-red-50 text-red-700",
    label: "credit_card",
  },
  debit_card: {
    icon: "pin",
    color: "#1d4ed8",
    bg: "#eff6ff",
    border: "#bfdbfe",
    pillClass: "bg-blue-50 text-blue-700",
    label: "debit_card",
  },
  upi: {
    icon: "qr_code_2",
    color: "#7c3aed",
    bg: "#fdf4ff",
    border: "#e9d5ff",
    pillClass: "bg-purple-50 text-purple-700",
    label: "upi",
  },
  netbanking: {
    icon: "language",
    color: "#166534",
    bg: "#f0fdf4",
    border: "#bbf7d0",
    pillClass: "bg-green-50 text-green-700",
    label: "netbanking",
  },
  cash: {
    icon: "payments",
    color: "#166534",
    bg: "#f0fdf4",
    border: "#bbf7d0",
    pillClass: "bg-green-50 text-green-700",
    label: "cash",
  },
  bank_transfer: {
    icon: "swap_horiz",
    color: "#3f55ae",
    bg: "#eef1ff",
    border: "#b8c4ff",
    pillClass: "bg-indigo-50 text-indigo-700",
    label: "bank_transfer",
  },
};

// ─── Main Page ────────────────────────────────────────────────────────────────

const Accounts = () => {
  const [accounts, setAccounts] = useState([]);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const response = await listAccounts();
      setAccounts(response.data.items);
    } catch (error) {
      showToast({
        message: error.response?.data?.message || "Unable to load accounts",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadDetail = async (id) => {
    try {
      const response = await getAccount(id);
      setDetail(response.data);
    } catch (error) {
      showToast({
        message: error.response?.data?.message || "Unable to load account",
        type: "error",
      });
    }
  };

  useEffect(() => {
    let cancelled = false;
    listAccounts()
      .then((response) => {
        if (!cancelled) setAccounts(response.data.items);
      })
      .catch((error) => {
        if (!cancelled)
          showToast({
            message: error.response?.data?.message || "Unable to load accounts",
            type: "error",
          });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAccountStatus = async () => {
    if (!detail) return;
    try {
      if (detail.account.isActive) {
        await deactivateAccount(detail.account._id);
      } else {
        await reactivateAccount(detail.account._id);
      }
      showToast({ message: "Account status updated", type: "success" });
      await loadDetail(detail.account._id);
      await loadAccounts();
    } catch (error) {
      showToast({
        message: error.response?.data?.message || "Unable to update status",
        type: "error",
      });
    }
  };

  const handleMethodStatus = async (method) => {
    try {
      if (method.isActive) {
        await deactivatePaymentMethod(method._id);
      } else {
        await reactivatePaymentMethod(method._id);
      }
      showToast({ message: "Payment method status updated", type: "success" });
      await loadDetail(detail.account._id);
    } catch (error) {
      showToast({
        message: error.response?.data?.message || "Unable to update method",
        type: "error",
      });
    }
  };

  // Calculate total net worth
  const totalPaise = accounts.reduce(
    (sum, a) => sum + (a.currentBalancePaise || 0),
    0,
  );

  return (
    <>
      <PageMeta
        title="Accounts | Finflow"
        description="Manage Finflow accounts and payment methods"
      />

      {/* ── Page Header ─────────────────────────────────────────── */}
      <section className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-[30px] leading-[38px] font-bold tracking-[-0.02em] text-[#131B2E] dark:text-[#DEE1F9]">
              Accounts
            </h1>
            <span className="rounded-full bg-[#E2E7FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#253C95] dark:bg-[#25293A] dark:text-[#B9C3FF]">
              Finflow Ledger
            </span>
          </div>
          <p className="text-sm text-[#444652] dark:text-[#C5C5D6]">
            Manage your financial accounts, balances and linked payment methods.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            // onClick={() => setCreateOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-transparent bg-white px-4 text-sm font-semibold text-[#131B2E] shadow-sm transition-colors duration-150 hover:bg-[#F2F3FF] dark:border-[#2D3A54]/60 dark:bg-[#080D1D] dark:text-[#DEE1F9] dark:hover:bg-[#25293A] motion-reduce:transition-none"
          >
            <span className="material-symbols-outlined text-[18px] text-[#757683] dark:text-[#8F909F]">
              file_download
            </span>
            Export Ledger
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#253C95] px-4 text-sm font-bold text-white shadow-sm transition-all duration-150 hover:bg-[#3F55AE] active:scale-[0.98] dark:bg-[#7088FE] dark:text-[#001C7B] dark:hover:bg-[#B9C3FF] dark:hover:text-[#00218C] motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            <span className="material-symbols-outlined text-[18px]">
              add_circle
            </span>
            Add Account
          </button>
        </div>
      </section>

      {/* ── Two-Panel Grid ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* ════ LEFT PANEL ════ */}
        <div className="lg:col-span-4 xl:col-span-4 flex flex-col gap-4">
          {/* Search & count header */}
          <div className="flex flex-col gap-3 rounded-xl border border-transparent bg-white p-4 shadow-sm dark:border-[#2D3A54]/60 dark:bg-[#080D1D]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold text-[#131B2E] dark:text-[#DEE1F9]">
                  My Accounts
                </span>
                <span className="rounded-full bg-[#EAEDFF] px-2 py-0.5 text-[11px] font-semibold text-[#444652] dark:bg-[#1A1F30] dark:text-[#C5C5D6]">
                  ({accounts.length} accounts)
                </span>
              </div>
              <button
                type="button"
                className="rounded-lg p-1.5 text-[#757683] transition-colors duration-150 hover:bg-[#EAEDFF] hover:text-[#131B2E] dark:text-[#8F909F] dark:hover:bg-[#25293A] dark:hover:text-[#DEE1F9] motion-reduce:transition-none"
                title="Filter list"
              >
                <span className="material-symbols-outlined text-[17px]">
                  filter_list
                </span>
              </button>
            </div>
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-[#757683] text-[17px] dark:text-[#8F909F]">
                search
              </span>
              <input
                className="h-9 w-full rounded-lg border border-transparent bg-[#F2F3FF] pl-9 pr-3 text-sm text-[#131B2E] placeholder:text-[#757683] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#253C95]/20 dark:border-[#2D3A54]/25 dark:bg-[#161B2B] dark:text-[#DEE1F9] dark:placeholder:text-[#8F909F] dark:focus:ring-[#B9C3FF]/30 motion-reduce:transition-none"
                placeholder="Search by bank, card, or tag..."
                type="text"
              />
            </div>
          </div>

          {/* Account cards */}
          {loading ? (
            <SkeletonLoader type="card" rows={4} />
          ) : accounts.length === 0 ? (
            <EmptyState
              title="No accounts yet"
              description="Create your first account to start tracking balances."
              actionLabel="Add account"
              onAction={() => setCreateOpen(true)}
            />
          ) : (
            <div className="flex flex-col gap-2.5 max-h-[calc(100vh-320px)] overflow-y-auto pr-0.5">
              {accounts.map((account) => {
                const isSelected = detail?.account?._id === account._id;
                const { title, sub } = getAccountDisplayName(account);
                const icon = getAccountIcon(account.type);
                const typeLabel = getAccountTypeLabel(account.type);
                return (
                  <button
                    key={account._id}
                    type="button"
                    onClick={() => loadDetail(account._id)}
                    className={`group relative w-full rounded-xl border p-4 text-left transition-all duration-150 ${
                      isSelected
                        ? "border-[#253C95]/40 bg-white shadow-md dark:border-[#B9C3FF]/40 dark:bg-[#080D1D]"
                        : "border-transparent bg-white shadow-sm hover:border-[#C5C5D4] hover:shadow-md dark:border-[#2D3A54]/20 dark:bg-[#080D1D] dark:hover:border-[#B9C3FF]/30"
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute bottom-3 left-0 top-3 w-1 rounded-r-full bg-[#3F55AE] dark:bg-[#7088FE]" />
                    )}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            isSelected
                              ? "border border-[#DDE1FF] bg-[#E2E7FF] dark:border-[#7088FE]/30 dark:bg-[#25293A]"
                              : "border border-transparent bg-[#F2F3FF] dark:border-[#2D3A54]/40 dark:bg-[#161B2B]"
                          }`}
                        >
                          <span
                            className={`material-symbols-outlined text-[20px] ${
                              isSelected
                                ? "text-[#3F55AE] dark:text-[#7088FE]"
                                : "text-[#757683] dark:text-[#C5C5D6]"
                            }`}
                          >
                            {icon}
                          </span>
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span
                            className={`text-sm font-bold leading-tight truncate max-w-[140px] ${
                              isSelected
                                ? "text-[#131B2E] dark:text-[#DEE1F9]"
                                : "text-[#131B2E] transition-colors group-hover:text-[#253C95] dark:text-[#DEE1F9] dark:group-hover:text-[#B9C3FF]"
                            }`}
                          >
                            {title}
                          </span>
                          <span className="mt-0.5 font-mono text-xs text-[#757683] dark:text-[#8F909F]">
                            {sub}
                          </span>
                        </div>
                      </div>
                      <StatusBadge isActive={account.isActive} />
                    </div>
                    <div className="flex items-end justify-between">
                      <div className="flex flex-col">
                        <span className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#757683] dark:text-[#8F909F]">
                          Recorded Balance
                        </span>
                        <span
                          className={`text-2xl font-semibold tracking-tight ${
                            isSelected
                              ? "text-[#131B2E] dark:text-[#DEE1F9]"
                              : "text-[#131B2E] dark:text-[#DEE1F9]"
                          }`}
                        >
                          {formatPaiseAsRupees(account.currentBalancePaise)}
                        </span>
                      </div>
                      <span className="rounded bg-[#EAEDFF] px-2 py-1 text-[11px] font-medium text-[#444652] dark:bg-[#25293A] dark:text-[#C5C5D6]">
                        {typeLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Net worth summary */}
          <div className="flex items-center justify-between rounded-xl border border-[#C5C5D4]/20 bg-[#EAEDFF] p-4 dark:border-[#2D3A54]/60 dark:bg-[#1A1F30]">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[20px] text-[#253C95] dark:text-[#B9C3FF]">
                account_balance_wallet
              </span>
              <span className="text-xs font-medium text-[#131B2E] dark:text-[#DEE1F9]">
                Total Liquid Net Worth
              </span>
            </div>
            <span className="text-base font-bold tracking-tight text-[#253C95] dark:text-[#B9C3FF]">
              {formatPaiseAsRupees(totalPaise)}
            </span>
          </div>
        </div>

        {/* ════ RIGHT PANEL ════ */}
        <div className="lg:col-span-8 xl:col-span-8 flex flex-col gap-5">
          {!detail ? (
            <EmptyState
              title="Select an account"
              description="Choose an account from the left panel to view its details, edit information, and manage payment methods."
            />
          ) : (
            <AccountDetail
              detail={detail}
              onStatus={handleAccountStatus}
              onUpdated={() => {
                loadDetail(detail.account._id);
                loadAccounts();
              }}
              onMethodChanged={() => loadDetail(detail.account._id)}
              onMethodStatus={handleMethodStatus}
            />
          )}
        </div>
      </div>

      {/* ── Create Account Modal ───────────────────────────────── */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        closeOnOutsideClick
        closeOnEscape
        className="!max-w-xl !rounded-xl dark:!border-[#444653]/40 dark:!bg-[#1A1F30]"
      >
        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-6">
          <div className="mb-5 border-b border-[#C5C5D4]/40 pb-4 dark:border-[#444653]/40">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-[#131B2E] dark:text-[#DEE1F9]">
              <span className="material-symbols-outlined text-xl text-[#253C95] dark:text-[#B9C3FF]">
                add_box
              </span>
              Add New Account
            </h2>
            <p className="mt-1 text-xs text-[#444652] dark:text-[#C5C5D6]">
              Add a new bank account or cash wallet to your financial portfolio.
            </p>
          </div>
          <Formik
            initialValues={accountInitialValues}
            validationSchema={accountValidationSchema}
            validateOnBlur
            validateOnChange={false}
            onSubmit={async (values, { setSubmitting, resetForm }) => {
              const openingBalancePaise = paiseFromRupees(
                values.openingBalance,
              );
              try {
                await createAccount({
                  type: values.type,
                  name: values.type === "bank" ? undefined : values.name,
                  bankName:
                    values.type === "bank" ? values.bankName : undefined,
                  accountLast4:
                    values.type === "bank" ? values.accountLast4 : undefined,
                  ownerName:
                    values.type === "bank" && values.ownerName.trim()
                      ? values.ownerName.trim()
                      : undefined,
                  openingBalancePaise,
                });
                showToast({
                  message: "Account created successfully",
                  type: "success",
                });
                resetForm();
                setCreateOpen(false);
                await loadAccounts();
              } catch (error) {
                showToast({
                  message:
                    error.response?.data?.message || "Unable to create account",
                  type: "error",
                });
              } finally {
                setSubmitting(false);
              }
            }}
          >
            {({ values, isSubmitting, setFieldValue, errors, touched }) => (
              <Form className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={accountDialogLabelClass}>
                    Account Type <sup className="text-[#BA1A1A]">*</sup>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "bank", label: "Bank", Icon: Landmark },
                      { value: "cash", label: "Cash", Icon: Banknote },
                      { value: "other", label: "Other", Icon: Ellipsis },
                    ].map(({ value, label, Icon }) => {
                      const selected = values.type === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          disabled={isSubmitting}
                          aria-pressed={selected}
                          onClick={() => void setFieldValue("type", value)}
                          className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium transition-colors duration-150 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 ${
                            selected
                              ? "border-[#3F55AE] bg-[#3F55AE] text-white dark:border-[#7088FE] dark:bg-[#7088FE] dark:text-[#001C7B]"
                              : "border-[#C5C5D4]/40 bg-[#F2F3FF] text-[#444652] hover:bg-[#E2E7FF] dark:border-[#444653]/40 dark:bg-[#161B2B] dark:text-[#C5C5D6] dark:hover:bg-[#25293A]"
                          }`}
                        >
                          <Icon aria-hidden="true" className="size-5" />
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  {touched.type && errors.type && (
                    <p className="mt-1.5 text-xs font-medium text-[#BA1A1A]">
                      {errors.type}
                    </p>
                  )}
                </div>
                {values.type !== "bank" ? (
                  <div className="sm:col-span-2">
                    <FormikInput
                      name="name"
                      label="Account Name"
                      placeholder="Account name"
                      required
                      showLimit={100}
                      inputClassName={accountDialogInputClass}
                      labelClassName={accountDialogLabelClass}
                    />
                  </div>
                ) : (
                  <>
                    <FormikInput
                      name="bankName"
                      label="Bank / Provider Name"
                      placeholder="e.g. Axis Bank, Kotak Mahindra"
                      required
                      showLimit={100}
                      inputClassName={accountDialogInputClass}
                      labelClassName={accountDialogLabelClass}
                    />
                    <FormikInput
                      name="accountLast4"
                      label="Account Number / Last 4"
                      placeholder="5678"
                      required
                      digitsOnly
                      showLimit={4}
                      maxLength={4}
                      inputClassName={accountDialogInputClass}
                      labelClassName={accountDialogLabelClass}
                    />
                    <FormikInput
                      name="ownerName"
                      label="Account Holder Name"
                      placeholder="Account holder name"
                      showLimit={100}
                      inputClassName={accountDialogInputClass}
                      labelClassName={accountDialogLabelClass}
                    />
                  </>
                )}
                <div>
                  <FormikInput
                    name="openingBalance"
                    label="Opening Balance (INR)"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    required
                    inputClassName={accountDialogInputClass}
                    labelClassName={accountDialogLabelClass}
                  />
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-[#757683] dark:text-[#8F909F]">
                    <span className="material-symbols-outlined text-[13px]">
                      info
                    </span>
                    This value is locked after account creation and cannot be
                    modified.
                  </p>
                </div>
                <div className="flex justify-end gap-2.5 border-t border-[#C5C5D4]/40 pt-4 sm:col-span-2 dark:border-[#444653]/40">
                  <Button
                    variant="secondary"
                    onClick={() => setCreateOpen(false)}
                    disabled={isSubmitting}
                    className="dark:!border-[#444653]/30 dark:!bg-[#25293A] dark:hover:!bg-[#2F3446]"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    loading={isSubmitting}
                    className="!bg-[#3F55AE] !text-white hover:!bg-[#253C95] dark:!bg-[#7088FE] dark:!text-[#001C7B] dark:hover:!bg-[#B9C3FF] dark:hover:!text-[#00218C]"
                  >
                    Save Account
                  </Button>
                </div>
              </Form>
            )}
          </Formik>
        </div>
      </Modal>
    </>
  );
};

// ─── Account Detail Panel ─────────────────────────────────────────────────────

const AccountDetail = ({
  detail,
  onStatus,
  onUpdated,
  onMethodChanged,
  onMethodStatus,
}) => {
  const account = detail.account;
  const isBank = account.type === "bank";
  const { title, abbr, sub } = getAccountDisplayName(account);

  // Net change between opening and current
  const netChangePaise =
    (account.currentBalancePaise || 0) - (account.openingBalancePaise || 0);
  const netChangePositive = netChangePaise >= 0;
  const netChangeStr = `${netChangePositive ? "+" : "-"}${formatPaiseAsRupees(Math.abs(netChangePaise))}`;

  const editInitialValues = isBank
    ? {
        bankName: account.bankName || "",
        accountLast4: account.accountLast4 || "",
        ownerName: account.ownerName || "",
        name: "",
      }
    : {
        name: account.name || "",
        bankName: "",
        accountLast4: "",
        ownerName: "",
      };

  const editSchema = Yup.object({
    name: isBank
      ? Yup.string().optional()
      : Yup.string()
          .trim()
          .required("Account name is required")
          .max(100, "Account name must be 100 characters or fewer"),
    bankName: isBank
      ? Yup.string()
          .trim()
          .required("Bank name is required")
          .max(100, "Bank name must be 100 characters or fewer")
      : Yup.string().optional(),
    accountLast4: isBank
      ? Yup.string()
          .required("Last 4 digits are required")
          .matches(/^\d{4}$/, "Enter exactly 4 digits")
      : Yup.string().optional(),
    ownerName: Yup.string().optional().max(100),
  });

  return (
    <>
      {/* ── A. Account Overview ──────────────────────────────────── */}
      <div className="flex flex-col gap-4 rounded-xl border border-transparent bg-white p-6 shadow-sm dark:border-[#2D3A54]/60 dark:bg-[#080D1D]">
        {/* Header row */}
        <div className="flex flex-col justify-between gap-3 pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#3F55AE] text-sm font-bold text-white shadow-sm dark:bg-[#7088FE] dark:text-[#001C7B]">
              {abbr}
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h2 className="text-[30px] leading-[38px] font-bold tracking-tight text-[#131B2E] dark:text-[#DEE1F9]">
                  {title}
                </h2>
                <StatusBadge isActive={account.isActive} />
              </div>
              <span className="font-mono text-xs text-[#757683] dark:text-[#8F909F]">
                {sub}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onStatus}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
              account.isActive
                ? "border border-transparent bg-[#EAEDFF] text-[#757683] hover:bg-[#FFDAD6] hover:text-[#93000A] dark:border-[#2D3A54]/20 dark:bg-[#1A1F30] dark:text-[#C5C5D6] dark:hover:bg-[#93000A]/30 dark:hover:text-[#FFB4AB]"
                : "border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-[#44E2CD]/30 dark:bg-[#03C6B2]/10 dark:text-[#44E2CD]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">
              power_settings_new
            </span>
            {account.isActive ? "Deactivate Account" : "Reactivate Account"}
          </button>
        </div>

        {/* 4-up metric cards */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {/* Opening Balance */}
          <div className="flex flex-col gap-2 rounded-lg border border-[#C5C5D4]/15 bg-[#F2F3FF] p-4 dark:border-[#2D3A54]/40 dark:bg-[#161B2B]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#757683] dark:text-[#8F909F]">
              Opening Balance
            </span>
            <div>
              <div className="text-base font-semibold tracking-tight text-[#131B2E] dark:text-[#DEE1F9]">
                {formatPaiseAsRupees(account.openingBalancePaise)}
              </div>
              <div className="mt-1 text-xs text-[#757683] dark:text-[#8F909F]">
                Initial baseline · Read-only
              </div>
            </div>
          </div>
          {/* Recorded Balance — highlighted */}
          <div className="flex flex-col gap-2 rounded-lg border border-[#7088FE]/25 bg-[#7088FE]/10 p-4 dark:border-[#7088FE]/25 dark:bg-[#7088FE]/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#253C95] dark:text-[#B9C3FF]">
                Recorded Balance
              </span>
              <span className="material-symbols-outlined text-[18px] text-[#253C95] dark:text-[#B9C3FF]">
                trending_up
              </span>
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-[#253C95] dark:text-[#B9C3FF]">
                {formatPaiseAsRupees(account.currentBalancePaise)}
              </div>
              <span
                className={`mt-1 inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  netChangePositive
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-red-500/15 text-red-600 dark:text-red-400"
                }`}
              >
                {netChangeStr} net change
              </span>
            </div>
          </div>
          {/* Linked CC Due */}
          <div className="flex flex-col gap-2 rounded-lg border border-[#C5C5D4]/15 bg-[#F2F3FF] p-4 dark:border-[#2D3A54]/40 dark:bg-[#161B2B]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#757683] dark:text-[#8F909F]">
              Linked CC Due
            </span>
            <div>
              <div className="text-base font-semibold tracking-tight text-[#131B2E] dark:text-[#DEE1F9]">
                {formatPaiseAsRupees(account.creditCardDuePaise)}
              </div>
              <div
                className={`text-[11px] mt-1 ${
                  (account.creditCardDuePaise || 0) === 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {(account.creditCardDuePaise || 0) === 0
                  ? "No outstanding dues"
                  : "Outstanding liability"}
              </div>
            </div>
          </div>
          {/* Account Holder */}
          <div className="flex flex-col gap-2 rounded-lg border border-[#C5C5D4]/15 bg-[#F2F3FF] p-4 dark:border-[#2D3A54]/40 dark:bg-[#161B2B]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#757683] dark:text-[#8F909F]">
              Account Holder
            </span>
            <div>
              <div className="truncate text-base font-semibold tracking-tight text-[#131B2E] dark:text-[#DEE1F9]">
                {account.ownerName || account.name || "—"}
              </div>
              <div className="mt-1 text-xs capitalize text-[#757683] dark:text-[#8F909F]">
                {account.type} account
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── B. Edit Account Details ──────────────────────────────── */}
      <div className="rounded-xl border border-transparent bg-white p-6 shadow-sm dark:border-[#2D3A54]/60 dark:bg-[#080D1D]">
        <div className="mb-4">
          <h3 className="text-base font-bold text-[#131B2E] dark:text-[#DEE1F9]">
            Edit Account Details
          </h3>
          <p className="mt-0.5 text-xs text-[#444652] dark:text-[#C5C5D6]">
            Update bank identifiers and metadata for financial auditing.
          </p>
        </div>
        <Formik
          enableReinitialize
          initialValues={editInitialValues}
          validationSchema={editSchema}
          validateOnBlur
          validateOnChange={false}
          onSubmit={async (values, { setSubmitting }) => {
            try {
              await updateAccount(account._id, {
                name: isBank ? undefined : values.name,
                ownerName:
                  isBank && values.ownerName.trim()
                    ? values.ownerName.trim()
                    : undefined,
                bankName: isBank ? values.bankName : undefined,
                accountLast4: isBank ? values.accountLast4 : undefined,
              });
              showToast({
                message: "Account updated successfully",
                type: "success",
              });
              onUpdated();
            } catch (error) {
              showToast({
                message:
                  error.response?.data?.message || "Unable to update account",
                type: "error",
              });
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, resetForm }) => (
            <Form className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Account Type — locked */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-[#131B2E] dark:text-[#DEE1F9]">
                  Account Type
                </label>
                <div className="flex h-10 items-center justify-between cursor-not-allowed rounded-lg border border-[#C5C5D4]/20 bg-[#E2E7FF] px-3 text-sm text-[#757683] dark:border-[#2D3A54]/60 dark:bg-[#25293A] dark:text-[#C5C5D6]">
                  <span className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[17px]">
                      {getAccountIcon(account.type)}
                    </span>
                    {getAccountTypeLabel(account.type)}
                  </span>
                  <span className="material-symbols-outlined text-[15px]">
                    lock
                  </span>
                </div>
              </div>

              {/* Editable fields per type */}
              {isBank ? (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-[#131B2E] dark:text-[#DEE1F9]">
                        Bank Name <span className="text-red-500">*</span>
                      </label>
                      <span className="text-[11px] text-[#757683] dark:text-[#8F909F]">
                        Max 100 chars
                      </span>
                    </div>
                    <FormikInput
                      name="bankName"
                      label=""
                      placeholder="Bank name"
                      required
                      showLimit={100}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-[#131B2E] dark:text-[#DEE1F9]">
                        Last 4 Digits <span className="text-red-500">*</span>
                      </label>
                      <span className="text-[11px] text-[#757683] dark:text-[#8F909F]">
                        Exactly 4 digits
                      </span>
                    </div>
                    <FormikInput
                      name="accountLast4"
                      label=""
                      placeholder="2912"
                      required
                      digitsOnly
                      showLimit={4}
                      maxLength={4}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-[#131B2E] dark:text-[#DEE1F9]">
                        Owner Name
                      </label>
                      <span className="text-[11px] text-[#757683] dark:text-[#8F909F]">
                        Optional
                      </span>
                    </div>
                    <FormikInput
                      name="ownerName"
                      label=""
                      placeholder="Account holder name"
                      showLimit={100}
                    />
                  </div>
                </>
              ) : (
                <div>
                  <FormikInput
                    name="name"
                    label="Account Name"
                    placeholder="Account name"
                    required
                    showLimit={100}
                  />
                </div>
              )}

              {/* Opening Balance — always read-only */}
              <div className={isBank ? "md:col-span-2" : ""}>
                <label className="mb-1.5 block text-xs font-medium text-[#131B2E] dark:text-[#DEE1F9]">
                  Opening Balance
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 font-mono text-sm font-medium text-[#757683] dark:text-[#8F909F]">
                    ₹
                  </span>
                  <input
                    type="text"
                    value={(
                      (account.openingBalancePaise || 0) / 100
                    ).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    disabled
                    className="h-10 w-full cursor-not-allowed rounded-lg border border-[#C5C5D4]/20 bg-[#E2E7FF] pl-8 pr-3 text-sm text-[#757683] font-mono dark:border-[#2D3A54]/60 dark:bg-[#25293A] dark:text-[#8F909F]"
                    readOnly
                  />
                </div>
                <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[#757683] dark:text-[#8F909F]">
                  <span className="material-symbols-outlined text-[13px]">
                    info
                  </span>
                  Opening balance is fixed after account creation and cannot be
                  edited.
                </p>
              </div>

              {/* Form actions */}
              <div className="flex items-center justify-end gap-2.5 border-t border-[#EAEDFF] pt-2 md:col-span-2 dark:border-[#2D3A54]/60">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => resetForm()}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={isSubmitting}>
                  <span className="material-symbols-outlined text-[15px]">
                    save
                  </span>
                  Save Account
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </div>

      {/* ── C. Payment Methods ───────────────────────────────────── */}
      {account.type !== "other" && (
        <PaymentMethods
          account={account}
          methods={detail.paymentMethods}
          onChanged={onMethodChanged}
          onStatus={onMethodStatus}
        />
      )}
    </>
  );
};

// ─── Payment Methods Section ──────────────────────────────────────────────────

const PaymentMethods = ({ account, methods, onChanged, onStatus }) => {
  const [editingMethod, setEditingMethod] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addType, setAddType] = useState("credit_card");

  const hasType = (type) => methods.some((m) => m.type === type);

  const canAddMore =
    account.type === "bank" &&
    (!hasType("upi") ||
      !hasType("debit_card") ||
      !hasType("credit_card") ||
      !hasType("bank_transfer"));

  const createSchema = Yup.object({
    type: Yup.string()
      .oneOf(["upi", "debit_card", "credit_card", "bank_transfer"])
      .required("Payment method type is required"),
    label: Yup.string()
      .trim()
      .optional()
      .max(100, "Label must be 100 characters or fewer"),
    last4: Yup.string().when("type", {
      is: (type) => type === "debit_card" || type === "credit_card",
      then: (schema) =>
        schema
          .required("Last 4 digits are required")
          .matches(/^\d{4}$/, "Enter exactly 4 digits"),
      otherwise: (schema) => schema.optional(),
    }),
    openingDue: Yup.string().when("type", {
      is: "credit_card",
      then: (schema) =>
        schema.test(
          "opening-due",
          "Enter a valid non-negative amount",
          (value) =>
            value === "" ||
            value === undefined ||
            paiseFromRupees(value) !== null,
        ),
      otherwise: (schema) => schema.optional(),
    }),
  });

  return (
    <>
      <div className="rounded-xl border border-transparent bg-white p-6 shadow-sm dark:border-[#2D3A54]/60 dark:bg-[#080D1D]">
        {/* Section header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-[#131B2E] dark:text-[#DEE1F9]">
              Setup Payment Methods
            </h3>
            <p className="mt-0.5 text-xs text-[#444652] dark:text-[#C5C5D6]">
              Manage the cards and payment methods linked to this bank account.
            </p>
          </div>
          {canAddMore && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#96EEF0] px-3.5 py-2 text-xs font-semibold text-[#006E70] transition-colors duration-150 hover:bg-[#7CD5D7] dark:bg-[#03C6B2] dark:text-[#004D44] dark:hover:bg-[#44E2CD] motion-reduce:transition-none"
            >
              <span className="material-symbols-outlined text-[17px]">add</span>
              Add Payment Method
            </button>
          )}
        </div>

        {/* Info banner */}
        <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-[#C5C5D4]/20 bg-[#EAEDFF] px-4 py-2.5 dark:border-[#2D3A54]/40 dark:bg-[#1A1F30]">
          <span className="material-symbols-outlined shrink-0 text-[18px] text-[#253C95] dark:text-[#B9C3FF]">
            account_tree
          </span>
          <span className="text-xs font-medium text-[#444652] dark:text-[#C5C5D6]">
            Payment methods belong to this bank account and draw from its
            recorded balance. They do not hold independent balances.
          </span>
        </div>

        {/* Methods list */}
        {methods.length === 0 ? (
          <EmptyState
            title="No payment methods"
            description="Add UPI, debit card, or credit card to this account."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {methods.map((method) => {
              const meta = PM_META[method.type] || PM_META.cash;
              return (
                <div
                  key={method._id}
                  className={`rounded-xl border p-4 transition-colors duration-150 ${
                    method.isActive
                      ? "border-[#C5C5D4]/15 bg-[#F2F3FF] hover:bg-[#EAEDFF]/60 dark:border-[#2D3A54]/40 dark:bg-[#161B2B] dark:hover:bg-[#1A1F30]"
                      : "border-[#C5C5D4]/15 bg-[#F2F3FF]/60 opacity-60 dark:border-[#2D3A54]/40 dark:bg-[#161B2B]/60"
                  }`}
                >
                  {editingMethod?._id === method._id ? (
                    /* ── Edit Inline Form ── */
                    <Formik
                      initialValues={{
                        label: method.label || "",
                        last4: method.last4 || "",
                      }}
                      enableReinitialize
                      validationSchema={Yup.object({
                        label:
                          method.type === "debit_card"
                            ? Yup.string().optional()
                            : Yup.string().trim().optional().max(100),
                        last4: ["debit_card", "credit_card"].includes(
                          method.type,
                        )
                          ? Yup.string()
                              .matches(/^\d{4}$/, "Enter exactly 4 digits")
                              .required("Last 4 digits are required")
                          : Yup.string().optional(),
                      })}
                      validateOnBlur
                      validateOnChange={false}
                      onSubmit={async (values, { setSubmitting }) => {
                        try {
                          await updatePaymentMethod(method._id, {
                            label: values.label,
                            last4: values.last4 || undefined,
                          });
                          showToast({
                            message: "Payment method updated",
                            type: "success",
                          });
                          setEditingMethod(null);
                          onChanged();
                        } catch (error) {
                          showToast({
                            message:
                              error.response?.data?.message ||
                              "Unable to update method",
                            type: "error",
                          });
                        } finally {
                          setSubmitting(false);
                        }
                      }}
                    >
                      {({ isSubmitting }) => (
                        <Form className="grid gap-3 md:grid-cols-3">
                          {method.type !== "debit_card" &&
                            method.type !== "netbanking" &&
                            method.type !== "cash" && (
                              <FormikInput
                                name="label"
                                label="Label"
                                showLimit={100}
                              />
                            )}
                          {["debit_card", "credit_card"].includes(
                            method.type,
                          ) && (
                            <FormikInput
                              name="last4"
                              label="Last 4 Digits"
                              digitsOnly
                              required
                              showLimit={4}
                              maxLength={4}
                            />
                          )}
                          <div className="flex items-end gap-2">
                            <Button type="submit" loading={isSubmitting}>
                              Save
                            </Button>
                            <Button
                              variant="ghost"
                              type="button"
                              onClick={() => setEditingMethod(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </Form>
                      )}
                    </Formik>
                  ) : (
                    /* ── Display Row ── */
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Icon chip */}
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#C5C5D4]/20 bg-white text-[#253C95] dark:border-[#2D3A54]/40 dark:bg-[#080D1D] dark:text-[#B9C3FF]">
                          <span
                            className="material-symbols-outlined text-[20px]"
                          >
                            {meta.icon}
                          </span>
                        </div>
                        {/* Info */}
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <span className="text-sm font-semibold text-[#131B2E] dark:text-[#DEE1F9]">
                              {method.label || method.type}
                            </span>
                            <span className="inline-block rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[#444652] bg-[#EAEDFF] dark:bg-[#25293A] dark:text-[#C5C5D6]">
                              {meta.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#757683] dark:text-[#8F909F]">
                            {method.last4 && (
                              <span className="font-mono">
                                •••• {method.last4}
                              </span>
                            )}
                            {method.last4 && method.type === "credit_card" && (
                              <span className="text-[#C5C5D4] dark:text-[#444653]">
                                ·
                              </span>
                            )}
                            {method.type === "credit_card" && (
                              <>
                                <span>
                                  Opening Due:{" "}
                                  <strong className="font-mono text-[#131B2E] dark:text-[#DEE1F9]">
                                    {formatPaiseAsRupees(
                                      method.openingDuePaise,
                                    )}
                                  </strong>
                                </span>
                                <span className="text-[#C5C5D4] dark:text-[#444653]">
                                  ·
                                </span>
                                <span>
                                  Outstanding:{" "}
                                  <strong
                                    className={`font-mono font-bold ${(method.outstandingDuePaise || 0) > 0 ? "text-[#BA1A1A] dark:text-[#FFB4AB]" : "text-[#00696B] dark:text-[#44E2CD]"}`}
                                  >
                                    {formatPaiseAsRupees(
                                      method.outstandingDuePaise,
                                    )}
                                  </strong>
                                </span>
                              </>
                            )}
                            {method.type === "netbanking" && (
                              <>
                                <span>Auto-configured with Bank Account</span>
                                <span className="text-[#C5C5D4] dark:text-[#444653]">
                                  ·
                                </span>
                                <span>Direct NEFT / RTGS / IMPS</span>
                              </>
                            )}
                            {method.type === "upi" && method.label && (
                              <span className="font-mono">{method.label}</span>
                            )}
                            {method.type === "cash" && (
                              <span>Auto-configured with Cash Account</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                        <StatusBadge isActive={method.isActive} />
                        {method.type !== "cash" && (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditingMethod(method)}
                              className="rounded-lg border border-[#C5C5D4]/20 bg-white px-2.5 py-1 text-xs font-medium text-[#131B2E] transition-colors duration-150 hover:bg-[#EAEDFF] dark:border-[#2D3A54]/60 dark:bg-[#080D1D] dark:text-[#DEE1F9] dark:hover:bg-[#25293A] motion-reduce:transition-none"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onStatus(method)}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                                method.isActive
                                  ? "border-[#C5C5D4]/20 bg-white text-[#757683] hover:border-[#FFB4AB]/40 hover:bg-[#FFDAD6] hover:text-[#93000A] dark:border-[#2D3A54]/60 dark:bg-[#080D1D] dark:text-[#C5C5D6] dark:hover:bg-[#93000A]/30 dark:hover:text-[#FFB4AB]"
                                  : "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-[#44E2CD]/30 dark:bg-[#03C6B2]/10 dark:text-[#44E2CD]"
                              }`}
                            >
                              {method.isActive ? "Deactivate" : "Reactivate"}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Add Payment Method Modal ─────────────────────────────── */}
      <Modal
        isOpen={addOpen}
        onClose={() => {
          setAddOpen(false);
          setAddType("credit_card");
        }}
        closeOnOutsideClick
        closeOnEscape
      >
        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-[#131B2E] dark:text-[#DEE1F9]">
              Add Payment Method
            </h2>
            <p className="mt-0.5 text-xs text-[#444652] dark:text-[#C5C5D6]">
              Link to{" "}
              <strong className="text-[#131B2E] dark:text-[#DEE1F9]">
                {account.bankName || account.name}
                {account.accountLast4 ? ` (•••• ${account.accountLast4})` : ""}
              </strong>
            </p>
          </div>

          {/* Type selector */}
          <div className="mb-5">
            <label className="mb-2 block text-xs font-medium text-[#131B2E] dark:text-[#DEE1F9]">
              Select Payment Method Type
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#C5C5D4]/20 bg-[#EAEDFF] p-1.5 sm:grid-cols-4 dark:border-[#2D3A54]/40 dark:bg-[#1A1F30]">
              {[
                {
                  type: "credit_card",
                  icon: "credit_card",
                  label: "Credit Card",
                  disabled: hasType("credit_card"),
                },
                {
                  type: "upi",
                  icon: "qr_code_2",
                  label: "UPI",
                  disabled: hasType("upi"),
                },
                {
                  type: "debit_card",
                  icon: "pin",
                  label: "Debit Card",
                  disabled: hasType("debit_card"),
                },
                {
                  type: "bank_transfer",
                  icon: "swap_horiz",
                  label: "Bank Transfer",
                  disabled: hasType("bank_transfer"),
                },
              ].map(({ type, icon, label, disabled }) => (
                <button
                  key={type}
                  type="button"
                  disabled={disabled}
                  onClick={() => setAddType(type)}
                  className={`flex flex-col items-center gap-1.5 rounded-lg py-2.5 px-2 text-[11px] font-semibold transition-all ${
                    addType === type
                      ? "border border-[#253C95]/30 bg-white text-[#253C95] shadow-sm dark:border-[#7088FE]/40 dark:bg-[#080D1D] dark:text-[#B9C3FF]"
                      : disabled
                        ? "cursor-not-allowed text-[#757683]/40 dark:text-[#8F909F]/40"
                        : "text-[#757683] hover:text-[#131B2E] dark:text-[#C5C5D6] dark:hover:text-[#DEE1F9]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {icon}
                  </span>
                  {label}
                  {disabled && (
                    <span className="text-[9px] text-emerald-600 dark:text-emerald-400">
                      Active
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <Formik
            key={addType}
            initialValues={{
              type: addType,
              label: "",
              last4: "",
              openingDue: "",
            }}
            validationSchema={createSchema}
            validateOnBlur
            validateOnChange={false}
            onSubmit={async (values, { setSubmitting, resetForm }) => {
              const openingDuePaise =
                values.type === "credit_card"
                  ? values.openingDue === ""
                    ? 0
                    : paiseFromRupees(values.openingDue)
                  : undefined;
              try {
                await createPaymentMethod({
                  accountId: account._id,
                  type: values.type,
                  label: values.label,
                  last4:
                    values.type === "debit_card" ||
                    values.type === "credit_card"
                      ? values.last4
                      : undefined,
                  openingDuePaise,
                });
                showToast({
                  message: "Payment method linked successfully",
                  type: "success",
                });
                resetForm();
                setAddOpen(false);
                setAddType("credit_card");
                onChanged();
              } catch (error) {
                showToast({
                  message:
                    error.response?.data?.message ||
                    "Unable to create payment method",
                  type: "error",
                });
              } finally {
                setSubmitting(false);
              }
            }}
          >
            {({ isSubmitting }) => (
              <Form className="flex flex-col gap-4">
                {/* Conditional fields */}
                {addType === "credit_card" && (
                  <>
                    <FormikInput
                      name="label"
                      label="Card Label / Nickname"
                      placeholder="e.g. ICICI Platinum Emeralde"
                      showLimit={100}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormikInput
                        name="last4"
                        label="Last 4 Digits"
                        placeholder="0000"
                        required
                        digitsOnly
                        showLimit={4}
                        maxLength={4}
                      />
                    </div>
                    <div>
                      <FormikInput
                        name="openingDue"
                        label="Opening Due Balance (₹)"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                      />
                      <p className="mt-1 text-[11px] text-[#757683] dark:text-[#8F909F]">
                        Existing unpaid balance on this card if migrating from
                        another system.
                      </p>
                    </div>
                  </>
                )}
                {addType === "debit_card" && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <FormikInput
                        name="last4"
                        label="Last 4 Digits"
                        placeholder="0000"
                        required
                        digitsOnly
                        showLimit={4}
                        maxLength={4}
                      />
                    </div>
                  </>
                )}
                {addType === "upi" && (
                  <FormikInput
                    name="label"
                    label="UPI ID / Label"
                    placeholder="e.g. vikram@okhdfcbank"
                    showLimit={100}
                  />
                )}
                {addType === "bank_transfer" && (
                  <FormikInput
                    name="label"
                    label="Label"
                    placeholder="e.g. NEFT / RTGS"
                    showLimit={100}
                  />
                )}

                <div className="flex justify-end gap-2.5 border-t border-[#EAEDFF] pt-3 dark:border-[#2D3A54]/60">
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() => {
                      setAddOpen(false);
                      setAddType("credit_card");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" loading={isSubmitting}>
                    <span className="material-symbols-outlined text-[15px]">
                      link
                    </span>
                    Link Payment Method
                  </Button>
                </div>
              </Form>
            )}
          </Formik>
        </div>
      </Modal>
    </>
  );
};

export default Accounts;
