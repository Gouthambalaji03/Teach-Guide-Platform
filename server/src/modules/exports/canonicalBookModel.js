import { Subject } from '../subjects/subjectModel.js';
import { Chapter } from '../chapters/chapterModel.js';
import { Section } from '../sections/sectionModel.js';
import { Contribution } from '../contributions/contributionModel.js';
import { Revision } from '../revisions/revisionModel.js';

/**
 * Normalizes TipTap document content into renderer-neutral semantic blocks
 */
function parseTipTapNode(node) {
  if (!node) return null;

  if (node.type === 'heading') {
    const level = node.attrs?.level || 2;
    const text = (node.content || []).map((c) => c.text || '').join('');
    return { type: 'heading', level, text };
  }

  if (node.type === 'paragraph') {
    const textRuns = (node.content || []).map((c) => ({
      text: c.text || '',
      bold: Boolean(c.marks?.some((m) => m.type === 'bold')),
      italic: Boolean(c.marks?.some((m) => m.type === 'italic')),
      link: c.marks?.find((m) => m.type === 'link')?.attrs?.href || null
    }));
    return { type: 'paragraph', textRuns };
  }

  if (node.type === 'bulletList' || node.type === 'orderedList') {
    const items = (node.content || []).map((li) => {
      return (li.content || []).map((p) => {
        return (p.content || []).map((c) => c.text || '').join('');
      }).join(' ');
    });
    return {
      type: node.type === 'bulletList' ? 'bullet_list' : 'ordered_list',
      items
    };
  }

  if (node.type === 'blockquote') {
    const text = (node.content || []).map((p) => {
      return (p.content || []).map((c) => c.text || '').join('');
    }).join(' ');
    return { type: 'blockquote', text };
  }

  if (node.type === 'table') {
    const rows = (node.content || []).map((rowNode) => {
      return (rowNode.content || []).map((cellNode) => {
        const text = (cellNode.content || []).map((p) => {
          return (p.content || []).map((c) => c.text || '').join('');
        }).join(' ');
        return {
          isHeader: cellNode.type === 'tableHeader',
          text
        };
      });
    });
    return { type: 'table', rows };
  }

  if (node.type === 'image') {
    return {
      type: 'image',
      src: node.attrs?.src || '',
      altText: node.attrs?.alt || '',
      caption: node.attrs?.title || node.attrs?.caption || ''
    };
  }

  if (node.type === 'math' || node.type === 'mathDisplay') {
    return {
      type: 'equation',
      latex: node.attrs?.latex || node.attrs?.math || '',
      displayMode: node.type === 'mathDisplay'
    };
  }

  // Fallback for container docs
  if (Array.isArray(node.content)) {
    return node.content.map(parseTipTapNode).filter(Boolean);
  }

  return null;
}

export async function buildCanonicalBookModel(subjectId, editionTitle) {
  const subject = await Subject.findById(subjectId);
  if (!subject) {
    throw new Error(`Subject with ID ${subjectId} not found.`);
  }

  const chapters = await Chapter.find({ subjectId: subject._id }).sort({ order: 1 });

  const manifest = [];
  const canonicalChapters = [];
  const warnings = [];

  for (const chapter of chapters) {
    const sections = await Section.find({ chapterId: chapter._id }).sort({ order: 1 });
    const canonicalSections = [];

    for (const section of sections) {
      // Non-negotiable Invariant: Select ONLY approved revision IDs!
      const contribution = await Contribution.findOne({
        sectionId: section._id,
        currentApprovedRevision: { $ne: null }
      });

      if (!contribution || !contribution.currentApprovedRevision) {
        if (section.required) {
          warnings.push({
            chapterTitle: chapter.title,
            sectionTitle: section.title,
            warning: 'Required section has no approved revision; excluded from official export.'
          });
        }
        continue;
      }

      const approvedRevision = await Revision.findById(contribution.currentApprovedRevision);
      if (!approvedRevision) {
        continue;
      }

      // Add to manifest
      manifest.push({
        chapterId: chapter._id,
        chapterTitle: chapter.title,
        chapterOrder: chapter.order,
        sectionId: section._id,
        sectionTitle: section.title,
        sectionOrder: section.order,
        revisionId: approvedRevision._id,
        version: approvedRevision.version
      });

      // Parse blocks from TipTap contentJson
      const blocks = [];
      const rootContent = approvedRevision.contentJson?.content || [];
      for (const node of rootContent) {
        const parsed = parseTipTapNode(node);
        if (parsed) {
          if (Array.isArray(parsed)) {
            blocks.push(...parsed);
          } else {
            blocks.push(parsed);
          }
        }
      }

      canonicalSections.push({
        sectionId: section._id,
        title: section.title,
        sectionType: section.sectionType,
        order: section.order,
        revisionVersion: approvedRevision.version,
        blocks
      });
    }

    if (canonicalSections.length > 0) {
      canonicalChapters.push({
        chapterId: chapter._id,
        title: chapter.title,
        order: chapter.order,
        isCourseLevel: chapter.isCourseLevel,
        sections: canonicalSections
      });
    }
  }

  return {
    metadata: {
      editionTitle: editionTitle || `${subject.grade} ${subject.name} - Official Teaching Guide`,
      subjectName: subject.name,
      grade: subject.grade,
      academicYear: subject.academicYear,
      generatedAt: new Date().toISOString()
    },
    manifest,
    chapters: canonicalChapters,
    warnings
  };
}
