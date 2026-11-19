import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api, Chapter, Contribution, Subject } from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  ArrowRight,
  FileEdit,
  FileText,
  Users,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Printer,
  CheckSquare,
  Sparkles,
  Inbox
} from 'lucide-react';

interface DashboardViewProps {
  onNavigateToSection: (sectionId: string, mode: 'edit' | 'read') => void;
  onNavigateTab: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateToSection, onNavigateTab }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [myContributions, setMyContributions] = useState<Contribution[]>([]);
  const [reviewQueue, setReviewQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [seedSuccess, setSeedSuccess] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const requests: Promise<any>[] = [
        api.getSubjects(),
        api.getMyContributions().catch(() => ({ contributions: [] }))
      ];

      if (isAdmin) {
        requests.push(api.getReviewQueue().catch(() => ({ queue: [] })));
      }

      const [subsRes, contribsRes, queueRes] = await Promise.all(requests);

      setSubjects(subsRes.subjects);
      setMyContributions(contribsRes.contributions || []);

      if (queueRes) {
        setReviewQueue(queueRes.queue || []);
      }

      if (subsRes.subjects.length > 0) {
        const chapsRes = await api.getChapters(subsRes.subjects[0]._id);
        setChapters(chapsRes.chapters);
      }
    } catch (err) {
      console.error('[Dashboard] Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isAdmin]);

  const handleSeedPilot = async () => {
    setSeeding(true);
    try {
      const res = await api.seedGrade10Pilot();
      setSeedSuccess(res.message);
      await loadData();
    } catch (err: any) {
      alert(`Seeding failed: ${err.message}`);
    } finally {
      setSeeding(false);
    }
  };

  // Compute stats
  const totalSections = chapters.reduce((acc, c) => acc + (c.stats?.totalSections || 0), 0) || 112;
  const approvedSections = chapters.reduce((acc, c) => acc + (c.stats?.approvedSections || 0), 0);
  const inReviewSections = isAdmin
    ? reviewQueue.length
    : chapters.reduce((acc, c) => acc + (c.stats?.inReviewSections || 0), 0);
  const overallPercent = totalSections > 0 ? Math.round((approvedSections / totalSections) * 100) : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-500">Loading collaborative curriculum workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      
      {/* =========================================================================
          CALM, PURPOSEFUL PAGE HEADER
          No redundant duplicate buttons (since navbar is right above).
          Clean educational typography and context.
         ========================================================================= */}
      <div className="pb-1 border-b border-slate-200/60">
        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 bg-brand-50 text-brand-700 text-xs px-2.5 py-0.5 rounded-full font-bold border border-brand-200/80">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
            {isAdmin ? 'Editorial Operations' : 'Volunteer Workspace'}
          </span>
          <span className="text-slate-300 text-xs">•</span>
          <span className="text-xs font-semibold text-slate-500">
            Grade 10 Mathematics — Teaching Guidebook
          </span>
        </div>

        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          {isAdmin ? 'Curriculum Editorial & Triage Hub' : `Welcome, ${user?.name}`}
        </h1>

        <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
          {isAdmin
            ? 'Verify volunteer-submitted teaching blueprints, inspect snapshot revisions, and coordinate official guidebook editions.'
            : 'Collaborate on teaching blueprints, worked examples, visual shortcuts, and model answers across Grade 10 chapters.'}
        </p>
      </div>

      {/* Admin Quick Seeder Banner */}
      {isAdmin && chapters.length === 0 && (
        <div className="bg-gradient-to-r from-indigo-50 to-brand-50 border-2 border-dashed border-indigo-200 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-slate-900">Seed Grade 10 Mathematics Skeleton</h3>
              <p className="text-sm text-slate-600 mt-1 max-w-xl">
                Initialize the standard Grade 10 curriculum with 8 core chapters (Relations, Algebra, Geometry,
                Trigonometry, etc.) and complete section templates (Real-life applications, Question classifications,
                Cheat sheets).
              </p>
            </div>
          </div>
          <button
            onClick={handleSeedPilot}
            disabled={seeding}
            className="px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center gap-2 shrink-0 disabled:opacity-50"
          >
            {seeding ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Seeding Curriculum...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Seed Pilot Now
              </>
            )}
          </button>
        </div>
      )}

      {seedSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span>{seedSuccess}</span>
        </div>
      )}

      {/* =========================================================================
          SLEEK KPI TILES (De-cluttered, purposeful metrics)
         ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Metric 1: Pending Verification (Admin) vs My Active Drafts (Volunteer) */}
        {isAdmin ? (
          <div
            onClick={() => onNavigateTab('reviews')}
            role="button"
            tabIndex={0}
            className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-amber-300 hover:-translate-y-0.5 transition-all cursor-pointer group select-none"
          >
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-amber-600 transition-colors truncate">
                Pending Review
              </span>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 group-hover:scale-110 transition-transform relative shrink-0">
                <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                {reviewQueue.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-amber-500 rounded-full animate-ping" />
                )}
              </div>
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-amber-700 tracking-tight">
              {reviewQueue.length}
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1 font-medium truncate">
              {reviewQueue.length > 0 ? `${reviewQueue.length} awaiting review` : 'Queue clear'}
            </p>
          </div>
        ) : (
          <div
            onClick={() => onNavigateTab('contributions')}
            role="button"
            tabIndex={0}
            className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-brand-300 hover:-translate-y-0.5 transition-all cursor-pointer group select-none"
          >
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-brand-600 transition-colors truncate">
                My Drafts
              </span>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 group-hover:scale-110 transition-transform shrink-0">
                <FileEdit className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
            </div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-brand-700 tracking-tight">
              {myContributions.length}
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-1 font-medium truncate">
              Active contributions
            </p>
          </div>
        )}

        {/* Metric 2: Approved Sections */}
        <div
          onClick={() => onNavigateTab('library')}
          role="button"
          tabIndex={0}
          className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-emerald-300 hover:-translate-y-0.5 transition-all cursor-pointer group select-none"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-emerald-600 transition-colors truncate">
              Approved
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <span className="font-display text-2xl sm:text-3xl font-bold text-emerald-700 tracking-tight">
              {approvedSections}
            </span>
            <span className="text-[10px] sm:text-xs font-semibold text-emerald-600 bg-emerald-50 px-1.5 sm:px-2 py-0.5 rounded-full border border-emerald-200/80">
              {overallPercent}%
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-400 mt-1 font-medium truncate">
            {approvedSections}/{totalSections} published
          </p>
        </div>

        {/* Metric 3: Chapters Coverage */}
        <div
          onClick={() => onNavigateTab('library')}
          role="button"
          tabIndex={0}
          className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-indigo-300 hover:-translate-y-0.5 transition-all cursor-pointer group select-none"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-indigo-600 transition-colors truncate">
              Chapters
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform shrink-0">
              <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {chapters.length}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-400 mt-1 font-medium truncate">
            Grade 10 Math standard
          </p>
        </div>

        {/* Metric 4: Publishing Readiness */}
        <div
          onClick={() => onNavigateTab(isAdmin ? 'publishing' : 'library')}
          role="button"
          tabIndex={0}
          className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-purple-300 hover:-translate-y-0.5 transition-all cursor-pointer group select-none"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-purple-600 transition-colors truncate">
              {isAdmin ? 'Publishing' : 'Guide'}
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 group-hover:scale-110 transition-transform shrink-0">
              <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-purple-700 tracking-tight">
            {overallPercent}%
          </div>
          <p className="text-[11px] sm:text-xs text-slate-400 mt-1 font-medium truncate">
            {isAdmin ? 'Readiness status' : 'Guide coverage'}
          </p>
        </div>
      </div>

      {/* =========================================================================
          TWO-COLUMN MAIN SECTION
          - Admin: Review Queue Triage (pure editorial, zero personal drafts clutter)
          - Volunteer: My Active Drafting Workspace
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (2/3 width) */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900">
                {isAdmin ? 'Review Queue Triage' : 'My Workspace'}
              </h2>
              <p className="text-xs text-slate-500">
                {isAdmin
                  ? 'Volunteer section snapshots awaiting administrator approval or feedback'
                  : 'Sections you are actively drafting or collaborating on'}
              </p>
            </div>

            {isAdmin ? (
              <button
                onClick={() => onNavigateTab('reviews')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 hover:underline"
              >
                View full queue ({reviewQueue.length}) <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={() => onNavigateTab('contributions')}
                className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1 hover:underline"
              >
                View all ({myContributions.length}) <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* ADMIN: STRICT REVIEW QUEUE TRIAGE (No personal drafts) */}
          {isAdmin ? (
            <div>
              {reviewQueue.length === 0 ? (
                <div className="bg-white rounded-2xl p-10 border border-slate-200/90 text-center shadow-2xs">
                  <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-emerald-100">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold text-slate-800 text-sm">Review Queue Clear</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                    Zero submissions waiting. All volunteer drafts have been verified and processed. You can now compile official editions in the Publishing Centre.
                  </p>
                  <button
                    onClick={() => onNavigateTab('publishing')}
                    className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 shadow-xs transition-all inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Open Publishing Centre</span>
                  </button>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs divide-y divide-slate-100 overflow-hidden">
                  {reviewQueue.slice(0, 6).map((item) => {
                    const section = item.sectionId as any;
                    const chapter = section?.chapterId as any;
                    const author = item.authorId;
                    const revision = item.currentDraftRevision;

                    return (
                      <div
                        key={item._id}
                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/80 transition-all group"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                            <Clock className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <StatusBadge status={item.workflowStatus} size="sm" />
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                                v{revision?.version || 1}.0 Snapshot
                              </span>
                              {section?.sectionType && (
                                <span className="text-[10px] font-semibold text-slate-500 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md capitalize">
                                  {section.sectionType.replace(/_/g, ' ')}
                                </span>
                              )}
                            </div>

                            <h4 className="font-semibold text-slate-900 text-sm mt-1.5 truncate group-hover:text-indigo-600 transition-colors">
                              {section?.title || 'Section Title'}
                            </h4>

                            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-slate-700">
                                {chapter?.isCourseLevel ? 'Curriculum Framework' : chapter?.title || 'Chapter Topic'}
                              </span>
                              <span className="text-slate-300">•</span>
                              <span className="text-slate-500">
                                Submitted by <strong className="text-slate-700">{author?.name || 'Volunteer'}</strong>
                                {author?.centreId ? ` (${author.centreId})` : ''}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <button
                            onClick={() => onNavigateTab('reviews')}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5 active:scale-95"
                          >
                            <span>Inspect & Verify</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* VOLUNTEER VIEW: MY PERSONAL WORKSPACE */
            <div>
              {myContributions.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 border border-slate-200/90 text-center shadow-2xs">
                  <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-slate-400">
                    <FileEdit className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold text-slate-800 text-sm">No Active Drafts Yet</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                    Under the Common Collaboration Model, any registered volunteer can pick any chapter or section and begin contributing immediately.
                  </p>
                  <button
                    onClick={() => onNavigateTab('library')}
                    className="mt-4 px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-500 shadow-md shadow-brand-500/20 transition-all inline-flex items-center gap-1.5"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Browse Guide Library</span>
                  </button>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs divide-y divide-slate-100 overflow-hidden">
                  {myContributions.slice(0, 5).map((contrib) => {
                    const section = contrib.sectionId as any;
                    const sectionId = section?._id || contrib.sectionId;
                    const chapter = section?.chapterId as any;
                    const isLocked = contrib.workflowStatus === 'submitted' || contrib.workflowStatus === 'in_review';

                    return (
                      <div
                        key={contrib._id}
                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/80 transition-all group"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200/80 flex items-center justify-center text-brand-600 shrink-0 mt-0.5 group-hover:scale-105 transition-transform">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <StatusBadge status={contrib.workflowStatus} size="sm" />
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                                v{contrib.currentDraftRevision?.version || 1}.0
                              </span>
                              {section?.sectionType && (
                                <span className="text-[10px] font-semibold text-slate-500 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md capitalize">
                                  {section.sectionType.replace(/_/g, ' ')}
                                </span>
                              )}
                            </div>

                            <h4 className="font-semibold text-slate-900 text-sm mt-1.5 truncate group-hover:text-brand-600 transition-colors">
                              {section?.title || 'Section Topic'}
                            </h4>
                            
                            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                              <span className="font-medium text-slate-600">
                                {chapter?.isCourseLevel ? 'Curriculum Framework' : chapter?.title || 'Chapter Topic'}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {!isLocked ? (
                            <button
                              onClick={() => onNavigateToSection(sectionId, 'edit')}
                              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5 active:scale-95"
                            >
                              <span>Open Editor</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              onClick={() => onNavigateToSection(sectionId, 'read')}
                              className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 active:scale-95"
                            >
                              <span>Track Review</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column (1/3 width): Guidebook Progress Breakdown */}
        <div className="space-y-4">
          <div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900">Guidebook Progress</h2>
            <p className="text-xs text-slate-500">Approved section coverage by chapter</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            {chapters.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No chapters found. Please seed the pilot.</p>
            ) : (
              chapters.slice(0, 7).map((chap) => {
                const total = chap.stats?.totalSections || 14;
                const approved = chap.stats?.approvedSections || 0;
                const inReview = chap.stats?.inReviewSections || 0;
                const percent = Math.round((approved / (total || 1)) * 100);

                return (
                  <div key={chap._id} className="space-y-1 group">
                    <div className="flex items-baseline justify-between text-xs gap-2">
                      <div className="flex items-baseline gap-1.5 min-w-0">
                        <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 group-hover:bg-brand-50 group-hover:text-brand-700 transition-colors">
                          {chap.isCourseLevel ? 'Framework' : `Ch ${chap.order}`}
                        </span>
                        <span className="font-semibold text-slate-800 leading-snug" title={chap.title}>
                          {chap.title}
                        </span>
                      </div>
                      <span className="text-slate-500 font-medium shrink-0 text-[11px]">
                        {approved}/{total}
                      </span>
                    </div>

                    {/* Multi-segment progress bar */}
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex">
                      <div
                        className="bg-emerald-500 h-full transition-all duration-500"
                        style={{ width: `${percent}%` }}
                        title={`${approved} sections approved`}
                      />
                      <div
                        className="bg-amber-400 h-full transition-all duration-500"
                        style={{ width: `${Math.round((inReview / (total || 1)) * 100)}%` }}
                        title={`${inReview} sections in review`}
                      />
                    </div>
                  </div>
                );
              })
            )}

            <button
              onClick={() => onNavigateTab('library')}
              className="w-full py-2.5 text-center text-xs font-semibold text-brand-600 hover:text-brand-700 hover:bg-brand-50 rounded-xl transition-all border border-brand-100"
            >
              Explore all {chapters.length} chapters & sections →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
