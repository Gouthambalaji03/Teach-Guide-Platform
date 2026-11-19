import React, { useEffect, useState } from 'react';
import { api, Contribution } from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import {
  FileEdit,
  ArrowRight,
  BookOpen,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Layers,
  Users
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface MyContributionsViewProps {
  onNavigateToSection: (sectionId: string, mode: 'edit' | 'read') => void;
  onNavigateTab: (tab: string) => void;
}

export const MyContributionsView: React.FC<MyContributionsViewProps> = ({
  onNavigateToSection,
  onNavigateTab
}) => {
  const { user } = useAuth();
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'draft' | 'submitted' | 'changes_requested' | 'approved'>('all');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.getMyContributions();
        setContributions(res.contributions || []);
      } catch (err) {
        console.error('[MyContributions] Error:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-slate-500 font-medium">Loading your contributions...</span>
        </div>
      </div>
    );
  }

  const filteredContributions = contributions.filter((c) => {
    if (filter === 'all') return true;
    if (filter === 'submitted') return c.workflowStatus === 'submitted' || c.workflowStatus === 'in_review';
    return c.workflowStatus === filter;
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Header Banner */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-tight">
              My Collaborative Contributions
            </h1>
            <span className="bg-brand-50 text-brand-700 text-xs px-2.5 py-0.5 rounded-full font-bold border border-brand-200">
              {contributions.length} Active
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Sections you have authored or collaborated on across the Grade 10 Mathematics guide. In the Common Collaboration Model, any active registered volunteer can create, edit, and contribute without assignment gates.
          </p>
        </div>

        <button
          onClick={() => onNavigateTab('library')}
          className="w-full sm:w-auto justify-center px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-2 shrink-0 self-start sm:self-auto"
        >
          <BookOpen className="w-4 h-4" />
          <span>Browse All Sections</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { key: 'all', label: `All (${contributions.length})` },
          { key: 'draft', label: `Drafts (${contributions.filter((c) => c.workflowStatus === 'draft').length})` },
          {
            key: 'submitted',
            label: `In Review (${contributions.filter((c) => c.workflowStatus === 'submitted' || c.workflowStatus === 'in_review').length})`
          },
          {
            key: 'changes_requested',
            label: `Changes Requested (${contributions.filter((c) => c.workflowStatus === 'changes_requested').length})`
          },
          {
            key: 'approved',
            label: `Approved (${contributions.filter((c) => c.workflowStatus === 'approved').length})`
          }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key as any)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              filter === tab.key
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Contributions List */}
      {filteredContributions.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 max-w-lg mx-auto shadow-sm space-y-4">
          <div className="w-14 h-14 bg-brand-50 rounded-2xl flex items-center justify-center text-brand-600 mx-auto">
            <Sparkles className="w-7 h-7" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              {filter === 'all' ? 'No Contributions Yet' : `No ${filter.replace('_', ' ')} Contributions`}
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {filter === 'all'
                ? 'Under the Common Collaboration Model, you do not need an assignment! Pick any chapter in the Guide Library and click "Contribute / Edit" to start drafting.'
                : 'No sections currently match this status filter.'}
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('library')}
            className="px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all inline-flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            <span>Explore Guide Library</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredContributions.map((contrib) => {
            const section = contrib.sectionId as any;
            const sectionId = section?._id || contrib.sectionId;
            const chapter = section?.chapterId as any;
            const isAuthor = String(contrib.authorId?._id || contrib.authorId) === String(user?._id);
            const isCollaborator = contrib.collaboratorIds?.some(
              (c: any) => String(c?._id || c) === String(user?._id)
            );

            const isLocked = contrib.workflowStatus === 'submitted' || contrib.workflowStatus === 'in_review';

            return (
              <div
                key={contrib._id}
                className="bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={contrib.workflowStatus} />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      v{contrib.currentDraftRevision?.version || 1}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md inline-block mb-1">
                      {chapter?.isCourseLevel ? 'Curriculum Framework' : chapter?.title || 'Chapter Topic'}
                    </span>
                    <h3 className="font-display font-bold text-base text-slate-900 line-clamp-1">
                      {section?.title || 'Section Topic'}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-500 pt-1">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {isAuthor ? (
                        <strong className="text-slate-700 font-medium">Author</strong>
                      ) : isCollaborator ? (
                        <strong className="text-slate-700 font-medium">Collaborator</strong>
                      ) : (
                        <span>Contributor</span>
                      )}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      Updated {new Date(contrib.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  {contrib.workflowStatus === 'approved' && (
                    <button
                      onClick={() => onNavigateToSection(sectionId, 'read')}
                      className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-all inline-flex items-center gap-1.5"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Read Approved</span>
                    </button>
                  )}

                  {!isLocked ? (
                    <button
                      onClick={() => onNavigateToSection(sectionId, 'edit')}
                      className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all inline-flex items-center gap-1.5 ml-auto"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      <span>Continue Editing</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={() => onNavigateToSection(sectionId, 'read')}
                      className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold rounded-xl transition-all inline-flex items-center gap-1.5 ml-auto"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Under Review</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
