import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { AuthModal } from './features/auth/AuthModal';
import { DashboardView } from './features/dashboard/DashboardView';
import { GuideLibraryView } from './features/library/GuideLibraryView';
import { MyContributionsView } from './features/contributions/MyContributionsView';
import { SectionEditorView } from './features/editor/SectionEditorView';
import { ApprovedReaderView } from './features/reader/ApprovedReaderView';
import { ReviewQueueView } from './features/reviews/ReviewQueueView';
import { CurriculumManagerView } from './features/curriculum/CurriculumManagerView';
import { UserManagementView } from './features/users/UserManagementView';
import { PublishingCentreView } from './features/publishing/PublishingCentreView';
import { api } from './services/api';

export const App: React.FC = () => {
  const { user, loading } = useAuth();

  const [currentTab, setCurrentTab] = useState<
    'dashboard' | 'library' | 'contributions' | 'curriculum' | 'reviews' | 'users' | 'publishing' | 'editor' | 'reader'
  >('dashboard');
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [pendingReviewCount, setPendingReviewCount] = useState(0);

  // Poll or check pending review queue count for admins
  useEffect(() => {
    if (user?.role === 'admin') {
      api.getReviewQueue()
        .then((res) => setPendingReviewCount(res.queue?.length || 0))
        .catch(() => {});
    }
  }, [user, currentTab]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm font-medium">Initializing Teach Guide Platform...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthModal />;
  }

  const handleNavigateToSection = (sectionId: string, mode: 'edit' | 'read') => {
    setActiveSectionId(sectionId);
    setCurrentTab(mode === 'edit' ? 'editor' : 'reader');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden w-full">
      <Navbar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          setActiveSectionId(null);
          setCurrentTab(tab as any);
        }}
        pendingReviewCount={pendingReviewCount}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-8 pb-10 min-w-0 overflow-x-hidden">
        {currentTab === 'dashboard' && (
          <DashboardView
            onNavigateToSection={handleNavigateToSection}
            onNavigateTab={(tab) => {
              setActiveSectionId(null);
              setCurrentTab(tab as any);
            }}
          />
        )}

        {currentTab === 'library' && (
          <GuideLibraryView onNavigateToSection={handleNavigateToSection} />
        )}

        {currentTab === 'contributions' && (
          <MyContributionsView
            onNavigateToSection={handleNavigateToSection}
            onNavigateTab={(tab) => {
              setActiveSectionId(null);
              setCurrentTab(tab as any);
            }}
          />
        )}

        {currentTab === 'curriculum' && <CurriculumManagerView />}

        {currentTab === 'editor' && activeSectionId && (
          <SectionEditorView
            sectionId={activeSectionId}
            onBack={() => setCurrentTab('library')}
          />
        )}

        {currentTab === 'reader' && activeSectionId && (
          <ApprovedReaderView
            sectionId={activeSectionId}
            onBack={() => setCurrentTab('library')}
            onEdit={() => handleNavigateToSection(activeSectionId, 'edit')}
          />
        )}

        {currentTab === 'reviews' && <ReviewQueueView />}

        {currentTab === 'users' && <UserManagementView />}

        {currentTab === 'publishing' && <PublishingCentreView />}
      </main>
    </div>
  );
};
