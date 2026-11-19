import React, { useEffect, useState, useRef } from 'react';
import { api, Contribution, Revision } from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import {
  CheckSquare,
  Eye,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Clock,
  User,
  Calendar,
  Layers,
  Sparkles,
  MessageSquare,
  Bookmark,
  FileText,
  ShieldCheck,
  Check,
  Loader2
} from 'lucide-react';
import katex from 'katex';

export const ReviewQueueView: React.FC = () => {
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Review modal state
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [comments, setComments] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearAutoCloseTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const loadQueue = async () => {
    setLoading(true);
    try {
      const res = await api.getReviewQueue();
      setQueue(res.queue || []);
    } catch (err) {
      console.error('[ReviewQueue] Error loading review queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
    return () => clearAutoCloseTimer();
  }, []);

  const handleOpenReview = (item: any) => {
    clearAutoCloseTimer();
    setSelectedItem(item);
    setComments('');
    setActionSuccess(null);
    setActionError(null);
  };

  const handleCloseReview = () => {
    clearAutoCloseTimer();
    setSelectedItem(null);
    setActionSuccess(null);
    setActionError(null);
  };

  const handleApprove = async () => {
    if (!selectedItem) return;
    if (!window.confirm('Are you sure you want to approve this revision as official teaching guide content?')) {
      return;
    }
    setActionLoading(true);
    setActionError(null);
    try {
      await api.approveContribution(selectedItem._id, comments || 'Approved for official teaching guide.');
      setActionSuccess('Contribution approved successfully!');
      clearAutoCloseTimer();
      timerRef.current = setTimeout(() => {
        handleCloseReview();
        loadQueue();
      }, 1000);
    } catch (err: any) {
      setActionError(err.message || 'Approval failed. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestChanges = async () => {
    if (!selectedItem) return;
    if (!comments.trim()) {
      setActionError('Please enter comments explaining what changes are needed.');
      return;
    }
    if (!window.confirm('Are you sure you want to request changes from the author?')) {
      return;
    }
    setActionLoading(true);
    setActionError(null);
    try {
      await api.requestChanges(selectedItem._id, comments.trim());
      setActionSuccess('Change request sent to volunteer!');
      clearAutoCloseTimer();
      timerRef.current = setTimeout(() => {
        handleCloseReview();
        loadQueue();
      }, 1000);
    } catch (err: any) {
      setActionError(err.message || 'Action failed. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedItem) return;
    if (!comments.trim()) {
      setActionError('Please provide a reason for rejection in the comments.');
      return;
    }
    if (!window.confirm('Are you sure you want to reject this contribution? This action will mark the submission as rejected.')) {
      return;
    }
    setActionLoading(true);
    setActionError(null);
    try {
      await api.rejectContribution(selectedItem._id, comments.trim());
      setActionSuccess('Contribution rejected.');
      clearAutoCloseTimer();
      timerRef.current = setTimeout(() => {
        handleCloseReview();
        loadQueue();
      }, 1000);
    } catch (err: any) {
      setActionError(err.message || 'Action failed. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Helper to render TipTap content nodes with KaTeX equations
  const renderTipTapNode = (node: any, idx: number) => {
    if (!node) return null;

    if (node.type === 'heading') {
      const level = node.attrs?.level || 2;
      const text = (node.content || []).map((c: any) => c.text || '').join('');
      if (level === 1) return <h2 key={idx} className="font-display font-bold text-xl text-slate-900 mt-4 mb-2">{text}</h2>;
      if (level === 2) return <h3 key={idx} className="font-display font-bold text-lg text-slate-900 mt-3 mb-1.5">{text}</h3>;
      return <h4 key={idx} className="font-display font-semibold text-base text-slate-800 mt-2.5 mb-1">{text}</h4>;
    }

    if (node.type === 'paragraph') {
      const runs = (node.content || []).map((c: any, i: number) => {
        let el = <span key={i}>{c.text || ''}</span>;
        if (c.marks?.some((m: any) => m.type === 'bold')) {
          el = <strong key={i} className="font-semibold text-slate-900">{el}</strong>;
        }
        if (c.marks?.some((m: any) => m.type === 'italic')) {
          el = <em key={i} className="italic text-slate-700">{el}</em>;
        }
        return el;
      });
      return <p key={idx} className="text-slate-700 leading-relaxed mb-3 text-sm">{runs}</p>;
    }

    if (node.type === 'bulletList') {
      return (
        <ul key={idx} className="list-disc pl-5 space-y-1 text-slate-700 mb-3 text-sm">
          {(node.content || []).map((li: any, i: number) => (
            <li key={i}>
              {(li.content || []).map((p: any) => (p.content || []).map((c: any) => c.text).join('')).join(' ')}
            </li>
          ))}
        </ul>
      );
    }

    if (node.type === 'orderedList') {
      return (
        <ol key={idx} className="list-decimal pl-5 space-y-1 text-slate-700 mb-3 text-sm">
          {(node.content || []).map((li: any, i: number) => (
            <li key={i}>
              {(li.content || []).map((p: any) => (p.content || []).map((c: any) => c.text).join('')).join(' ')}
            </li>
          ))}
        </ol>
      );
    }

    if (node.type === 'blockquote') {
      const text = (node.content || []).map((p: any) => (p.content || []).map((c: any) => c.text).join('')).join(' ');
      return (
        <blockquote key={idx} className="border-l-4 border-indigo-500 bg-indigo-50/50 p-3 rounded-r-xl italic text-slate-700 mb-3 text-sm">
          “{text}”
        </blockquote>
      );
    }

    if (node.type === 'image') {
      return (
        <div key={idx} className="my-4 text-center">
          <img
            src={node.attrs?.src}
            alt={node.attrs?.alt || 'Diagram'}
            className="max-w-md mx-auto h-auto rounded-xl shadow-xs border border-slate-200"
          />
          {node.attrs?.alt && (
            <p className="text-xs text-slate-500 mt-1.5 font-medium">{node.attrs.alt}</p>
          )}
        </div>
      );
    }

    if (node.type === 'math') {
      const latex = node.attrs?.latex || '';
      return (
        <div
          key={idx}
          className="my-3 p-3 bg-slate-50 border border-slate-200 rounded-xl overflow-x-auto text-center"
          dangerouslySetInnerHTML={{
            __html: katex.renderToString(latex, { throwOnError: false })
          }}
        />
      );
    }

    return null;
  };

  const currentRevision = selectedItem?.submittedRevision || selectedItem?.currentDraftRevision;
  const contentNodes = currentRevision?.contentJson?.content || [];

  return (
    <div className="space-y-6 pb-16">
      
      {/* Header */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 text-xs px-2.5 py-0.5 rounded-full font-bold border border-indigo-200/80">
              <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
              Central Editorial Triage
            </span>
            <span className="text-slate-300 text-xs hidden sm:inline">•</span>
            <span className="text-xs font-semibold text-slate-500">
              Curriculum Quality Standard
            </span>
          </div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-tight">Review Queue</h1>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Inspect volunteer-submitted snapshots. Approved content locks as canonical guidebook revisions; change requests unlock drafts for author revision.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
            {queue.length} Pending Verifications
          </span>
        </div>
      </div>

      {/* Queue Table */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/90 max-w-lg mx-auto shadow-2xs space-y-3">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <h2 className="font-display font-bold text-base text-slate-900">Loading Review Queue...</h2>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            Fetching pending volunteer submissions from the server...
          </p>
        </div>
      ) : queue.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/90 max-w-lg mx-auto shadow-2xs space-y-3">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto border border-emerald-100">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 className="font-display font-bold text-lg text-slate-900">Review Queue Clear!</h2>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            All submitted volunteer contributions have been reviewed. New submissions from volunteers across educational centres will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden divide-y divide-slate-100">
          {queue.map((item) => {
            const rev = item.currentDraftRevision;
            const author = item.authorId;
            const section = item.section || item.sectionId;
            const chapter = section?.chapterId || item.chapter;

            return (
              <div
                key={item._id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-all group"
              >
                <div className="space-y-1.5 max-w-xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {chapter?.title || 'Chapter'}
                    </span>
                    <StatusBadge status={item.workflowStatus} size="sm" />
                    <span className="text-[10px] bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded-md">
                      v{rev?.version || 1}.0 Snapshot
                    </span>
                  </div>

                  <h3 className="font-semibold text-slate-900 text-base group-hover:text-indigo-600 transition-colors">
                    {section?.title || 'Section Title'}
                  </h3>

                  <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      Authored by <strong className="text-slate-700">{author?.name || 'Volunteer'}</strong>
                      {author?.centreId ? ` (${author.centreId})` : ''}
                    </span>
                    {rev?.submittedAt && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        Submitted {new Date(rev.submittedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleOpenReview(item)}
                  className="w-full sm:w-auto justify-center px-4 py-2.5 sm:py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-all flex items-center gap-1.5 shrink-0 self-stretch sm:self-center active:scale-95"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Inspect & Review</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Review & Decision Inspection Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-fadeIn">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">
                  {(selectedItem.section?.chapterId?.title || selectedItem.chapter?.title || 'Chapter')} • Snapshot v{currentRevision?.version || 1}.0
                </span>
                <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900 mt-0.5">
                  {selectedItem.section?.title || selectedItem.sectionId?.title || 'Section Topic'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Authored by <strong className="text-slate-700">{selectedItem.authorId?.name}</strong>
                  {selectedItem.authorId?.centreId ? ` • Centre: ${selectedItem.authorId.centreId}` : ''}
                </p>
              </div>
              <button
                onClick={handleCloseReview}
                className="w-8 h-8 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center text-base font-bold transition-all shrink-0"
              >
                ✕
              </button>
            </div>

            {/* Modal Body: Rich Content Snapshot Inspection */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 sm:space-y-6 flex-1">
              {actionSuccess && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{actionSuccess}</span>
                </div>
              )}

              {actionError && (
                <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Frozen Content Snapshot (Immutable)</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">Read-only peer review</span>
                </div>

                <div className="p-4 sm:p-6 bg-slate-50/90 border border-slate-200 rounded-2xl min-h-[200px] space-y-2 overflow-x-hidden">
                  {contentNodes.length > 0 ? (
                    contentNodes.map((node: any, idx: number) => renderTipTapNode(node, idx))
                  ) : currentRevision?.plainTextIndex ? (
                    <p className="whitespace-pre-line text-slate-800 text-sm leading-relaxed">
                      {currentRevision.plainTextIndex}
                    </p>
                  ) : (
                    <p className="italic text-slate-400 text-xs text-center py-8">
                      No document blocks recorded in this snapshot.
                    </p>
                  )}
                </div>
              </div>

              {/* Reviewer Feedback Input & Quick Presets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Reviewer Comments & Feedback
                  </label>
                  <span className="text-[11px] text-slate-400">Recorded in immutable audit trail</span>
                </div>

                {/* Feedback Quick Presets */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-slate-400 font-medium">Quick presets:</span>
                  <button
                    type="button"
                    onClick={() => setComments('Approved for official teaching guide. Excellent alignment with curriculum standards.')}
                    className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200 transition-colors"
                  >
                    + Ready to approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setComments('Please review the worked solution steps and verify equation formatting with KaTeX.')}
                    className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200 transition-colors"
                  >
                    + Check solution steps
                  </button>
                  <button
                    type="button"
                    onClick={() => setComments('Please add a Thinking Corner or Progress Check question as per textbook pedagogical format.')}
                    className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200 transition-colors"
                  >
                    + Add Thinking Corner
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="State curriculum alignment notes or specific revision suggestions for the author..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>
            </div>

            {/* Modal Footer: Action Buttons */}
            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                onClick={handleCloseReview}
                className="w-full sm:w-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl order-last sm:order-first"
              >
                Close
              </button>

              <div className="grid grid-cols-1 sm:flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={handleReject}
                  disabled={actionLoading}
                  className="w-full sm:w-auto justify-center px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 active:scale-95"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>

                <button
                  onClick={handleRequestChanges}
                  disabled={actionLoading}
                  className="w-full sm:w-auto justify-center px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 active:scale-95"
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Request Changes</span>
                </button>

                <button
                  onClick={handleApprove}
                  disabled={actionLoading}
                  className="w-full sm:w-auto justify-center px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50 active:scale-95"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve Revision</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
