import React, { useEffect, useState } from 'react';
import { api, Section, Contribution, Revision } from '../../services/api';
import { ArrowLeft, CheckCircle2, ShieldCheck, Calendar, BookOpen, FileEdit, Award, Sparkles } from 'lucide-react';
import katex from 'katex';
import { useAuth } from '../../context/AuthContext';

interface ApprovedReaderViewProps {
  sectionId: string;
  onBack: () => void;
  onEdit?: () => void;
}

export const ApprovedReaderView: React.FC<ApprovedReaderViewProps> = ({ sectionId, onBack, onEdit }) => {
  const { user } = useAuth();
  const isActive = user?.accountStatus === 'active';
  const [section, setSection] = useState<Section | null>(null);
  const [contribution, setContribution] = useState<Contribution | null>(null);
  const [approvedRevision, setApprovedRevision] = useState<Revision | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [secRes, contribRes] = await Promise.all([
          api.getSectionById(sectionId),
          api.getSectionContributions(sectionId)
        ]);

        setSection(secRes.section);
        setContribution(contribRes.contribution);
        setApprovedRevision(contribRes.contribution?.currentApprovedRevision || null);
      } catch (err) {
        console.error('[ApprovedReader] Error loading approved section:', err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [sectionId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!section || !approvedRevision) {
    return (
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-4">
        <CheckCircle2 className="w-12 h-12 text-slate-300 mx-auto" />
        <h2 className="font-display font-bold text-lg text-slate-900">No Approved Revision Available</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          This section is currently in draft or awaiting administrator review. Only approved snapshots are published to the guide reader.
        </p>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-all"
        >
          Back to Guide Library
        </button>
      </div>
    );
  }

  // Render TipTap nodes into clean HTML/JSX
  const renderNode = (node: any, idx: number) => {
    if (!node) return null;

    if (node.type === 'heading') {
      const level = node.attrs?.level || 2;
      const text = (node.content || []).map((c: any) => c.text || '').join('');
      if (level === 1) return <h1 key={idx} className="font-display font-bold text-2xl text-slate-900 mt-6 mb-3">{text}</h1>;
      if (level === 2) return <h2 key={idx} className="font-display font-bold text-xl text-slate-900 mt-5 mb-2">{text}</h2>;
      return <h3 key={idx} className="font-display font-semibold text-lg text-slate-800 mt-4 mb-2">{text}</h3>;
    }

    if (node.type === 'paragraph') {
      const runs = (node.content || []).map((c: any, i: number) => {
        let el = <span key={i}>{c.text || ''}</span>;
        if (c.marks?.some((m: any) => m.type === 'bold')) {
          el = <strong key={i} className="font-semibold text-slate-900">{el}</strong>;
        }
        if (c.marks?.some((m: any) => m.type === 'italic')) {
          el = <em key={i} className="italic">{el}</em>;
        }
        return el;
      });
      return <p key={idx} className="text-slate-700 leading-relaxed mb-4 text-base">{runs}</p>;
    }

    if (node.type === 'bulletList') {
      return (
        <ul key={idx} className="list-disc pl-6 space-y-1.5 text-slate-700 mb-4">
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
        <ol key={idx} className="list-decimal pl-6 space-y-1.5 text-slate-700 mb-4">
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
        <blockquote key={idx} className="border-l-4 border-indigo-500 bg-indigo-50/50 p-4 rounded-r-xl italic text-slate-700 mb-4">
          “{text}”
        </blockquote>
      );
    }

    if (node.type === 'image') {
      return (
        <div key={idx} className="my-6">
          <img
            src={node.attrs?.src}
            alt={node.attrs?.alt || 'Diagram'}
            className="max-w-full h-auto rounded-xl shadow-md border border-slate-200"
          />
          {node.attrs?.alt && (
            <p className="text-xs text-slate-500 text-center mt-2 font-medium">{node.attrs.alt}</p>
          )}
        </div>
      );
    }

    if (node.type === 'math') {
      const latex = node.attrs?.latex || '';
      return (
        <div
          key={idx}
          className="my-4 p-4 bg-slate-50 border border-slate-200 rounded-xl overflow-x-auto text-center"
          dangerouslySetInnerHTML={{
            __html: katex.renderToString(latex, { throwOnError: false })
          }}
        />
      );
    }

    return null;
  };

  const contentNodes = approvedRevision.contentJson?.content || [];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Top Header Card */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            onClick={onBack}
            className="p-1.5 sm:p-2 hover:bg-slate-100 rounded-xl text-slate-500 transition-all shrink-0"
            title="Back to Guide Library"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Official Published Guidebook
              </span>
              <span className="text-slate-300 text-xs hidden sm:inline">•</span>
              <span className="text-[11px] font-semibold text-slate-500">SCERT Curriculum Framework</span>
            </div>
            <h1 className="font-display font-bold text-lg sm:text-xl text-slate-900 mt-1 truncate">{section.title}</h1>
          </div>
        </div>

        {/* Actions: Verified Stamp & Common Collaboration Edit Trigger */}
        <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-auto w-full sm:w-auto justify-between sm:justify-start pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
          <div className="flex items-center gap-2.5 text-xs text-slate-500 bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <div>
              <div className="font-bold text-slate-800 leading-none">Revision #{approvedRevision.version}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Approved {new Date(approvedRevision.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>

          {/* Under Common Collaboration Model: Any active volunteer can edit / propose improvements */}
          {isActive && onEdit && (
            <button
              onClick={onEdit}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all flex items-center gap-1.5 active:scale-95"
              title="Propose an improvement or edit this section in the collaborative editor"
            >
              <FileEdit className="w-3.5 h-3.5" />
              <span>Contribute Revision</span>
            </button>
          )}
        </div>
      </div>

      {/* Official Standard Textbook Container */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
        
        {/* State Board Official Running Header */}
        <div className="bg-slate-50/90 border-b-2 border-slate-900 px-6 sm:px-10 py-3.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse" />
            <span className="font-bold tracking-wider text-slate-900 uppercase">
              DEPARTMENT OF SCHOOL EDUCATION • OFFICIAL GUIDEBOOK
            </span>
          </div>
          <div className="font-semibold text-slate-500 uppercase tracking-widest text-[11px] hidden sm:block">
            பத்தாம் வகுப்பு - கணிதம் • Grade 10 Mathematics
          </div>
        </div>

        {/* Chapter & Section Crest Banner */}
        <div className="bg-gradient-to-r from-sky-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-8 m-6 sm:m-10 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-widest text-sky-300 font-bold mb-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>அத்தியாயம் • OFFICIAL CHAPTER SECTION</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-white">{section.title}</h2>
            <div className="text-xs text-sky-200 mt-1 font-mono">
              SCERT Curriculum • Section Slug: /{section.slug}
            </div>
          </div>

          <div className="w-16 h-16 rounded-2xl border-2 border-sky-400/40 bg-sky-800/40 backdrop-blur-xs flex flex-col items-center justify-center shrink-0 shadow-inner">
            <span className="text-[9px] uppercase font-bold text-sky-200 tracking-wider">GRADE</span>
            <span className="text-2xl font-black text-white leading-none">10</span>
          </div>
        </div>

        {/* Reading Canvas */}
        <div className="px-6 sm:px-12 pb-12 prose prose-slate max-w-none text-slate-800 leading-relaxed text-base">
          {contentNodes.length > 0 ? (
            contentNodes.map((n: any, idx: number) => renderNode(n, idx))
          ) : (
            <p className="text-slate-400 italic">No approved content blocks found in this revision.</p>
          )}
        </div>

        {/* Official Publication Footer */}
        <div className="border-t border-slate-100 bg-slate-50/60 px-6 sm:px-10 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-600" />
            <span>State Council of Educational Research and Training (SCERT)</span>
          </div>
          <div className="text-[11px] text-slate-400">
            Immutable Verification Hash: #{approvedRevision._id.slice(-8)}
          </div>
        </div>
      </div>
    </div>
  );
};
