import React, { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../utils/axiosInstance";
import { showToast } from "../../components/toaster/Toaster";
import { getApiErrorMessage, isAdmin403HandledByInterceptor } from "../../utils/apiError";
import Swal from "sweetalert2";
import { Trash2, Power, Edit, Mail, ArchiveRestore, ShieldOff } from "lucide-react";
import { User, UserStatus } from "../../types";
import Badge from "../../components/ui/badge/Badge";
import {
  DataTable,
  useServerDataTable,
  type DataTableColumn,
  type DataTableFilterField,
  type DataTableMeta,
} from "../../components/ui/table";
import {
  TableRowAction,
  TableRowActions,
  useTableRowActionsMenu,
} from "../../components/ui/table/TableRowActions";
import useAuth from "../../hooks/useAuth";
import {
  isProtectedHiddenSystemUser,
  isSystemAdminUser,
} from "./userGuards";
import {
  resolveUserRowActions,
  userStatusBadgeColor,
  type UserListMode,
} from "./userRowActions";
import {
  getUserStatusFilterOptions,
  userDatatableShowsStatusColumn,
} from "./userDatatableColumns";

interface UserDataTableProps {
  refreshkey: number;
  listMode: UserListMode;
  onListModeChange: (mode: UserListMode) => void;
  /** Opens create modal when user has user.create (empty-state CTA) */
  onRequestCreate?: () => void;
  /** Opens edit modal for the given user */
  onRequestEdit?: (user: User) => void;
}

const EMPTY_META: DataTableMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

const UserDataTable: React.FC<UserDataTableProps> = ({
  refreshkey,
  listMode,
  onListModeChange,
  onRequestCreate,
  onRequestEdit,
}) => {
  const { hasPermission } = useAuth();
  const canUpdate = hasPermission(USER_PERMISSIONS.UPDATE);
  const canArchive = hasPermission(USER_PERMISSIONS.DELETE);
  const table = useServerDataTable({
    initialLimit: 10,
    initialSortBy: "createdAt",
    initialSortOrder: "DESC",
  });
  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<DataTableMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [roleOptions, setRoleOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [processingIds, setProcessingIds] = useState<string[]>([]);
  const rowMenu = useTableRowActionsMenu();

  const addProcessing = (id: string) =>
    setProcessingIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  const removeProcessing = (id: string) =>
    setProcessingIds((prev) => prev.filter((p) => p !== id));

  useEffect(() => {
    const loadRoles = async () => {
      try {
        const res: any = await api.get("/roles", {
          params: { page: 1, limit: 100, sortBy: "name", sortOrder: "ASC" },
        });
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res.data)
            ? res.data
            : [];
        setRoleOptions(
          list
            .filter(
              (r: { code?: string }) =>
                r.code !== "CUSTOMER" && r.code !== "customer",
            )
            .map((r: { id: string; name: string; code: string }) => ({
              value: r.id,
              label: r.name,
            })),
        );
      } catch {
        /* filter stays empty */
      }
    };
    void loadRoles();
  }, []);

  const fetchUsers = useCallback(
    async (isCancelled?: () => boolean) => {
      try {
        setLoading(true);
        const res: any = await api.get("/users", {
          params: {
            ...table.toApiParams(),
            ...(listMode === "archived" ? { archivedOnly: true } : {}),
          },
        });
        if (isCancelled?.()) return;
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res.data)
            ? res.data
            : [];
        setUsers(list);
        setMeta({
          page: res?.meta?.page ?? table.query.page,
          limit: res?.meta?.limit ?? table.query.limit,
          total: res?.meta?.total ?? list.length,
          totalPages: res?.meta?.totalPages ?? 1,
        });
      } catch (err) {
        if (isCancelled?.()) return;
        showToast({ message: "Failed to load users", type: "error" });
        setUsers([]);
        setMeta(EMPTY_META);
      } finally {
        if (!isCancelled?.()) {
          setLoading(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [table.query, table.toApiParams, listMode],
  );

  useEffect(() => {
    let cancelled = false;
    void fetchUsers(() => cancelled);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshkey, table.fetchKey, listMode]);

  const handleArchiveUser = async (user: User) => {
    if (isProtectedHiddenSystemUser(user)) {
      return;
    }
    if (isSystemAdminUser(user)) {
      showToast({
        message: "System Administrator cannot be archived.",
        type: "error",
      });
      return;
    }
    if (processingIds.includes(user.id)) return;
    const result = await Swal.fire({
      title: `Archive ${user.name}?`,
      text: "This archives the user account (soft-delete) and invalidates active sessions. The record stays in the database.",
      icon: "warning",
      iconColor: "#F59E0B",
      showCancelButton: true,
      confirmButtonColor: "#EF4444",
      confirmButtonText: "Yes, archive",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    addProcessing(user.id);
    try {
      await api.delete(`/users/${user.id}`);
      showToast({
        message: `${user.name} archived successfully`,
        type: "success",
      });
      void fetchUsers();
    } catch (err: any) {
      if (isAdmin403HandledByInterceptor(err)) return;
      showToast({ message: getApiErrorMessage(err, "Failed to archive user"), type: "error" });
    } finally {
      removeProcessing(user.id);
    }
  };

  const handleToggleStatus = async (user: User) => {
    if (isProtectedHiddenSystemUser(user)) {
      return;
    }
    if (isSystemAdminUser(user)) {
      showToast({
        message: "System Administrator cannot be deactivated.",
        type: "error",
      });
      return;
    }
    if (processingIds.includes(user.id)) return;

    if (user.status === UserStatus.PENDING_ACTIVATION) {
      showToast({
        message:
          "Pending activation users cannot be toggled. User must activate via email link.",
        type: "error",
      });
      return;
    }

    addProcessing(user.id);
    try {
      await api.patch(`/users/${user.id}/status`);
      showToast({ message: `${user.name} status updated`, type: "success" });
      const nextStatus =
        user.status === UserStatus.ACTIVE
          ? UserStatus.INACTIVE
          : UserStatus.ACTIVE;
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u)),
      );
    } catch (err: any) {
      if (isAdmin403HandledByInterceptor(err)) return;
      showToast({ message: getApiErrorMessage(err, "An error occurred"), type: "error" });
    } finally {
      removeProcessing(user.id);
    }
  };

  const handleRestoreUser = async (user: User) => {
    if (processingIds.includes(user.id)) return;
    const result = await Swal.fire({
      title: `Restore ${user.name}?`,
      text: "This clears the archive flag and returns the account to the active user list. Status (including Blocked) is preserved.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Restore",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;

    addProcessing(user.id);
    try {
      await api.post(`/users/${user.id}/restore`);
      showToast({
        message: `${user.name} restored successfully`,
        type: "success",
      });
      void fetchUsers();
    } catch (err: unknown) {
      if (isAdmin403HandledByInterceptor(err)) return;
      showToast({
        message: getApiErrorMessage(err, "Failed to restore user"),
        type: "error",
      });
    } finally {
      removeProcessing(user.id);
    }
  };

  const handleUnblockUser = async (user: User) => {
    if (processingIds.includes(user.id)) return;
    const result = await Swal.fire({
      title: `Unblock ${user.name}?`,
      text: "Sets status to ACTIVE. Blocked accounts cannot use Activate/Deactivate.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Unblock",
      cancelButtonText: "Cancel",
    });
    if (!result.isConfirmed) return;

    addProcessing(user.id);
    try {
      await api.put(`/users/${user.id}`, { status: UserStatus.ACTIVE });
      showToast({ message: `${user.name} unblocked`, type: "success" });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, status: UserStatus.ACTIVE } : u,
        ),
      );
    } catch (err: unknown) {
      if (isAdmin403HandledByInterceptor(err)) return;
      showToast({
        message: getApiErrorMessage(err, "Failed to unblock user"),
        type: "error",
      });
    } finally {
      removeProcessing(user.id);
    }
  };

  const handleResendActivation = async (user: User) => {
    if (processingIds.includes(user.id)) return;
    if (!user.email) {
      showToast({
        message: "This user has no email address on file.",
        type: "error",
      });
      return;
    }

    addProcessing(user.id);
    try {
      await api.post(`/users/${user.id}/resend-activation`);
      showToast({
        message: "Activation email sent successfully.",
        type: "success",
      });
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      const retryAfterSeconds = (
        err as { response?: { data?: { retryAfterSeconds?: number } } }
      )?.response?.data?.retryAfterSeconds;
      let msg = getApiErrorMessage(err, "Failed to resend activation email");
      if (status === 429) {
        msg =
          typeof retryAfterSeconds === "number" && retryAfterSeconds > 0
            ? `Activation email was recently sent. Please try again in ${retryAfterSeconds} seconds.`
            : "Activation email was recently sent. Please try again later.";
      }
      showToast({
        message: msg,
        type: "error",
      });
    } finally {
      removeProcessing(user.id);
    }
  };

  const buildUserActions = (
    user: User,
    isProcessing: boolean,
  ): TableRowAction[] => {
    const isSystemAdmin = isSystemAdminUser(user);
    const protectedHidden = isProtectedHiddenSystemUser(user);
    const kinds = resolveUserRowActions({
      listMode,
      user,
      canUpdate,
      canArchive,
      isSystemAdmin,
      isProtectedHiddenSystemUser: protectedHidden,
    });

    const items: TableRowAction[] = [];
    for (const kind of kinds) {
      switch (kind) {
        case "edit":
          items.push({
            id: "edit",
            label: "Edit",
            icon: <Edit />,
            onClick: () => onRequestEdit?.(user),
          });
          break;
        case "resend":
          items.push({
            id: "resend-activation",
            label: "Resend Activation Email",
            icon: <Mail />,
            onClick: () => void handleResendActivation(user),
            disabled: isProcessing,
          });
          break;
        case "toggle":
          items.push({
            id: "toggle-status",
            label: user.status === UserStatus.ACTIVE ? "Deactivate" : "Activate",
            icon: <Power />,
            onClick: () => handleToggleStatus(user),
            disabled: isProcessing,
            tone: user.status === UserStatus.ACTIVE ? "warning" : "success",
          });
          break;
        case "unblock":
          items.push({
            id: "unblock",
            label: "Unblock",
            icon: <ShieldOff />,
            onClick: () => void handleUnblockUser(user),
            disabled: isProcessing,
            tone: "success",
          });
          break;
        case "archive":
          items.push({
            id: "archive",
            label: "Archive",
            icon: <Trash2 />,
            onClick: () => handleArchiveUser(user),
            disabled: isProcessing,
            tone: "danger",
          });
          break;
        case "restore":
          items.push({
            id: "restore",
            label: "Restore",
            icon: <ArchiveRestore />,
            onClick: () => void handleRestoreUser(user),
            disabled: isProcessing,
            tone: "success",
          });
          break;
        default:
          break;
      }
    }

    return items;
  };

  const filterFields: DataTableFilterField[] = useMemo(
    () => [
      {
        id: "status",
        label: "All Statuses",
        type: "select",
        options: getUserStatusFilterOptions(),
      },
      {
        id: "roleId",
        label: "All Roles",
        type: "select",
        options: roleOptions,
      },
    ],
    [roleOptions],
  );

  const columns: DataTableColumn<User>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Name",
        sortable: true,
        cell: (user) => (
          <span className="font-semibold text-gray-900 dark:text-white">
            {user.name}
          </span>
        ),
      },
      {
        id: "email",
        header: "Email",
        sortable: true,
        cell: (user) => user.email,
      },
      {
        id: "mobile",
        header: "Mobile",
        cell: (user) => (
          <span className="font-mono">{user.mobileNumber || "—"}</span>
        ),
      },
      {
        id: "roleName",
        header: "Role",
        sortable: true,
        cell: (user) => (
          <span className="inline-flex rounded-lg border border-brand-500/30 bg-brand-500/10 px-2.5 py-0.5 text-xs font-semibold text-brand-600 dark:text-brand-400">
            {user.role?.name || "—"}
          </span>
        ),
      },
      ...(userDatatableShowsStatusColumn(listMode)
        ? [
            {
              id: "status",
              header: "Status",
              sortable: true,
              cell: (user: User) => (
                <Badge withDot color={userStatusBadgeColor(user.status)}>
                  {user.status}
                </Badge>
              ),
            } satisfies DataTableColumn<User>,
          ]
        : []),
      ...(listMode === "archived"
        ? [
            {
              id: "deletedAt",
              header: "Archived",
              cell: (user: User) =>
                user.deletedAt
                  ? new Date(user.deletedAt).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                  : "—",
            } satisfies DataTableColumn<User>,
          ]
        : []),
      {
        id: "createdAt",
        header: "Created At",
        sortable: true,
        cell: (user) =>
          user.createdAt
            ? new Date(user.createdAt).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
            : "—",
      },
      {
        id: "actions",
        header: "Actions",
        headerClassName: "text-center",
        className: "text-center",
        cell: (user) => {
          const isProcessing = processingIds.includes(user.id);
          const actions = buildUserActions(user, isProcessing);
          return (
            <TableRowActions
              rowId={user.id}
              actions={actions}
              menu={rowMenu}
              disabled={isProcessing}
            />
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [processingIds, canUpdate, canArchive, rowMenu, listMode, onRequestEdit],
  );

  const hasToolbarFilters =
    Boolean(table.searchInput) || Object.keys(table.query.filters).length > 0;

  const listModePillClass = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
      active
        ? "bg-white text-[#18181B] shadow-xs dark:bg-[#182032] dark:text-white"
        : "text-[#6B7280] hover:text-[#18181B] dark:text-gray-400 dark:hover:text-white"
    }`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#6B7280] dark:text-gray-400">
          Show:
        </span>
        <div className="inline-flex rounded-lg border border-[#E8EAF0] bg-[#F8F9FB] p-0.5 dark:border-white/[0.08] dark:bg-[#111726]">
          <button
            type="button"
            className={listModePillClass(listMode === "active")}
            onClick={() => onListModeChange("active")}
          >
            Active users
          </button>
          <button
            type="button"
            className={listModePillClass(listMode === "archived")}
            onClick={() => onListModeChange("archived")}
          >
            Archived
          </button>
        </div>
        {listMode === "archived" ? (
          <span className="text-[11px] text-[#6B7280] dark:text-gray-400">
            Archived is separate from status (Active, Inactive, Blocked).
          </span>
        ) : null}
      </div>
    <DataTable
      columns={columns}
      rows={users}
      rowKey={(u) => u.id}
      loading={loading}
      meta={meta}
      searchValue={table.searchInput}
      onSearchChange={table.setSearchInput}
      searchPlaceholder="Search by name, email, or mobile…"
      filterFields={filterFields}
      filterValues={table.query.filters}
      onFilterChange={table.setFilter}
      onClearFilters={table.clearFilters}
      sortBy={table.query.sortBy}
      sortOrder={table.query.sortOrder}
      onSort={table.toggleSort}
      onPageChange={table.setPage}
      onLimitChange={table.setLimit}
      emptyTitle={
        listMode === "archived"
          ? "No archived users found"
          : "No internal users found"
      }
      emptyDescription={
        listMode === "archived"
          ? "No archived accounts match your search or filters."
          : "No user records match your search or filters."
      }
      emptyActionLabel={
        hasToolbarFilters
          ? "Clear Filters"
          : listMode === "active" && onRequestCreate
            ? "Add User"
            : undefined
      }
      onEmptyAction={
        hasToolbarFilters ? table.clearFilters : onRequestCreate
      }
      onRowContextMenu={(event, user) => {
        const actions = buildUserActions(
          user,
          processingIds.includes(user.id),
        );
        rowMenu.getRowProps(user.id, actions).onContextMenu(event);
      }}
    />
    </div>
  );
};

export default UserDataTable;
