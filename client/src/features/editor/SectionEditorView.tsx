import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { api, Section, Contribution, Revision } from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Table as TableIcon,
  Image as ImageIcon,
  Sigma,
  Undo,
  Redo,
  Save,
  Send,
  History,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  RotateCcw,
  Sparkles,
  Lock,
  Plus,
  BookOpen,
  Eye,
  FileEdit,
  Lightbulb,
  HelpCircle,
  CheckSquare,
  FileCode,
  BookmarkCheck,
  ChevronDown
} from 'lucide-react';
import katex from 'katex';

interface SectionEditorViewProps {
  sectionId: string;
  onBack: () => void;
}

const TextbookImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      size: {
        default: 'medium',
        rendered: true,
        parseHTML: (element: HTMLElement) => element.getAttribute('data-size') || 'medium',
        renderHTML: (attributes: Record<string, any>) => {
          return {
            'data-size': attributes.size || 'medium',
          };
        },
      },
    };
  },
});

export const SectionEditorView: React.FC<SectionEditorViewProps> = ({ sectionId, onBack }) => {
  const [section, setSection] = useState<Section | null>(null);
  const [contribution, setContribution] = useState<Contribution | null>(null);
  const [canEdit, setCanEdit] = useState(false);
  const [baseVersion, setBaseVersion] = useState<number>(1);

  // Tab mode: 'editor' | 'preview'
  const [editorTab, setEditorTab] = useState<'editor' | 'preview'>('editor');
  const [tnBlocksMenuOpen, setTnBlocksMenuOpen] = useState(false);

  // Autosave status: 'idle' | 'saving' | 'saved' | 'unsaved' | 'conflict' | 'error'
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'unsaved' | 'conflict' | 'error'>('saved');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Dialogs
  const [conflictDialogOpen, setConflictDialogOpen] = useState(false);
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Math dialog
  const [mathModalOpen, setMathModalOpen] = useState(false);
  const [latexInput, setLatexInput] = useState('x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}');

  // Image upload input ref
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autosaveTimerRef = useRef<any>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] }
      }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      TextbookImage.configure({ inline: false, allowBase64: true }),
      Link.configure({ openOnClick: false }),
      Placeholder.configure({
        placeholder: 'Write structured teaching guidance, vernacular examples, or paste formatted content...'
      })
    ],
    content: '<p>Loading section content...</p>',
    onUpdate: () => {
      setSaveStatus('unsaved');
      // Trigger debounced autosave (2.5 seconds)
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = setTimeout(() => {
        handleSaveDraft();
      }, 2500);
    }
  });

  const loadSectionAndContribution = useCallback(async () => {
    try {
      const [secRes, contribRes] = await Promise.all([
        api.getSectionById(sectionId),
        api.getSectionContributions(sectionId)
      ]);

      setSection(secRes.section);
      setContribution(contribRes.contribution);
      setCanEdit(contribRes.canEdit);

      const draftRev = contribRes.contribution?.currentDraftRevision;
      if (draftRev) {
        setBaseVersion(draftRev.version);
        if (editor && draftRev.contentJson) {
          editor.commands.setContent(draftRev.contentJson);
        }
      }
      setSaveStatus('saved');
    } catch (err: any) {
      console.error('[Editor] Error loading:', err);
      setErrorMessage(err.message || 'Failed to load section contribution.');
    }
  }, [sectionId, editor]);

  useEffect(() => {
    loadSectionAndContribution();
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [loadSectionAndContribution]);

  const handleSaveDraft = async () => {
    if (!contribution || !editor) return;
    setSaveStatus('saving');
    setErrorMessage(null);

    try {
      const contentJson = editor.getJSON();
      const res = await api.updateDraft(contribution._id, {
        baseVersion,
        contentJson
      });

      setBaseVersion(res.revision.version);
      setSaveStatus('saved');
    } catch (err: any) {
      if (err.code === 'REVISION_CONFLICT') {
        setSaveStatus('conflict');
        setConflictDialogOpen(true);
      } else {
        setSaveStatus('error');
        setErrorMessage(err.message || 'Failed to save draft.');
      }
    }
  };

  const handleReloadLatest = async () => {
    setConflictDialogOpen(false);
    await loadSectionAndContribution();
  };

  const handleSubmitForReview = async () => {
    if (!contribution) return;
    setSubmitting(true);
    try {
      await handleSaveDraft();
      await api.submitForReview(contribution._id);
      setSubmitDialogOpen(false);
      await loadSectionAndContribution();
      alert('Your contribution was successfully submitted for admin review!');
    } catch (err: any) {
      alert(`Submission error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('altText', file.name);

    try {
      setSaveStatus('saving');
      const res = await api.uploadMedia(formData);
      const imageUrl = res.media.url;
      const imageAlt = res.media.altText || res.media.originalFilename || file.name;
      editor.chain().focus().setImage({ src: imageUrl, alt: imageAlt }).run();
      setSaveStatus('saved');
    } catch (err: any) {
      alert(`Image upload failed: ${err.message}`);
      setSaveStatus('error');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleInsertMath = () => {
    if (!editor || !latexInput.trim()) return;
    try {
      const renderedHtml = katex.renderToString(latexInput, { throwOnError: false });
      editor
        .chain()
        .focus()
        .insertContent(
          `<div class="equation-box" data-latex="${latexInput}"><p><strong>Math Formula:</strong></p><div>${renderedHtml}</div></div><p></p>`
        )
        .run();
      setMathModalOpen(false);
    } catch (err: any) {
      alert(`LaTeX syntax error: ${err.message}`);
    }
  };

  const handleInsertTNBlock = (type: 'thinking' | 'note' | 'progress' | 'example' | 'remember') => {
    if (!editor) return;
    setTnBlocksMenuOpen(false);
    let html = '';
    if (type === 'thinking') {
      html = `<div class="tn-callout-thinking"><p><strong>💡 சிந்தனைக் களம் (Thinking Corner)</strong></p><p>Is every relation a function? Give reasons or state an example where a relation fails to be a function.</p></div><p></p>`;
    } else if (type === 'note') {
      html = `<div class="tn-callout-note"><p><strong>📌 குறிப்பு (Note)</strong></p><p>All elements in the domain must map to a unique element in the co-domain for the relation to qualify as a function.</p></div><p></p>`;
    } else if (type === 'progress') {
      html = `<div class="tn-callout-progress"><p><strong>✅ முன்னேற்றச் சோதனை (Progress Check)</strong></p><p>1. If $n(A) = p$ and $n(B) = q$, what is the total number of relations from set $A$ to set $B$?</p><p>2. Can the cartesian product $A \\times B$ ever be an empty set?</p></div><p></p>`;
    } else if (type === 'example') {
      html = `<div class="tn-callout-example"><p><strong>📝 எடுத்துக்காட்டு (Worked Example 1.1)</strong></p><p><em>Problem:</em> If $A = \\{1, 3, 5\\}$ and $B = \\{2, 3\\}$, find $A \\times B$ and $B \\times A$.</p><p><strong>Solution:</strong></p><p>Given sets are $A = \\{1, 3, 5\\}$ and $B = \\{2, 3\\}$.</p><p>$A \\times B = \\{(1,2), (1,3), (3,2), (3,3), (5,2), (5,3)\\}$</p><p>$B \\times A = \\{(2,1), (2,3), (2,5), (3,1), (3,3), (3,5)\\}$</p><p><em>Conclusion:</em> Hence $A \\times B \\neq B \\times A$, though $n(A \\times B) = n(B \\times A) = 6$.</p></div><p></p>`;
    } else if (type === 'remember') {
      html = `<div class="tn-callout-remember"><p><strong>🎯 நினைவில் கொள்ள வேண்டியவை (Points to Remember)</strong></p><p>• The cartesian product $A \\times B$ is the set of all ordered pairs $(a, b)$ such that $a \\in A$ and $b \\in B$.</p><p>• A relation $R$ from $A$ to $B$ is a subset of $A \\times B$.</p><p>• If $n(A) = p$ and $n(B) = q$, then $n(A \\times B) = pq$.</p></div><p></p>`;
    }
    editor.chain().focus().insertContent(html).run();
  };

  const loadRevisionHistory = async () => {
    if (!contribution) return;
    try {
      const res = await api.getRevisionHistory(contribution._id);
      setRevisions(res.revisions);
      setHistoryDrawerOpen(true);
    } catch (err: any) {
      alert(`Could not load revision history: ${err.message}`);
    }
  };

  if (!section) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const isLocked = contribution?.workflowStatus === 'submitted' || contribution?.workflowStatus === 'in_review';

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Bar Navigation & Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 transition-all"
            title="Back to Guide Library"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-brand-600 uppercase tracking-wider">
                Section Editor
              </span>
              {contribution && <StatusBadge status={contribution.workflowStatus} size="sm" />}
            </div>
            <h1 className="font-display font-bold text-lg text-slate-900 mt-0.5">{section.title}</h1>
          </div>
        </div>

        {/* Save & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 justify-start sm:justify-end">
          {/* Autosave Status Indicator */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border bg-slate-50 border-slate-200">
            {saveStatus === 'saving' && (
              <>
                <span className="w-2.5 h-2.5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-slate-600">Saving...</span>
              </>
            )}
            {saveStatus === 'saved' && (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-slate-600">Saved (v{baseVersion})</span>
              </>
            )}
            {saveStatus === 'unsaved' && (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-amber-700">Unsaved changes</span>
              </>
            )}
            {saveStatus === 'conflict' && (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                <span className="text-rose-700 font-bold">Conflict</span>
              </>
            )}
            {saveStatus === 'error' && (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                <span className="text-rose-700">Save failed</span>
              </>
            )}
          </div>

          <button
            onClick={loadRevisionHistory}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all"
            title="View Revision History"
          >
            <History className="w-4 h-4" />
          </button>

          {canEdit && !isLocked && (
            <>
              <button
                onClick={handleSaveDraft}
                disabled={saveStatus === 'saving'}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save
              </button>

              <button
                onClick={() => setSubmitDialogOpen(true)}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl shadow-sm shadow-brand-500/25 transition-all flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" /> Submit for Review
              </button>
            </>
          )}

          {isLocked && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-medium">
              <Lock className="w-3.5 h-3.5" /> Locked under review
            </span>
          )}
        </div>
      </div>

      {/* Mode Switcher Tabs: Visual Editor vs Standard Textbook Preview */}
      <div className="flex items-center justify-between border-b border-slate-200 px-2 pt-2 bg-slate-50/80 rounded-t-2xl">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setEditorTab('editor')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
              editorTab === 'editor'
                ? 'border-brand-600 text-brand-700 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>Visual Editor</span>
          </button>
          <button
            type="button"
            onClick={() => setEditorTab('preview')}
            className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
              editorTab === 'preview'
                ? 'border-brand-600 text-brand-700 bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
            <span>Textbook Preview</span>
          </button>
        </div>

        <div className="text-[11px] text-slate-400 pr-3 hidden sm:block">
          {editorTab === 'editor' ? 'Collaborative Editing Mode' : 'Standard Textbook Layout'}
        </div>
      </div>

      {/* Editor Body or State Board Preview */}
      {editorTab === 'editor' ? (
        <div className="bg-white rounded-b-2xl border border-t-0 border-slate-200 shadow-sm overflow-hidden">
          {/* TipTap Toolbar */}
          {editor && canEdit && !isLocked && (
            <div className="flex items-center gap-1 p-2 border-b border-slate-200 bg-slate-50/70 overflow-x-auto no-scrollbar sm:flex-wrap">
              <button
                onClick={() => editor.chain().focus().toggleBold().run()}
                className={`p-1.5 rounded-lg text-sm transition-all ${
                  editor.isActive('bold') ? 'bg-brand-100 text-brand-700 font-bold' : 'text-slate-700 hover:bg-slate-200'
                }`}
                title="Bold (Ctrl+B)"
              >
                <Bold className="w-4 h-4" />
              </button>

              <button
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className={`p-1.5 rounded-lg text-sm transition-all ${
                  editor.isActive('italic') ? 'bg-brand-100 text-brand-700' : 'text-slate-700 hover:bg-slate-200'
                }`}
                title="Italic (Ctrl+I)"
              >
                <Italic className="w-4 h-4" />
              </button>

              <div className="h-4 w-px bg-slate-300 mx-1" />

              <button
                onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                className={`p-1.5 rounded-lg text-sm transition-all ${
                  editor.isActive('heading', { level: 1 }) ? 'bg-brand-100 text-brand-700' : 'text-slate-700 hover:bg-slate-200'
                }`}
                title="Heading 1"
              >
                <Heading1 className="w-4 h-4" />
              </button>

              <button
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                className={`p-1.5 rounded-lg text-sm transition-all ${
                  editor.isActive('heading', { level: 2 }) ? 'bg-brand-100 text-brand-700' : 'text-slate-700 hover:bg-slate-200'
                }`}
                title="Heading 2"
              >
                <Heading2 className="w-4 h-4" />
              </button>

              <button
                onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                className={`p-1.5 rounded-lg text-sm transition-all ${
                  editor.isActive('heading', { level: 3 }) ? 'bg-brand-100 text-brand-700' : 'text-slate-700 hover:bg-slate-200'
                }`}
                title="Heading 3"
              >
                <Heading3 className="w-4 h-4" />
              </button>

              <div className="h-4 w-px bg-slate-300 mx-1" />

              <button
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                className={`p-1.5 rounded-lg text-sm transition-all ${
                  editor.isActive('bulletList') ? 'bg-brand-100 text-brand-700' : 'text-slate-700 hover:bg-slate-200'
                }`}
                title="Bullet List"
              >
                <List className="w-4 h-4" />
              </button>

              <button
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                className={`p-1.5 rounded-lg text-sm transition-all ${
                  editor.isActive('orderedList') ? 'bg-brand-100 text-brand-700' : 'text-slate-700 hover:bg-slate-200'
                }`}
                title="Numbered List"
              >
                <ListOrdered className="w-4 h-4" />
              </button>

              <button
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                className={`p-1.5 rounded-lg text-sm transition-all ${
                  editor.isActive('blockquote') ? 'bg-brand-100 text-brand-700' : 'text-slate-700 hover:bg-slate-200'
                }`}
                title="Blockquote"
              >
                <Quote className="w-4 h-4" />
              </button>

              <div className="h-4 w-px bg-slate-300 mx-1" />

              {/* Table tool */}
              <button
                onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
                className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-200 text-sm transition-all flex items-center gap-1"
                title="Insert Table (3x3)"
              >
                <TableIcon className="w-4 h-4" />
              </button>

              {/* Math tool */}
              <button
                onClick={() => setMathModalOpen(true)}
                className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-200 text-sm transition-all flex items-center gap-1 font-semibold text-brand-700 bg-brand-50/80 border border-brand-200/60"
                title="Insert LaTeX Math Equation"
              >
                <Sigma className="w-4 h-4 text-brand-600" />
                <span className="text-xs">Math</span>
              </button>

              {/* Image upload & Size Presets */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`p-1.5 rounded-lg text-sm transition-all flex items-center gap-1 ${
                  editor.isActive('image') ? 'bg-indigo-100 text-indigo-700' : 'text-slate-700 hover:bg-slate-200'
                }`}
                title="Upload / Insert Diagram Image"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                className="hidden"
              />

              {/* Dynamic Image Size Selector when an image is focused/selected */}
              {editor.isActive('image') && (
                <div className="flex items-center gap-1 bg-indigo-50 border border-indigo-200/90 px-2 py-0.5 rounded-lg text-xs animate-fadeIn">
                  <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider mr-0.5">Fig Size:</span>
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().updateAttributes('image', { size: 'small' }).run()}
                    className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-all ${
                      editor.getAttributes('image').size === 'small'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-indigo-700 hover:bg-indigo-100'
                    }`}
                    title="Small (260px - e.g. single formula or shape)"
                  >
                    Small
                  </button>
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().updateAttributes('image', { size: 'medium' }).run()}
                    className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-all ${
                      (editor.getAttributes('image').size || 'medium') === 'medium'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-indigo-700 hover:bg-indigo-100'
                    }`}
                    title="Medium (460px - Standard Textbook Figure)"
                  >
                    Medium
                  </button>
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().updateAttributes('image', { size: 'large' }).run()}
                    className={`px-1.5 py-0.5 rounded text-[11px] font-semibold transition-all ${
                      editor.getAttributes('image').size === 'large'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-indigo-700 hover:bg-indigo-100'
                    }`}
                    title="Large (680px - Wide curriculum flowchart/chart)"
                  >
                    Large
                  </button>
                </div>
              )}

              <div className="h-4 w-px bg-slate-300 mx-1" />

              {/* Pedagogical Callout Block Inserter */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setTnBlocksMenuOpen(!tnBlocksMenuOpen)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-all flex items-center gap-1.5 shadow-2xs"
                  title="Insert pedagogical section callout block"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>+ Callout</span>
                  <ChevronDown className="w-3 h-3 text-emerald-600" />
                </button>

                {tnBlocksMenuOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-40 divide-y divide-slate-100 animate-fadeIn">
                    <button
                      type="button"
                      onClick={() => handleInsertTNBlock('thinking')}
                      className="w-full px-3 py-2 text-left hover:bg-amber-50 flex items-start gap-2.5 transition-colors group"
                    >
                      <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-slate-800 group-hover:text-amber-800">Thinking Corner (சிந்தனைக் களம்)</div>
                        <div className="text-[10px] text-slate-500">Conceptual prompt & question</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInsertTNBlock('note')}
                      className="w-full px-3 py-2 text-left hover:bg-sky-50 flex items-start gap-2.5 transition-colors group"
                    >
                      <BookmarkCheck className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-slate-800 group-hover:text-sky-800">Note (குறிப்பு)</div>
                        <div className="text-[10px] text-slate-500">Key rule or teacher guideline</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInsertTNBlock('progress')}
                      className="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-start gap-2.5 transition-colors group"
                    >
                      <CheckSquare className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-slate-800 group-hover:text-emerald-800">Progress Check (முன்னேற்றம்)</div>
                        <div className="text-[10px] text-slate-500">Self-assessment test questions</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInsertTNBlock('example')}
                      className="w-full px-3 py-2 text-left hover:bg-indigo-50 flex items-start gap-2.5 transition-colors group"
                    >
                      <FileCode className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-slate-800 group-hover:text-indigo-800">Worked Example (எடுத்துக்காட்டு)</div>
                        <div className="text-[10px] text-slate-500">Step-by-step problem & solution</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInsertTNBlock('remember')}
                      className="w-full px-3 py-2 text-left hover:bg-rose-50 flex items-start gap-2.5 transition-colors group"
                    >
                      <Sparkles className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-slate-800 group-hover:text-rose-800">Points to Remember (நினைவில் வைக்க)</div>
                        <div className="text-[10px] text-slate-500">Chapter formula summary checklist</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              <div className="h-4 w-px bg-slate-300 mx-1" />

              <button
                onClick={() => editor.chain().focus().undo().run()}
                disabled={!editor.can().undo()}
                className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-200 disabled:opacity-30 text-sm transition-all"
                title="Undo (Ctrl+Z)"
              >
                <Undo className="w-4 h-4" />
              </button>

              <button
                onClick={() => editor.chain().focus().redo().run()}
                disabled={!editor.can().redo()}
                className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-200 disabled:opacity-30 text-sm transition-all"
                title="Redo (Ctrl+Y)"
              >
                <Redo className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Editor Body */}
          <div className="tiptap-editor p-2 min-h-[500px]">
            <EditorContent editor={editor} />
          </div>
        </div>
      ) : (
        /* Standard Educational Textbook Live Preview */
        <div className="bg-white rounded-b-2xl border border-t-0 border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
          {/* Official Running Header */}
          <div className="border-b-2 border-slate-900 pb-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              <span className="font-bold tracking-wider text-slate-900 uppercase">
                DEPARTMENT OF SCHOOL EDUCATION • OFFICIAL TEACHING GUIDE
              </span>
            </div>
            <div className="font-semibold text-slate-500 uppercase tracking-widest text-[11px]">
              பத்தாம் வகுப்பு • MATHEMATICS
            </div>
          </div>

          {/* Chapter & Section Banner */}
          <div className="bg-gradient-to-r from-sky-900 to-indigo-950 text-white p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-widest text-sky-300 font-bold mb-1">
                அத்தியாயம் • CHAPTER SECTION
              </div>
              <h2 className="text-xl sm:text-2xl font-bold font-display">{section.title}</h2>
              <div className="text-xs text-sky-200 mt-1 font-mono">
                {section.slug} • Grade 10 SCERT Framework
              </div>
            </div>
            <div className="w-14 h-14 rounded-full border-2 border-sky-400/50 bg-sky-800/40 flex flex-col items-center justify-center shrink-0">
              <span className="text-[9px] uppercase font-bold text-sky-200">GRADE</span>
              <span className="text-lg font-black text-white leading-none">10</span>
            </div>
          </div>

          {/* Rendered Live HTML Content */}
          <div
            className="tiptap-editor prose prose-slate max-w-none text-slate-800 leading-relaxed text-base pt-2"
            dangerouslySetInnerHTML={{ __html: editor ? editor.getHTML() : '<p>Loading preview...</p>' }}
          />

          <div className="border-t border-slate-200 pt-4 flex items-center justify-between text-xs text-slate-500">
            <span>State Council of Educational Research and Training (SCERT)</span>
            <button
              onClick={() => setEditorTab('editor')}
              className="px-3.5 py-1.5 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-700 transition-all"
            >
              Back to Visual Editor
            </button>
          </div>
        </div>
      )}

      {/* Math Modal */}
      {mathModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sigma className="w-5 h-5 text-brand-600" />
                <h3 className="font-display font-bold text-base text-slate-900">Insert Math / LaTeX Formula</h3>
              </div>
              <button onClick={() => setMathModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold p-1">
                ✕
              </button>
            </div>

            {/* Quick Math Symbols Palette */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Quick Grade 10 Math Formula Templates
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Quadratic Formula', code: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
                  { label: 'Fraction a/b', code: '\\frac{a}{b}' },
                  { label: 'Square Root', code: '\\sqrt{b^2 - 4ac}' },
                  { label: 'Cartesian Product', code: 'A \\times B = \\{(a, b) : a \\in A, b \\in B\\}' },
                  { label: 'A ∩ B', code: 'A \\cap B' },
                  { label: 'A ∪ B', code: 'A \\cup B' },
                  { label: 'Subset ⊆', code: 'A \\subseteq B' },
                  { label: 'Distance Formula', code: 'd = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}' },
                  { label: 'Slope m', code: 'm = \\frac{y_2 - y_1}{x_2 - x_1}' },
                  { label: 'Trig Identity', code: '\\sin^2 \\theta + \\cos^2 \\theta = 1' },
                  { label: '±', code: '\\pm' },
                  { label: 'Δ', code: '\\Delta' },
                  { label: 'θ', code: '\\theta' },
                  { label: 'π', code: '\\pi' },
                  { label: '∅', code: '\\emptyset' },
                  { label: '≠', code: '\\neq' }
                ].map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => setLatexInput(tpl.code)}
                    className="text-[11px] font-mono bg-slate-100 hover:bg-brand-50 hover:text-brand-700 hover:border-brand-300 text-slate-700 px-2 py-1 rounded-lg border border-slate-200 transition-colors"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">LaTeX Code</label>
              <textarea
                rows={3}
                value={latexInput}
                onChange={(e) => setLatexInput(e.target.value)}
                placeholder="e.g. \\sum_{i=1}^n x_i"
                className="w-full font-mono text-sm p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-500 uppercase mb-1">Live Formula Preview</span>
              <div
                className="p-4 bg-slate-50 border border-slate-200 rounded-xl min-h-[50px] flex items-center justify-center overflow-x-auto text-base"
                dangerouslySetInnerHTML={{
                  __html: katex.renderToString(latexInput || ' ', { throwOnError: false })
                }}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setMathModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleInsertMath}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl"
              >
                Insert Formula
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optimistic Concurrency Conflict Dialog */}
      {conflictDialogOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="font-display font-bold text-lg text-slate-900">Concurrent Edit Conflict Detected</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Another volunteer or tab updated this section while you were editing. To prevent data loss or silent
                overwrites, your save was safely held.
              </p>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
              Please reload to load the latest approved cloud version.
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setConflictDialogOpen(false)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
              >
                Keep Local Text
              </button>
              <button
                onClick={handleReloadLatest}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reload Latest Cloud
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Dialog */}
      {submitDialogOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center mx-auto">
              <Send className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="font-display font-bold text-lg text-slate-900">Submit for Administrator Review</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                This will freeze version #{baseVersion} into an immutable review snapshot. Administrators will be able to review, comment, or approve this version for the official teaching guidebook.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setSubmitDialogOpen(false)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitForReview}
                disabled={submitting}
                className="flex-1 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Confirm Submission'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revision History Drawer */}
      {historyDrawerOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full p-6 shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-slate-700" />
                  <h3 className="font-display font-bold text-base text-slate-900">Revision History</h3>
                </div>
                <button
                  onClick={() => setHistoryDrawerOpen(false)}
                  className="text-slate-400 hover:text-slate-600 font-bold p-1"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3">
                {revisions.map((rev) => (
                  <div
                    key={rev._id}
                    className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">Revision #{rev.version}</span>
                      {rev.isImmutable ? (
                        <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-semibold">
                          Frozen Snapshot
                        </span>
                      ) : (
                        <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-semibold">
                          Working Draft
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Author: {rev.createdBy?.name || 'Volunteer'}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Saved: {new Date(rev.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setHistoryDrawerOpen(false)}
              className="w-full mt-6 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl"
            >
              Close History
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
