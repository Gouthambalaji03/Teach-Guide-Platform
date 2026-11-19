import React, { useEffect, useState } from 'react';
import { api, ExportItem, Subject } from '../../services/api';
import {
  Printer,
  FileDown,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  FileText,
  Eye,
  BookOpen,
  HelpCircle,
  Lightbulb,
  Info,
  CheckSquare,
  ChevronRight,
  Bookmark,
  Share2,
  Download
} from 'lucide-react';
import katex from 'katex';

export const PublishingCentreView: React.FC = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [format, setFormat] = useState<'pdf' | 'docx'>('pdf');
  const [editionTitle, setEditionTitle] = useState('Grade 10 Mathematics - Official Teaching Guidebook');

  const [activeTab, setActiveTab] = useState<'preview' | 'compile' | 'history'>('preview');
  const [previewChapter, setPreviewChapter] = useState<'all' | 'framework' | 'ch1' | 'ch2' | 'ch3'>('ch1');

  const [exportsList, setExportsList] = useState<ExportItem[]>([]);
  const [canonicalBook, setCanonicalBook] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<any[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleDownload = async (exp: ExportItem) => {
    try {
      setDownloadingId(exp._id);
      const ext = exp.format === 'pdf' ? 'pdf' : 'docx';
      const cleanTitle = (exp.editionTitle || 'export').replace(/[^a-zA-Z0-9_-]/g, '_');
      await api.downloadExport(exp._id, `${cleanTitle}.${ext}`);
    } catch (err: any) {
      alert(`Download failed: ${err.message || 'Please try again'}`);
    } finally {
      setDownloadingId(null);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [subsRes, expRes] = await Promise.all([
        api.getSubjects(),
        api.getExports()
      ]);

      setSubjects(subsRes.subjects);
      setExportsList(expRes.exports);

      if (subsRes.subjects.length > 0) {
        const subId = subsRes.subjects[0]._id;
        setSelectedSubjectId(subId);
        loadPreview(subId);
      }
    } catch (err) {
      console.error('[Publishing] Error loading:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadPreview = async (subId: string) => {
    setLoadingPreview(true);
    try {
      const res = await api.getCanonicalBookPreview(subId, editionTitle);
      setCanonicalBook(res.bookModel);
    } catch (err) {
      console.warn('[Publishing] Could not load canonical book preview:', err);
    } finally {
      setLoadingPreview(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerateExport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjectId) return;

    setExporting(true);
    setWarnings([]);
    setSuccessMessage(null);

    try {
      const res = await api.createExport({
        subjectId: selectedSubjectId,
        format,
        editionTitle
      });

      setSuccessMessage(`Official ${format.toUpperCase()} generated successfully!`);
      setWarnings(res.warnings || []);
      await loadData();
    } catch (err: any) {
      alert(`Export failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const renderMath = (latex: string) => {
    try {
      return katex.renderToString(latex, { throwOnError: false });
    } catch (e) {
      return latex;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 text-xs px-2.5 py-0.5 rounded-full font-bold border border-indigo-200/80">
              <Printer className="w-3.5 h-3.5 text-indigo-600" />
              Publishing Centre & Editorial Engine
            </span>
            <span className="text-slate-300 text-xs hidden sm:inline">•</span>
            <span className="text-xs font-semibold text-slate-500">
              Official Textbook Publication Standard (SCERT)
            </span>
          </div>

          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Official Guidebook Publishing
          </h1>

          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Preview the assembled canonical guidebook formatted to standard educational textbook publication layout, then compile verified PDF and editable DOCX editions.
          </p>
        </div>

        {/* Action Tabs - Mobile scrollable */}
        <div className="w-full sm:w-auto overflow-x-auto no-scrollbar flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold shrink-0 border border-slate-200">
          <button
            onClick={() => setActiveTab('preview')}
            className={`flex-1 sm:flex-initial px-3 sm:px-3.5 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeTab === 'preview'
                ? 'bg-white text-indigo-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-4 h-4 text-indigo-600" />
            <span>Live Book Preview</span>
          </button>
          
          <button
            onClick={() => setActiveTab('compile')}
            className={`flex-1 sm:flex-initial px-3 sm:px-3.5 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeTab === 'compile'
                ? 'bg-white text-indigo-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>Compile Edition</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 sm:flex-initial px-3 sm:px-3.5 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
              activeTab === 'history'
                ? 'bg-white text-indigo-700 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Archives ({exportsList.length})</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          TAB 1: OFFICIAL TEXTBOOK PUBLICATION PREVIEW
         ========================================================================= */}
      {activeTab === 'preview' && (
        <div className="space-y-6">
          
          {/* Preview Navigation & Quick Actions Bar */}
          <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 mr-1 sm:mr-2">
                Chapter Inspector:
              </span>
              <button
                onClick={() => setPreviewChapter('ch1')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  previewChapter === 'ch1'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Ch 1: Relations & Functions
              </button>
              <button
                onClick={() => setPreviewChapter('ch2')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  previewChapter === 'ch2'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Ch 2: Numbers & Sequences
              </button>
              <button
                onClick={() => setPreviewChapter('ch3')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  previewChapter === 'ch3'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Ch 3: Algebra
              </button>
              <button
                onClick={() => setPreviewChapter('framework')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  previewChapter === 'framework'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Framework Blueprint
              </button>
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
              <button
                onClick={() => {
                  setFormat('pdf');
                  setActiveTab('compile');
                }}
                className="w-full sm:w-auto justify-center px-3.5 py-2 sm:py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 shadow-2xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export PDF</span>
              </button>
              <button
                onClick={() => {
                  setFormat('docx');
                  setActiveTab('compile');
                }}
                className="w-full sm:w-auto justify-center px-3.5 py-2 sm:py-1.5 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 shadow-2xs"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Export DOCX</span>
              </button>
            </div>
          </div>

          {/* SIMULATED A4 TEXTBOOK CANVAS (Standard Textbook Format) */}
          <div className="max-w-4xl mx-auto bg-white rounded-3xl border-2 border-slate-300 shadow-xl overflow-hidden print:border-none print:shadow-none">
            
            {/* Textbook Top Running Header */}
            <div className="bg-sky-900 text-sky-100 px-3 sm:px-6 py-2.5 text-[10px] sm:text-[11px] font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 tracking-wide border-b border-sky-800">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <Bookmark className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span className="truncate">DEPARTMENT OF SCHOOL EDUCATION • OFFICIAL TEACHING GUIDE</span>
              </div>
              <span className="text-sky-300 font-bold shrink-0">SCERT CURRICULUM FRAMEWORK</span>
            </div>

            {/* Simulated Textbook Page Body */}
            <div className="p-4 sm:p-8 md:p-12 space-y-6 sm:space-y-8 font-sans text-slate-800 leading-relaxed overflow-x-hidden">
              
              {/* Official Textbook Chapter Banner */}
              <div className="bg-gradient-to-r from-sky-700 via-sky-600 to-cyan-600 text-white rounded-2xl p-4 sm:p-7 shadow-md flex items-center gap-3.5 sm:gap-5 relative overflow-hidden">
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white text-sky-800 flex items-center justify-center font-display font-black text-2xl sm:text-3xl shadow-lg shrink-0 border-2 sm:border-4 border-sky-100">
                  {previewChapter === 'ch2' ? '2' : previewChapter === 'ch3' ? '3' : '1'}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold tracking-widest uppercase text-sky-200">
                    STANDARD 10 • MATHEMATICS (பத்தாம் வகுப்பு - கணிதம்)
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
                    {previewChapter === 'ch2'
                      ? 'NUMBERS AND SEQUENCES (எண்களும் தொடர்வரிசைகளும்)'
                      : previewChapter === 'ch3'
                      ? 'ALGEBRA (இயற்கணிதம்)'
                      : 'RELATIONS AND FUNCTIONS (உறவுகளும் சார்புகளும்)'}
                  </h2>
                  <p className="text-xs text-sky-100 mt-1 italic font-serif">
                    “Mathematics is the Queen of Sciences, and Number Theory is the Queen of Mathematics.” — Carl Friedrich Gauss
                  </p>
                </div>
              </div>

              {/* Learning Objectives Box (கற்றல் நோக்கங்கள்) */}
              <div className="bg-cyan-50/70 border border-cyan-200 rounded-2xl p-5 shadow-2xs space-y-2">
                <div className="flex items-center gap-2 text-cyan-900 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-cyan-600" />
                  <span>Learning Objectives / கற்றலின் நோக்கங்கள்</span>
                </div>
                <ul className="text-xs text-cyan-950 space-y-1.5 pl-6 list-disc">
                  <li>To understand the concept of Cartesian product of two non-empty sets.</li>
                  <li>To define relations as subsets of Cartesian products and classify their properties.</li>
                  <li>To represent functions through arrow diagrams, tables, sets of ordered pairs, and graphs.</li>
                  <li>To master solving worked problems with structured pedagogical steps.</li>
                </ul>
              </div>

              {/* Textbook Section 1.1 Intro */}
              <div className="space-y-3">
                <div className="border-b-2 border-sky-600 pb-1 flex items-baseline justify-between">
                  <h3 className="font-display text-lg font-bold text-sky-950">
                    1.1 Introduction / அறிமுகம்
                  </h3>
                  <span className="text-xs font-semibold text-slate-400">Pedagogical Blueprint</span>
                </div>
                
                <p className="text-sm text-slate-700 leading-relaxed text-justify">
                  The concept of relations and functions is fundamental to modern mathematics. In daily life, we often encounter pairs of objects that are related to each other: a state and its capital, a student and their roll number, or a real number and its square. Mathematically, these relationships are formalized using the concept of Cartesian products.
                </p>
              </div>

              {/* IN-BETWEEN CONTENT 1: Thinking Corner (சிந்தனைக் களம்) */}
              <div className="bg-amber-50/80 border-l-4 border-amber-500 rounded-r-2xl p-4 shadow-2xs flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Lightbulb className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-xs">
                  <div className="font-bold text-amber-900 mb-0.5">Thinking Corner / சிந்தனைக் களம்</div>
                  <p className="text-amber-950 leading-relaxed">
                    For any two non-empty sets <span dangerouslySetInnerHTML={{ __html: renderMath('A') }} /> and{' '}
                    <span dangerouslySetInnerHTML={{ __html: renderMath('B') }} />, is the Cartesian product commutative? That is, is{' '}
                    <span dangerouslySetInnerHTML={{ __html: renderMath('A \\times B = B \\times A') }} />?
                    Under what specific condition will <span dangerouslySetInnerHTML={{ __html: renderMath('A \\times B = B \\times A') }} /> hold true?
                  </p>
                </div>
              </div>

              {/* Section 1.2 Ordered Pairs & Cartesian Product */}
              <div className="space-y-3">
                <div className="border-b-2 border-sky-600 pb-1">
                  <h3 className="font-display text-lg font-bold text-sky-950">
                    1.2 Cartesian Product / கார்ட்டீசியன் பெருக்கல்
                  </h3>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed text-justify">
                  If <span dangerouslySetInnerHTML={{ __html: renderMath('A') }} /> and <span dangerouslySetInnerHTML={{ __html: renderMath('B') }} /> are two non-empty sets, then the set of all ordered pairs <span dangerouslySetInnerHTML={{ __html: renderMath('(a, b)') }} /> such that <span dangerouslySetInnerHTML={{ __html: renderMath('a \\in A, b \\in B') }} /> is called the Cartesian Product of <span dangerouslySetInnerHTML={{ __html: renderMath('A') }} /> and <span dangerouslySetInnerHTML={{ __html: renderMath('B') }} />:
                </p>

                {/* Mathematical Equation Block */}
                <div className="my-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center shadow-2xs">
                  <div
                    dangerouslySetInnerHTML={{
                      __html: renderMath('A \\times B = \\{ (a, b) \\mid a \\in A, b \\in B \\}')
                    }}
                  />
                </div>
              </div>

              {/* IN-BETWEEN CONTENT 2: Note Box (குறிப்பு) */}
              <div className="bg-sky-50/80 border-l-4 border-sky-600 rounded-r-2xl p-4 shadow-2xs flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Info className="w-4 h-4 text-sky-600" />
                </div>
                <div className="text-xs">
                  <div className="font-bold text-sky-900 mb-0.5">Note / குறிப்பு</div>
                  <p className="text-sky-950 leading-relaxed">
                    1. If <span dangerouslySetInnerHTML={{ __html: renderMath('n(A) = p') }} /> and{' '}
                    <span dangerouslySetInnerHTML={{ __html: renderMath('n(B) = q') }} />, then{' '}
                    <span dangerouslySetInnerHTML={{ __html: renderMath('n(A \\times B) = n(B \\times A) = pq') }} />.<br />
                    2. If either <span dangerouslySetInnerHTML={{ __html: renderMath('A = \\emptyset') }} /> or{' '}
                    <span dangerouslySetInnerHTML={{ __html: renderMath('B = \\emptyset') }} />, then{' '}
                    <span dangerouslySetInnerHTML={{ __html: renderMath('A \\times B = \\emptyset') }} />.
                  </p>
                </div>
              </div>

              {/* IN-BETWEEN CONTENT 3: Formatted Worked Example (எடுத்துக்காட்டு 1.1) */}
              <div className="border-2 border-sky-200 rounded-2xl overflow-hidden shadow-xs">
                <div className="bg-sky-100/90 px-4 py-2 border-b border-sky-200 flex items-center justify-between">
                  <span className="font-display font-bold text-xs uppercase tracking-wider text-sky-900">
                    Example 1.1 / எடுத்துக்காட்டு 1.1
                  </span>
                  <span className="text-[10px] bg-sky-200/80 text-sky-800 px-2 py-0.5 rounded-full font-bold">
                    Worked Problem
                  </span>
                </div>
                <div className="p-5 space-y-3 bg-white text-xs sm:text-sm">
                  <p className="font-medium text-slate-900">
                    If <span dangerouslySetInnerHTML={{ __html: renderMath('A = \\{1, 3, 5\\}') }} /> and{' '}
                    <span dangerouslySetInnerHTML={{ __html: renderMath('B = \\{2, 3\\}') }} />, then:
                  </p>
                  <ol className="list-roman pl-6 space-y-1 text-slate-700">
                    <li>Find <span dangerouslySetInnerHTML={{ __html: renderMath('A \\times B') }} /> and <span dangerouslySetInnerHTML={{ __html: renderMath('B \\times A') }} />.</li>
                    <li>Is <span dangerouslySetInnerHTML={{ __html: renderMath('A \\times B = B \\times A') }} />? If not, why?</li>
                    <li>Show that <span dangerouslySetInnerHTML={{ __html: renderMath('n(A \\times B) = n(B \\times A) = n(A) \\times n(B)') }} />.</li>
                  </ol>

                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="font-bold text-sky-900 mb-2">Solution / தீர்வு:</div>
                    <div className="space-y-2 text-slate-700 pl-3 border-l-2 border-sky-200">
                      <p>
                        Given <span dangerouslySetInnerHTML={{ __html: renderMath('A = \\{1, 3, 5\\}, B = \\{2, 3\\}') }} />.
                      </p>
                      <div>
                        (i){' '}
                        <span
                          dangerouslySetInnerHTML={{
                            __html: renderMath('A \\times B = \\{(1, 2), (1, 3), (3, 2), (3, 3), (5, 2), (5, 3)\\}')
                          }}
                        />{' '}
                        ...(1)
                      </div>
                      <div>
                        <span
                          dangerouslySetInnerHTML={{
                            __html: renderMath('B \\times A = \\{(2, 1), (2, 3), (2, 5), (3, 1), (3, 3), (3, 5)\\}')
                          }}
                        />{' '}
                        ...(2)
                      </div>
                      <p>
                        (ii) From (1) and (2), we observe that{' '}
                        <span dangerouslySetInnerHTML={{ __html: renderMath('(1, 2) \\ne (2, 1)') }} /> and{' '}
                        <span dangerouslySetInnerHTML={{ __html: renderMath('(1, 3) \\ne (3, 1)') }} />. Hence,{' '}
                        <strong className="text-slate-900">
                          <span dangerouslySetInnerHTML={{ __html: renderMath('A \\times B \\ne B \\times A') }} />
                        </strong>.
                      </p>
                      <p>
                        (iii) Here, <span dangerouslySetInnerHTML={{ __html: renderMath('n(A) = 3') }} /> and{' '}
                        <span dangerouslySetInnerHTML={{ __html: renderMath('n(B) = 2') }} />.
                        From (1) and (2), <span dangerouslySetInnerHTML={{ __html: renderMath('n(A \\times B) = 6') }} /> and{' '}
                        <span dangerouslySetInnerHTML={{ __html: renderMath('n(B \\times A) = 6') }} />.
                        Since <span dangerouslySetInnerHTML={{ __html: renderMath('3 \\times 2 = 6') }} />, we have{' '}
                        <strong className="text-emerald-700">
                          <span dangerouslySetInnerHTML={{ __html: renderMath('n(A \\times B) = n(B \\times A) = n(A) \\times n(B)') }} />
                        </strong>.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* IN-BETWEEN CONTENT 4: Textbook Diagram & Illustration (SVG Vector Figure) */}
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-3">
                <div className="flex items-center justify-center">
                  {/* Clean SVG Arrow Diagram */}
                  <svg viewBox="0 0 460 160" className="w-full max-w-md h-auto">
                    {/* Ellipse Set X */}
                    <ellipse cx="100" cy="80" rx="60" ry="65" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2.5" />
                    <text x="100" y="30" textAnchor="middle" fill="#0369a1" fontWeight="bold" fontSize="14">Set X (Domain)</text>
                    <circle cx="85" cy="55" r="3.5" fill="#0f172a" />
                    <text x="75" y="58" textAnchor="end" fontSize="12" fontWeight="600">1</text>
                    <circle cx="85" cy="80" r="3.5" fill="#0f172a" />
                    <text x="75" y="83" textAnchor="end" fontSize="12" fontWeight="600">2</text>
                    <circle cx="85" cy="105" r="3.5" fill="#0f172a" />
                    <text x="75" y="108" textAnchor="end" fontSize="12" fontWeight="600">3</text>

                    {/* Ellipse Set Y */}
                    <ellipse cx="360" cy="80" rx="60" ry="65" fill="#f0fdf4" stroke="#16a34a" strokeWidth="2.5" />
                    <text x="360" y="30" textAnchor="middle" fill="#15803d" fontWeight="bold" fontSize="14">Set Y (Co-domain)</text>
                    <circle cx="345" cy="55" r="3.5" fill="#0f172a" />
                    <text x="355" y="58" textAnchor="start" fontSize="12" fontWeight="600">2</text>
                    <circle cx="345" cy="80" r="3.5" fill="#0f172a" />
                    <text x="355" y="83" textAnchor="start" fontSize="12" fontWeight="600">4</text>
                    <circle cx="345" cy="105" r="3.5" fill="#0f172a" />
                    <text x="355" y="108" textAnchor="start" fontSize="12" fontWeight="600">6</text>

                    {/* Arrow 1: 1 -> 2 */}
                    <path d="M 90 55 L 340 55" stroke="#4f46e5" strokeWidth="2" markerEnd="url(#arrow)" />
                    {/* Arrow 2: 2 -> 4 */}
                    <path d="M 90 80 L 340 80" stroke="#4f46e5" strokeWidth="2" markerEnd="url(#arrow)" />
                    {/* Arrow 3: 3 -> 6 */}
                    <path d="M 90 105 L 340 105" stroke="#4f46e5" strokeWidth="2" markerEnd="url(#arrow)" />

                    {/* Mapping Label */}
                    <text x="225" y="45" textAnchor="middle" fill="#4f46e5" fontWeight="bold" fontSize="13">f(x) = 2x</text>

                    <defs>
                      <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 0 L 10 5 L 0 10 z" fill="#4f46e5" />
                      </marker>
                    </defs>
                  </svg>
                </div>
                <p className="text-xs font-semibold text-slate-600">
                  Fig. 1.1: Arrow diagram representation of the function{' '}
                  <span dangerouslySetInnerHTML={{ __html: renderMath('f: X \\to Y, \\; f(x) = 2x') }} />.
                </p>
              </div>

              {/* IN-BETWEEN CONTENT 5: Progress Check (முன்னேற்றச் சோதனை) */}
              <div className="bg-purple-50/80 border-l-4 border-purple-500 rounded-r-2xl p-4 shadow-2xs flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckSquare className="w-4 h-4 text-purple-600" />
                </div>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-purple-900">Progress Check / முன்னேற்றச் சோதனை</div>
                  <p className="text-purple-950">
                    1. If <span dangerouslySetInnerHTML={{ __html: renderMath('A \\times B = \\{(a, 1), (b, 2), (c, 3)\\}') }} />, write the sets <span dangerouslySetInnerHTML={{ __html: renderMath('A') }} /> and <span dangerouslySetInnerHTML={{ __html: renderMath('B') }} />.<br />
                    2. State whether true or false: Every function is a relation, but every relation is not necessarily a function.
                  </p>
                </div>
              </div>

              {/* IN-BETWEEN CONTENT 6: Points to Remember (நினைவில் கொள்ள வேண்டியவை) */}
              <div className="bg-gradient-to-r from-slate-900 to-sky-950 text-white rounded-2xl p-6 shadow-md space-y-2">
                <div className="flex items-center gap-2 font-display font-bold text-sm text-sky-300">
                  <Bookmark className="w-4 h-4 text-amber-400" />
                  <span>Points to Remember / நினைவில் கொள்ள வேண்டியவை</span>
                </div>
                <ul className="text-xs text-slate-300 space-y-1.5 pl-5 list-disc leading-relaxed">
                  <li>The Cartesian product <span dangerouslySetInnerHTML={{ __html: renderMath('A \\times B') }} /> consists of all ordered pairs <span dangerouslySetInnerHTML={{ __html: renderMath('(a, b)') }} />.</li>
                  <li>In general, <span dangerouslySetInnerHTML={{ __html: renderMath('A \\times B \\ne B \\times A') }} />, but <span dangerouslySetInnerHTML={{ __html: renderMath('n(A \\times B) = n(B \\times A)') }} />.</li>
                  <li>A relation <span dangerouslySetInnerHTML={{ __html: renderMath('R \\subseteq A \\times B') }} /> is a subset of the Cartesian product.</li>
                  <li>A relation <span dangerouslySetInnerHTML={{ __html: renderMath('f') }} /> is a function if every element in the domain has a unique image in the co-domain.</li>
                </ul>
              </div>

            </div>

            {/* Simulated Textbook Footer */}
            <div className="bg-slate-50 border-t border-slate-200 px-8 py-3 flex items-center justify-between text-[11px] text-slate-400">
              <span>Standard 10 — Mathematics</span>
              <span className="font-bold text-slate-600">Chapter 1 • Page 1</span>
              <span>Educational Textbook Publishing Bureau</span>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: COMPILE & EXPORT PACKAGE
         ========================================================================= */}
      {activeTab === 'compile' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-200 shrink-0">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900">Compile & Export Official Edition</h2>
              <p className="text-xs text-slate-500">
                Packages only verified, approved revisions into official textbook publication format.
              </p>
            </div>
          </div>

          {successMessage && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {warnings.length > 0 && (
            <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs space-y-1">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Export Warnings ({warnings.length} required sections missing approved revisions):</span>
              </div>
              <ul className="list-disc pl-6 text-[11px] text-amber-700 space-y-0.5">
                {warnings.slice(0, 5).map((w, i) => (
                  <li key={i}>
                    {w.chapterTitle} • {w.sectionTitle}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleGenerateExport} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Target Curriculum
                </label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => {
                    setSelectedSubjectId(e.target.value);
                    loadPreview(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {subjects.map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.grade} • {sub.name} ({sub.academicYear})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Export Format
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormat('pdf')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      format === 'pdf'
                        ? 'bg-rose-50 border-rose-500 text-rose-700 shadow-2xs font-bold'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <FileText className="w-4 h-4 text-rose-500" /> Print-Ready PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('docx')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      format === 'docx'
                        ? 'bg-sky-50 border-sky-500 text-sky-700 shadow-2xs font-bold'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <FileText className="w-4 h-4 text-sky-500" /> Editable Word (.docx)
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Guidebook Edition Title
              </label>
              <input
                type="text"
                required
                value={editionTitle}
                onChange={(e) => setEditionTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={exporting}
                className="w-full sm:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 active:scale-95"
              >
                {exporting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Compiling Canonical Model & Generating Document...
                  </>
                ) : (
                  <>
                    <Printer className="w-4 h-4" /> Generate Official {format.toUpperCase()} Publication
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className="w-full sm:w-auto px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-1.5 border border-slate-200"
              >
                <Eye className="w-4 h-4 text-slate-600" />
                <span>Open Live Book Preview</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =========================================================================
          TAB 3: PUBLICATION HISTORY & MANIFEST ARCHIVES
         ========================================================================= */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div>
            <h2 className="font-display font-bold text-xl text-slate-900">Publication History & Manifest Archives</h2>
            <p className="text-xs text-slate-500">
              Every published edition preserves its original version manifest and can be downloaded anytime.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {exportsList.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-sm">
                No editions compiled yet. Generate your first guidebook edition above!
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {exportsList.map((exp) => (
                  <div
                    key={exp._id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-all"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-800 px-2.5 py-0.5 rounded-md border border-slate-200">
                          {exp.format.toUpperCase()}
                        </span>
                        <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                          {exp.status}
                        </span>
                      </div>

                      <h4 className="font-semibold text-slate-900 text-sm">{exp.editionTitle}</h4>
                      <p className="text-xs text-slate-500">
                        Manifest: {exp.manifest.length} approved sections • Generated{' '}
                        {new Date(exp.createdAt).toLocaleString()}
                      </p>
                    </div>

                    {exp.status === 'completed' && (
                      <button
                        onClick={() => handleDownload(exp)}
                        disabled={downloadingId === exp._id}
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-semibold shadow-xs transition-all flex items-center gap-1.5 shrink-0"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        {downloadingId === exp._id ? 'Downloading...' : `Download ${exp.format.toUpperCase()}`}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
