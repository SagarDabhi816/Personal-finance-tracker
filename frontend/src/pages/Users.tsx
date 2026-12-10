import { useState } from "react";
import PageBreadcrumb from "../../components/common/PageBreadCrumb";
import PageMeta from "../../components/common/PageMeta.tsx";

import Button from "../../components/ui/button/Button";
import { APP_NAME } from "../../config/appConfig";
import UserDatatable from "./UserDatatable";
import UserCreateModal from "./UserCreateModal";
import UserEditModal from "./UserEditModal";
import useAuth from "../../hooks/useAuth";
import { USER_PERMISSIONS } from "./user.permissions";
import { Plus } from "lucide-react";
import { User } from "../../types";
import type { UserListMode } from "./userRowActions";

export default function Users() {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission(USER_PERMISSIONS.CREATE);
  const canUpdate = hasPermission(USER_PERMISSIONS.UPDATE);
  const [resetKey, setResetKey] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userListMode, setUserListMode] = useState<UserListMode>("active");

  return (
    <div className="space-y-6">
      <PageMeta
        title={`${APP_NAME} | Admin Management`}
        description="Internal Admin & Staff Management Panel"
      />
      <PageBreadcrumb pageTitle="Admin Management" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#18181B] dark:text-white tracking-tight">
            Internal Users
          </h2>
          <p className="mt-1 text-xs text-[#6B7280] dark:text-gray-400">
            Role permissions control Add / Edit / Archive (
            <span className="font-mono">user.*</span>). Each user must be
            assigned an internal role.
          </p>
        </div>
        {canCreate && (
          <Button
            type="button"
            variant="primary"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" /> Add User
          </Button>
        )}
      </div>

      <UserDatatable
        refreshkey={resetKey}
        listMode={userListMode}
        onListModeChange={setUserListMode}
        onRequestCreate={canCreate ? () => setShowCreateModal(true) : undefined}
        onRequestEdit={
          canUpdate ? (user: User) => setEditingUser(user) : undefined
        }
      />

      {canCreate && (
        <UserCreateModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onCreated={() => setResetKey((prev) => prev + 1)}
          onArchivedEmailConflict={() => setUserListMode("archived")}
        />
      )}

      {canUpdate && (
        <UserEditModal
          isOpen={Boolean(editingUser)}
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onUpdated={() => setResetKey((prev) => prev + 1)}
        />
      )}
    </div>
  );
}
