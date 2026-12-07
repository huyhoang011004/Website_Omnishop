import { AccountFilters } from './components/AccountFilters';
import { AccountHeader } from './components/AccountHeader';
import { AccountTable } from './components/AccountTable';
import { useAccounts } from './hooks/useAccounts';
import { CreateUserModal } from './modals/CreateUserModal';
import { DeleteUserModal } from './modals/DeleteUserModal';
import { EditUserModal } from './modals/EditUserModal';
import { LockUserModal } from './modals/LockUserModal';

export function AccountsPage() {
  const {
    usersData,
    usersPage,
    setUsersPage,
    usersTotalPages,
    usersTotalCount,
    usersFilter,
    setUsersFilter,
    usersSearch,
    setUsersSearch,
    userLoading,
    showCreateModal,
    setShowCreateModal,
    createPending,
    handleCreateUser,
    showEditModal,
    setShowEditModal,
    selectedUser,
    setSelectedUser,
    editPending,
    handleEditUser,
    userToLock,
    setUserToLock,
    lockPending,
    confirmLockUser,
    userToDelete,
    setUserToDelete,
    deletePending,
    confirmDeleteUser,
  } = useAccounts();

  return (
    <div className="space-y-6">
      <AccountHeader onAddAccount={() => setShowCreateModal(true)} />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xs overflow-hidden">
        <AccountFilters
          usersFilter={usersFilter}
          setUsersFilter={setUsersFilter}
          usersSearch={usersSearch}
          setUsersSearch={setUsersSearch}
          setUsersPage={setUsersPage}
          usersTotalCount={usersTotalCount}
        />

        <AccountTable
          userLoading={userLoading}
          usersData={usersData}
          usersPage={usersPage}
          usersTotalPages={usersTotalPages}
          usersTotalCount={usersTotalCount}
          setUsersPage={setUsersPage}
          onEdit={(user) => {
            setSelectedUser(user);
            setShowEditModal(true);
          }}
          onLock={(user) => setUserToLock(user)}
          onDelete={(user) => setUserToDelete(user)}
        />
      </div>

      <CreateUserModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateUser}
        pending={createPending}
      />

      <EditUserModal
        isOpen={showEditModal}
        selectedUser={selectedUser}
        onClose={() => {
          setShowEditModal(false);
          setSelectedUser(null);
        }}
        onSubmit={handleEditUser}
        pending={editPending}
      />

      <LockUserModal
        userToLock={userToLock}
        onClose={() => setUserToLock(null)}
        onConfirm={confirmLockUser}
        pending={lockPending}
      />

      <DeleteUserModal
        userToDelete={userToDelete}
        onClose={() => setUserToDelete(null)}
        onConfirm={confirmDeleteUser}
        pending={deletePending}
      />
    </div>
  );
}
