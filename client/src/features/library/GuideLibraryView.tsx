import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api, Chapter, Section, Subject } from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import {
  BookOpen,
  ChevronRight,
  Eye,
  FileEdit,
  CheckCircle2,
  Clock,
  Sparkles,
  Plus,
  Users,
  Search,
  Filter,
  Layers,
  ArrowRight
} from 'lucide-react';

interface GuideLibraryViewProps {
  onNavigateToSection: (sectionId: string, mode: 'edit' | 'read') => void;
}

export const GuideLibraryView: React.FC<GuideLibraryViewProps> = ({ onNavigateToSection }) => {
  const { user } = useAuth();
  const isActive = user?.accountStatus === 'active';

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [chapterDetails, setChapterDetails] = useState<{ chapter: Chapter; sections: Section[] } | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadingChapter, setLoadingChapter] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');

  // Quick add section modal state
  const [quickSectionModal, setQuickSectionModal] = useState(false);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickSlug, setQuickSlug] = useState('');
  const [quickType, setQuickType] = useState('worked_examples');
  const [creatingSection, setCreatingSection] = useState(false);

  useEffect(() => {
    const loadSubjectsAndChapters = async () => {
      setLoading(true);
      try {
        const subsRes = await api.getSubjects();
        setSubjects(subsRes.subjects);

        if (subsRes.subjects.length > 0) {
          const sub = subsRes.subjects[0];
          setSelectedSubject(sub);

          const chapsRes = await api.getChapters(sub._id);
          setChapters(chapsRes.chapters);

          if (chapsRes.chapters.length > 0) {
            setSelectedChapterId(chapsRes.chapters[0]._id);
          }
        }
      } catch (err) {
        console.error('[GuideLibrary] Failed to load:', err);
      } finally {
        setLoading(false);
      }
    };

    loadSubjectsAndChapters();
  }, []);

  useEffect(() => {
    if (!selectedChapterId) return;

    const loadChapterDetails = async () => {
      setLoadingChapter(true);
      try {
        const res = await api.getChapterById(selectedChapterId);
        setChapterDetails(res);
      } catch (err) {
        console.error('[GuideLibrary] Failed to load chapter details:', err);
      } finally {
        setLoadingChapter(false);
      }
    };

    loadChapterDetails();
  }, [selectedChapterId]);

  const handleCreateQuickSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle || !quickSlug || !selectedChapterId) return;
    setCreatingSection(true);
    try {
      await api.createSection({
        chapterId: selectedChapterId,
        title: quickTitle.trim(),
        slug: quickSlug.trim(),
        sectionType: quickType,
        order: (chapterDetails?.sections.length || 0) + 1
      });
      setQuickSectionModal(false);
      setQuickTitle('');
      setQuickSlug('');
      // Reload chapter details
      const res = await api.getChapterById(selectedChapterId);
      setChapterDetails(res);
    } catch (err: any) {
      alert(`Error adding section: ${err.message}`);
    } finally {
      setCreatingSection(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-500">Loading guide library...</p>
        </div>
      </div>
    );
  }

  if (chapters.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 max-w-lg mx-auto mt-12 shadow-sm">
        <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-4" />
        <h2 className="font-display font-bold text-xl text-slate-900">Curriculum Not Yet Seeded</h2>
        <p className="text-xs text-slate-500 mt-2">
          The Grade 10 Mathematics guidebook has not been initialized. Please ask an administrator to seed the curriculum skeleton from the Dashboard.
        </p>
      </div>
    );
  }

  // Filter sections by search and type
  const rawSections = chapterDetails?.sections || [];
  const filteredSections = rawSections.filter((sec) => {
    const matchesSearch =
      sec.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sec.sectionType.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType =
      selectedTypeFilter === 'all' || sec.sectionType === selectedTypeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="bg-brand-50 text-brand-700 text-xs px-2.5 py-0.5 rounded-full font-bold border border-brand-200/80">
              {selectedSubject?.grade} • {selectedSubject?.name}
            </span>
            <span className="text-slate-300 text-xs hidden sm:inline">•</span>
            <span className="text-xs text-slate-500 font-medium">State Curriculum Framework</span>
          </div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-tight">Curriculum Library</h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Common Collaboration Model — Any active registered volunteer can create, edit, and contribute to chapters and sections across the guide without assignment gates.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <span className="text-xs text-slate-400 font-medium">Academic Year:</span>
          <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-3 py-1.5 rounded-xl border border-slate-200">
            {selectedSubject?.academicYear || '2026-2027'}
          </span>
        </div>
      </div>

      {/* Main Grid: Chapter Navigation & Section Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Chapters Navigation List */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden sticky top-20">
          <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-sm text-slate-800">Curriculum Chapters</h3>
              <p className="text-[11px] text-slate-400">Select chapter to browse sections</p>
            </div>
            <span className="text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full border border-brand-200">
              {chapters.length} Chapters
            </span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[720px] overflow-y-auto">
            {chapters.map((chap) => {
              const isSelected = chap._id === selectedChapterId;
              const approvedCount = chap.stats?.approvedSections || 0;
              const inReviewCount = chap.stats?.inReviewSections || 0;
              const total = chap.stats?.totalSections || 14;
              const percent = Math.round((approvedCount / (total || 1)) * 100);

              return (
                <button
                  key={chap._id}
                  onClick={() => setSelectedChapterId(chap._id)}
                  className={`w-full text-left p-4 transition-all flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-brand-50/80 text-brand-900 border-l-4 border-brand-600 font-semibold'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                      {chap.isCourseLevel ? 'Framework' : `Chapter ${chap.order}`}
                    </span>
                    <p className="text-xs font-semibold text-slate-800 truncate">{chap.title}</p>
                    
                    {/* Chapter mini-progress bar */}
                    <div className="mt-2 space-y-1">
                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden flex">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all"
                          style={{ width: `${percent}%` }}
                        />
                        <div
                          className="bg-amber-400 h-full rounded-full transition-all"
                          style={{ width: `${Math.round((inReviewCount / (total || 1)) * 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium">
                        <span>{approvedCount}/{total} approved</span>
                        <span>{percent}%</span>
                      </div>
                    </div>
                  </div>

                  <ChevronRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isSelected ? 'text-brand-600 translate-x-1' : 'text-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Chapter Sections */}
        <div className="lg:col-span-8 space-y-4">
          {loadingChapter || !chapterDetails ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center min-h-[400px] flex items-center justify-center">
              <div className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs text-slate-500">Loading chapter sections...</span>
              </div>
            </div>
          ) : (
            <>
              {/* Chapter Header Card with Search & Filter */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
                      {chapterDetails.chapter.isCourseLevel ? 'Curriculum Framework' : `Chapter ${chapterDetails.chapter.order}`}
                    </span>
                    <h2 className="font-display font-bold text-xl text-slate-900 mt-0.5">
                      {chapterDetails.chapter.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {chapterDetails.sections.length} pedagogical sections • Open for collaborative drafting
                    </p>
                  </div>

                  <button
                    onClick={() => setQuickSectionModal(true)}
                    className="px-3.5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all flex items-center gap-1.5 shrink-0 self-start sm:self-auto active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Section</span>
                  </button>
                </div>

                {/* Search Bar & Type Filter Pills */}
                <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search sections in this chapter..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>

                  {/* Section Type Filter Pills */}
                  <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
                    {[
                      { key: 'all', label: 'All' },
                      { key: 'worked_examples', label: 'Worked Examples' },
                      { key: 'real_life_applications', label: 'Applications' },
                      { key: 'cheat_sheet', label: 'Cheat Sheet' }
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setSelectedTypeFilter(tab.key)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap ${
                          selectedTypeFilter === tab.key
                            ? 'bg-slate-900 text-white shadow-2xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sections List */}
              <div className="space-y-3">
                {filteredSections.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 border border-slate-200/90 text-center shadow-2xs">
                    <p className="text-xs text-slate-400">
                      No sections match your search or filter. Try clearing the filter above.
                    </p>
                  </div>
                ) : (
                  filteredSections.map((section, idx) => {
                    const contrib = section.contribution;
                    const hasApproved = contrib?.hasApprovedRevision;
                    const workflowStatus = contrib?.workflowStatus || 'draft';
                    const isLocked = workflowStatus === 'submitted' || workflowStatus === 'in_review';

                    return (
                      <div
                        key={section._id}
                        className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 hover:shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                      >
                        <div className="space-y-1.5 max-w-xl">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-bold text-slate-400">
                              Section {idx + 1}
                            </span>
                            {contrib && (
                              <StatusBadge status={workflowStatus} size="sm" />
                            )}
                            {hasApproved && (
                              <span className="bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Approved
                              </span>
                            )}
                            <span className="text-[10px] text-slate-500 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md font-medium capitalize">
                              {section.sectionType.replace(/_/g, ' ')}
                            </span>
                          </div>

                          <h4 className="font-semibold text-slate-900 text-sm group-hover:text-brand-600 transition-colors">
                            {section.title}
                          </h4>

                          {contrib?.author && (
                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                              <span className="text-[11px] font-medium text-slate-400">Contributor:</span>
                              <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md text-xs font-medium">
                                {contrib.author.name}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                          {/* If approved content is available, any active registered volunteer can read it */}
                          {hasApproved && (
                            <button
                              onClick={() => onNavigateToSection(section._id, 'read')}
                              className="w-full sm:w-auto justify-center px-3.5 py-2 sm:py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Read Approved</span>
                            </button>
                          )}

                          {/* Common Collaboration: Every active registered user can edit drafts */}
                          {isActive && !isLocked && (
                            <button
                              onClick={() => onNavigateToSection(section._id, 'edit')}
                              className={`w-full sm:w-auto justify-center px-4 py-2 sm:py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all flex items-center gap-1.5 active:scale-95 ${
                                !hasApproved ? 'col-span-2 sm:col-span-1' : ''
                              }`}
                            >
                              <FileEdit className="w-3.5 h-3.5" />
                              <span>{contrib ? 'Edit Section' : 'Start Draft'}</span>
                            </button>
                          )}

                          {isLocked && (
                            <span
                              title="This section draft is currently frozen under administrator review."
                              className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl cursor-default font-medium"
                            >
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span>Under Review</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Quick Section Creation Modal */}
      {quickSectionModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-fadeIn">
            <h3 className="font-display font-bold text-lg text-slate-900">Add Section to Chapter</h3>
            <form onSubmit={handleCreateQuickSection} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Section Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Worked Examples & Shortcut Tricks"
                  value={quickTitle}
                  onChange={(e) => {
                    setQuickTitle(e.target.value);
                    if (!quickSlug) {
                      setQuickSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-|-$/g, '')
                      );
                    }
                  }}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Section Slug</label>
                <input
                  type="text"
                  required
                  value={quickSlug}
                  onChange={(e) => setQuickSlug(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pedagogical Template Type</label>
                <select
                  value={quickType}
                  onChange={(e) => setQuickType(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                >
                  <option value="worked_examples">Worked Examples</option>
                  <option value="real_life_applications">Real-life Applications</option>
                  <option value="visual_shortcuts">Visual Shortcuts</option>
                  <option value="cheat_sheet">Formula Cheat Sheet</option>
                  <option value="question_classification">Question Classification</option>
                  <option value="remedial_support">Remedial Support</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickSectionModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingSection}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold shadow-xs"
                >
                  {creatingSection ? 'Creating...' : 'Create Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
