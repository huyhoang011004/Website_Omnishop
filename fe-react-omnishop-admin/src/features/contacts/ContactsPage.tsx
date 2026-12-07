import { useContacts } from './hooks/useContacts';
import { ContactHeader } from './components/ContactHeader';
import { ContactFilters } from './components/ContactFilters';
import { ContactTable } from './components/ContactTable';
import { ContactDetailsModal } from './modals/ContactDetailsModal';
import { DeleteContactModal } from './modals/DeleteContactModal';

export function ContactsPage() {
  const {
    currentUser,
    contactsData,
    contactsPage,
    setContactsPage,
    contactsTotalPages,
    contactsTotalCount,
    contactsStatusFilter,
    setContactsStatusFilter,
    contactSearch,
    setContactSearch,
    contactLoading,
    showContactDetailsModal,
    setShowContactDetailsModal,
    showDeleteContactModal,
    setShowDeleteContactModal,
    selectedContact,
    setSelectedContact,
    updateContactStatusPending,
    cancelContactPending,
    deleteContactPending,
    updateContactStatus,
    cancelContact,
    confirmDeleteContact,
  } = useContacts();

  return (
    <div className="space-y-6">
      <ContactHeader />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xs overflow-hidden">
        <ContactFilters
          contactsStatusFilter={contactsStatusFilter}
          setContactsStatusFilter={setContactsStatusFilter}
          contactSearch={contactSearch}
          setContactSearch={setContactSearch}
          contactsTotalCount={contactsTotalCount}
        />

        <ContactTable
          contactLoading={contactLoading}
          contactsData={contactsData}
          contactsPage={contactsPage}
          contactsTotalPages={contactsTotalPages}
          contactsTotalCount={contactsTotalCount}
          setContactsPage={setContactsPage}
          onOpenDetails={(contact) => {
            setSelectedContact(contact);
            setShowContactDetailsModal(true);
          }}
        />
      </div>

      <ContactDetailsModal
        isOpen={showContactDetailsModal}
        selectedContact={selectedContact}
        currentUser={currentUser}
        onClose={() => setShowContactDetailsModal(false)}
        onSubmit={(id, payload) => updateContactStatus({ id, payload })}
        onCancelContact={cancelContact}
        onDeleteContact={() => setShowDeleteContactModal(true)}
        updateContactStatusPending={updateContactStatusPending}
        cancelContactPending={cancelContactPending}
      />

      <DeleteContactModal
        isOpen={showDeleteContactModal}
        selectedContact={selectedContact}
        onClose={() => setShowDeleteContactModal(false)}
        onConfirm={confirmDeleteContact}
        deletePending={deleteContactPending}
      />
    </div>
  );
}
