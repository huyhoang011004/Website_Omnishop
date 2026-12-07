import { useStudentVerifications } from './hooks/useStudentVerifications';
import { StudentVerificationHeader } from './components/StudentVerificationHeader';
import { StudentVerificationFilters } from './components/StudentVerificationFilters';
import { StudentVerificationTable } from './components/StudentVerificationTable';
import { StudentVerificationDetailsModal } from './modals/StudentVerificationDetailsModal';

export function StudentVerificationsPage() {
  const {
    pendingProfiles,
    filteredProfiles,
    searchQuery,
    setSearchQuery,
    loading,
    showDetailsModal,
    setShowDetailsModal,
    selectedProfile,
    setSelectedProfile,
    verifyPending,
    handleVerifySubmit,
  } = useStudentVerifications();

  return (
    <div className="space-y-6">
      <StudentVerificationHeader />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xs overflow-hidden">
        <StudentVerificationFilters
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          pendingCount={pendingProfiles.length}
        />

        <StudentVerificationTable
          loading={loading}
          profilesData={filteredProfiles}
          onOpenDetails={(profile) => {
            setSelectedProfile(profile);
            setShowDetailsModal(true);
          }}
        />
      </div>

      <StudentVerificationDetailsModal
        isOpen={showDetailsModal}
        selectedProfile={selectedProfile}
        onClose={() => setShowDetailsModal(false)}
        onSubmit={handleVerifySubmit}
        verifyPending={verifyPending}
      />
    </div>
  );
}
