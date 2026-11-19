import React, { useEffect, useState } from 'react';
import { api, Chapter, Section, Subject } from '../../services/api';
import {
  Layers,
  Plus,
  BookOpen,
  CheckCircle2,
  Sparkles,
  FileText,
  AlertCircle,
  FolderPlus,
  FilePlus,
  Check
} from 'lucide-react';

export const CurriculumManagerView: React.FC = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [chapterModalOpen, setChapterModalOpen] = useState(false);
  const [sectionModalOpen, setSectionModalOpen] = useState(false);

  // New chapter form
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [newChapterSlug, setNewChapterSlug] = useState('');
  const [newChapterOrder, setNewChapterOrder] = useState<number>(1);

  // New section form
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionSlug, setNewSectionSlug] = useState('');
  const [newSectionType, setNewSectionType] = useState('worked_examples');
  const [newSectionOrder, setNewSectionOrder] = useState<number>(1);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const subsRes = await api.getSubjects();
      setSubjects(subsRes.subjects);

      if (subsRes.subjects.length > 0) {
        const subId = subsRes.subjects[0]._id;
        setSelectedSubjectId(subId);
        const chapsRes = await api.getChapters(subId);
        setChapters(chapsRes.chapters);

        if (chapsRes.chapters.length > 0) {
          const firstChapId = chapsRes.chapters[0]._id;
          setSelectedChapterId(firstChapId);
          const chapDetails = await api.getChapterById(firstChapId);
          setSections(chapDetails.sections);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load curriculum data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectChapter = async (chapId: string) => {
    setSelectedChapterId(chapId);
    try {
      const res = await api.getChapterById(chapId);
      setSections(res.sections);
    } catch (err: any) {
      console.error('Error fetching chapter sections:', err);
    }
  };

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjectId) {
      setError('Please select a subject first before creating a chapter.');
      return;
    }
    if (!newChapterTitle || !newChapterSlug) return;
    setSaving(true);
    setError(null);
    try {
      await api.createChapter({
        subjectId: selectedSubjectId,
        title: newChapterTitle.trim(),
        slug: newChapterSlug.trim(),
        order: Number(newChapterOrder)
      });
      setSuccessMsg(`Chapter "${newChapterTitle}" created successfully!`);
      setChapterModalOpen(false);
      setNewChapterTitle('');
      setNewChapterSlug('');
      // Reload chapters
      const chapsRes = await api.getChapters(selectedSubjectId);
      setChapters(chapsRes.chapters);
    } catch (err: any) {
      setError(err.message || 'Failed to create chapter.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSectionTitle || !newSectionSlug || !selectedChapterId) return;
    setSaving(true);
    setError(null);
    try {
      await api.createSection({
        chapterId: selectedChapterId,
        title: newSectionTitle.trim(),
        slug: newSectionSlug.trim(),
        sectionType: newSectionType,
        order: Number(newSectionOrder)
      });
      setSuccessMsg(`Section "${newSectionTitle}" added to chapter!`);
      setSectionModalOpen(false);
      setNewSectionTitle('');
      setNewSectionSlug('');
      // Reload sections
      const res = await api.getChapterById(selectedChapterId);
      setSections(res.sections);
    } catch (err: any) {
      setError(err.message || 'Failed to create section.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const selectedChapter = chapters.find((c) => c._id === selectedChapterId);

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-tight">Curriculum Builder</h1>
            <span className="bg-indigo-50 text-indigo-700 text-xs px-2.5 py-0.5 rounded-full font-bold border border-indigo-200">
              Open Collaboration
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            In our Common Collaboration Model, any active registered volunteer can create and manage chapters and sections across the Grade 10 Mathematics guide.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => {
              setNewChapterOrder(chapters.length);
              setChapterModalOpen(true);
            }}
            className="w-full sm:w-auto justify-center px-3 sm:px-4 py-2 sm:py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Add Chapter</span>
          </button>
          <button
            onClick={() => {
              setNewSectionOrder(sections.length + 1);
              setSectionModalOpen(true);
            }}
            disabled={!selectedChapterId}
            className="w-full sm:w-auto justify-center px-3 sm:px-4 py-2 sm:py-2.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
          >
            <FilePlus className="w-4 h-4" />
            <span>Add Section</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-800 font-bold">
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-600 hover:text-rose-800 font-bold">
            ×
          </button>
        </div>
      )}

      {/* Chapters & Sections Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Chapters list */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <span className="font-display font-bold text-xs text-slate-800 uppercase tracking-wider">Chapters</span>
            <span className="text-xs text-slate-500 font-semibold">{chapters.length} total</span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {chapters.map((chap) => {
              const isSelected = chap._id === selectedChapterId;
              return (
                <button
                  key={chap._id}
                  onClick={() => handleSelectChapter(chap._id)}
                  className={`w-full text-left p-3.5 sm:p-4 transition-all flex items-center justify-between gap-2 ${
                    isSelected ? 'bg-brand-50 text-brand-900 border-l-4 border-brand-600 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      {chap.isCourseLevel ? 'Framework' : `Chapter ${chap.order}`}
                    </span>
                    <p className="text-xs truncate font-medium">{chap.title}</p>
                    <span className="text-[10px] text-slate-400 font-mono block sm:hidden truncate mt-0.5">/{chap.slug}</span>
                  </div>
                  <span className="hidden sm:inline-block text-[11px] text-slate-400 font-mono shrink-0">/{chap.slug}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Chapter Sections */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-bold text-brand-600 uppercase tracking-wider">
                {selectedChapter?.isCourseLevel ? 'Framework' : `Chapter ${selectedChapter?.order}`}
              </span>
              <h2 className="font-display font-bold text-lg text-slate-900 mt-0.5">
                {selectedChapter?.title || 'Select a chapter'}
              </h2>
            </div>
            <button
              onClick={() => {
                setNewSectionOrder(sections.length + 1);
                setSectionModalOpen(true);
              }}
              className="px-3.5 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold rounded-lg border border-brand-200 transition-all flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Section</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {sections.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs">No sections configured in this chapter yet.</p>
                <p className="text-[11px] text-slate-400 mt-1">Click "Add Section" above to define a pedagogical section.</p>
              </div>
            ) : (
              sections.map((sec, idx) => (
                <div key={sec._id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group hover:bg-slate-50/50 px-2 rounded-xl transition-colors">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold text-slate-400 uppercase font-mono bg-slate-100 px-2 py-0.5 rounded-md">
                        Section #{sec.order || idx + 1}
                      </span>
                      <span className="text-[10px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md border border-indigo-200 capitalize">
                        {sec.sectionType.replace(/_/g, ' ')}
                      </span>
                      {sec.required && (
                        <span className="text-[9px] font-bold bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200">
                          Mandatory
                        </span>
                      )}
                    </div>
                    <h4 className="font-semibold text-slate-900 text-sm mt-1">{sec.title}</h4>
                    <span className="text-[11px] text-slate-400 font-mono">slug: /{sec.slug}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <span className="text-[11px] text-slate-400 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg font-medium">
                      Open Collaboration
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Chapter Modal */}
      {chapterModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900">Create New Chapter</h3>
            <form onSubmit={handleCreateChapter} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Chapter Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chapter 9: Practical Geometry"
                  value={newChapterTitle}
                  onChange={(e) => {
                    setNewChapterTitle(e.target.value);
                    if (!newChapterSlug) {
                      setNewChapterSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/(^-|-$)/g, '')
                      );
                    }
                  }}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Slug (URL friendly)</label>
                <input
                  type="text"
                  required
                  placeholder="practical-geometry"
                  value={newChapterSlug}
                  onChange={(e) => setNewChapterSlug(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Order / Chapter Number</label>
                <input
                  type="number"
                  min="0"
                  value={newChapterOrder}
                  onChange={(e) => setNewChapterOrder(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setChapterModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold bg-brand-600 hover:bg-brand-500 text-white rounded-xl shadow-xs transition-all disabled:opacity-50"
                >
                  {saving ? 'Creating...' : 'Create Chapter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Section Modal */}
      {sectionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900">Add Section to Chapter</h3>
            <form onSubmit={handleCreateSection} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Section Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Worked Examples & Shortcut Tricks"
                  value={newSectionTitle}
                  onChange={(e) => {
                    setNewSectionTitle(e.target.value);
                    if (!newSectionSlug) {
                      setNewSectionSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/(^-|-$)/g, '')
                      );
                    }
                  }}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Slug</label>
                <input
                  type="text"
                  required
                  placeholder="worked-examples-shortcuts"
                  value={newSectionSlug}
                  onChange={(e) => setNewSectionSlug(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Section Type</label>
                <select
                  value={newSectionType}
                  onChange={(e) => setNewSectionType(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                >
                  <option value="chapter_overview">Chapter Overview & Purpose</option>
                  <option value="detailed_teaching_guide">Detailed Teaching Guide</option>
                  <option value="worked_examples">Worked Examples</option>
                  <option value="concept_summary">Concept Summary & Formulas</option>
                  <option value="real_life_applications">Real-Life Applications</option>
                  <option value="activities_props">Activities & Visual Props</option>
                  <option value="important_questions">Important Questions & Solutions</option>
                  <option value="fast_thinking">Fast Thinking & Visual Shortcuts</option>
                  <option value="volunteer_cheat_sheet">Volunteer Cheat Sheet</option>
                  <option value="custom">Custom Content</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Order Index</label>
                <input
                  type="number"
                  min="1"
                  value={newSectionOrder}
                  onChange={(e) => setNewSectionOrder(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSectionModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold bg-brand-600 hover:bg-brand-500 text-white rounded-xl shadow-xs transition-all disabled:opacity-50"
                >
                  {saving ? 'Adding...' : 'Add Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
