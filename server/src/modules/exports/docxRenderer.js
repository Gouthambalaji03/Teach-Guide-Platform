import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  Packer
} from 'docx';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../../config/env.js';

export async function renderCanonicalBookToDocx(bookModel) {
  const { metadata, chapters } = bookModel;
  const docSections = [];
  const children = [];

  // Cover Page
  children.push(
    new Paragraph({
      text: metadata.editionTitle,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { before: 2400, after: 400 }
    }),
    new Paragraph({
      text: `${metadata.grade} — ${metadata.subjectName}`,
      heading: HeadingLevel.HEADING_2,
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 }
    }),
    new Paragraph({
      text: `Academic Year: ${metadata.academicYear}`,
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 }
    }),
    new Paragraph({
      text: `Official Teaching Guidebook | Generated: ${new Date(metadata.generatedAt).toLocaleDateString()}`,
      alignment: AlignmentType.CENTER,
      spacing: { after: 2400 }
    }),
    new Paragraph({
      pageBreakBefore: true,
      text: 'Table of Contents',
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 400 }
    })
  );

  // Table of Contents entries
  chapters.forEach((chap, cIdx) => {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `${chap.isCourseLevel ? 'Introduction' : `Chapter ${chap.order}`}: ${chap.title}`,
            bold: true
          })
        ],
        spacing: { before: 200, after: 100 }
      })
    );

    chap.sections.forEach((sec) => {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `    • ${sec.title}`,
              italics: true
            })
          ],
          spacing: { after: 60 }
        })
      );
    });
  });

  // Chapters & Sections
  chapters.forEach((chap) => {
    children.push(
      new Paragraph({
        pageBreakBefore: true,
        text: `${chap.isCourseLevel ? 'Curriculum Framework' : `Chapter ${chap.order}`}: ${chap.title}`,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 300 }
      })
    );

    chap.sections.forEach((sec) => {
      children.push(
        new Paragraph({
          text: sec.title,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 160 }
        })
      );

      sec.blocks.forEach((block) => {
        if (block.type === 'heading') {
          children.push(
            new Paragraph({
              text: block.text,
              heading: block.level === 3 ? HeadingLevel.HEADING_3 : HeadingLevel.HEADING_4,
              spacing: { before: 160, after: 80 }
            })
          );
        } else if (block.type === 'paragraph') {
          const runs = (block.textRuns || []).map(
            (r) =>
              new TextRun({
                text: r.text,
                bold: r.bold,
                italics: r.italic
              })
          );
          children.push(
            new Paragraph({
              children: runs.length > 0 ? runs : [new TextRun('')],
              spacing: { after: 120 }
            })
          );
        } else if (block.type === 'bullet_list' || block.type === 'ordered_list') {
          (block.items || []).forEach((itemText, i) => {
            children.push(
              new Paragraph({
                children: [
                  new TextRun({
                    text: block.type === 'bullet_list' ? `•  ${itemText}` : `${i + 1}.  ${itemText}`
                  })
                ],
                spacing: { after: 60 }
              })
            );
          });
        } else if (block.type === 'blockquote') {
          children.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: `“${block.text}”`,
                  italics: true
                })
              ],
              spacing: { before: 120, after: 120 }
            })
          );
        } else if (block.type === 'equation') {
          children.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: `[Equation]: ${block.latex}`,
                  bold: true,
                  italics: true
                })
              ],
              spacing: { before: 120, after: 120 }
            })
          );
        } else if (block.type === 'table') {
          const tableRows = (block.rows || []).map((row) => {
            const cells = (row || []).map((cell) => {
              return new TableCell({
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: cell.text,
                        bold: cell.isHeader
                      })
                    ]
                  })
                ]
              });
            });
            return new TableRow({ children: cells });
          });

          if (tableRows.length > 0) {
            children.push(
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: tableRows
              }),
              new Paragraph({ spacing: { after: 120 } })
            );
          }
        }
      });
    });
  });

  const doc = new Document({
    sections: [
      {
        properties: {},
        children
      }
    ]
  });

  const buffer = await Packer.toBuffer(doc);
  const filename = `guidebook-${uuidv4()}.docx`;
  const exportPath = path.join(config.exportTempDir, filename);

  await fs.promises.writeFile(exportPath, buffer);

  return {
    filename,
    filePath: exportPath,
    sizeBytes: buffer.length
  };
}
