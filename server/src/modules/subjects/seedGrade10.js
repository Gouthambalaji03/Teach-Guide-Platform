import { Subject } from './subjectModel.js';
import { Chapter } from '../chapters/chapterModel.js';
import { Section } from '../sections/sectionModel.js';

export const COURSE_LEVEL_SECTIONS = [
  { title: 'Objectives and Learning Goals', sectionType: 'course_objectives', order: 1 },
  { title: 'Syllabus and Curriculum Map', sectionType: 'course_syllabus', order: 2 },
  { title: 'Scoring Structure & Blueprints', sectionType: 'course_scoring', order: 3 },
  { title: 'Exam Paper Structure & Analysis', sectionType: 'course_exam_structure', order: 4 },
  { title: 'Passing Strategies & High-Yield Topics', sectionType: 'course_passing_strategies', order: 5 },
  { title: 'Pre-Assessment & Readiness Diagnostic', sectionType: 'course_preassessment', order: 6 },
  { title: 'Student Segmentation & Differentiated Support', sectionType: 'course_segmentation', order: 7 },
  { title: 'Year Plan & Pacing Calendar', sectionType: 'course_year_plan', order: 8 },
  { title: 'Standard Class Structure & 45-Min Blueprint', sectionType: 'course_class_structure', order: 9 },
  { title: 'Common Resource Bank & Manipulatives', sectionType: 'course_resource_bank', order: 10 },
  { title: 'Tamil Lingo Library & Vernacular Terms', sectionType: 'course_tamil_lingo', order: 11 },
  { title: 'General Teaching Tips & Classroom Energy', sectionType: 'course_teaching_tips', order: 12 },
  { title: 'Understanding the Child & Empathy Guide', sectionType: 'course_child_psychology', order: 13 },
  { title: 'Assessment & Progress Tracking Rubrics', sectionType: 'course_progress_tracking', order: 14 }
];

export const STANDARD_CHAPTER_SECTIONS = [
  { title: 'Chapter Overview & Purpose', sectionType: 'chapter_overview', order: 1 },
  { title: 'Chapter Breakdown & Period Planning', sectionType: 'chapter_breakdown', order: 2 },
  { title: 'Concept Summary & Formula Cheat Sheet', sectionType: 'concept_summary', order: 3 },
  { title: 'Prerequisites and Diagnostic Quiz', sectionType: 'prerequisites_diagnostic', order: 4 },
  { title: 'Detailed Teaching Guide & Step-by-Step Pedagogy', sectionType: 'detailed_teaching_guide', order: 5 },
  { title: 'Real-Life Applications & Contextual Stories', sectionType: 'real_life_applications', order: 6 },
  { title: 'Activities, Props & Hands-on Visualisations', sectionType: 'activities_props', order: 7 },
  { title: 'Important Questions and Model Answers', sectionType: 'important_questions', order: 8 },
  { title: 'Question Classification (Easy, Medium, Hard, Hot)', sectionType: 'question_classification', order: 9 },
  { title: 'Summary, Cross-Chapter Connections & Spiral Learning', sectionType: 'summary_connections', order: 10 },
  { title: 'Fast Thinking & Visual Shortcuts', sectionType: 'fast_thinking', order: 11 },
  { title: 'Chapter Assessment & Mock Quiz', sectionType: 'chapter_assessment', order: 12 },
  { title: 'Resource Bank & External Links', sectionType: 'chapter_resource_bank', order: 13 },
  { title: 'One-Page Volunteer Cheat Sheet', sectionType: 'volunteer_cheat_sheet', order: 14 }
];

export const GRADE_10_CHAPTERS = [
  { title: 'Course-Level Guide & Teaching Framework', slug: 'course-level-guide', isCourseLevel: true, order: 0 },
  { title: 'Relations and Functions', slug: 'relations-and-functions', isCourseLevel: false, order: 1 },
  { title: 'Numbers and Sequences', slug: 'numbers-and-sequences', isCourseLevel: false, order: 2 },
  { title: 'Algebra', slug: 'algebra', isCourseLevel: false, order: 3 },
  { title: 'Geometry', slug: 'geometry', isCourseLevel: false, order: 4 },
  { title: 'Coordinate Geometry', slug: 'coordinate-geometry', isCourseLevel: false, order: 5 },
  { title: 'Trigonometry', slug: 'trigonometry', isCourseLevel: false, order: 6 },
  { title: 'Mensuration', slug: 'mensuration', isCourseLevel: false, order: 7 },
  { title: 'Statistics and Probability', slug: 'statistics-and-probability', isCourseLevel: false, order: 8 }
];

export async function seedGrade10Mathematics() {
  let subject = await Subject.findOne({
    name: 'Mathematics',
    grade: 'Grade 10',
    academicYear: '2026-2027'
  });

  if (!subject) {
    subject = await Subject.create({
      name: 'Mathematics',
      grade: 'Grade 10',
      academicYear: '2026-2027',
      templateVersion: 'v1.0',
      status: 'active'
    });
  }

  for (const chapData of GRADE_10_CHAPTERS) {
    let chapter = await Chapter.findOne({
      subjectId: subject._id,
      slug: chapData.slug
    });

    if (!chapter) {
      chapter = await Chapter.create({
        subjectId: subject._id,
        title: chapData.title,
        slug: chapData.slug,
        order: chapData.order,
        isCourseLevel: chapData.isCourseLevel,
        status: 'in_progress'
      });
    }

    const sectionsToCreate = chapData.isCourseLevel
      ? COURSE_LEVEL_SECTIONS
      : STANDARD_CHAPTER_SECTIONS;

    for (const secData of sectionsToCreate) {
      const secSlug = `${secData.sectionType}`;
      const existingSec = await Section.findOne({
        chapterId: chapter._id,
        slug: secSlug
      });

      if (!existingSec) {
        await Section.create({
          chapterId: chapter._id,
          title: secData.title,
          slug: secSlug,
          sectionType: secData.sectionType,
          order: secData.order,
          required: true,
          templateConfig: {
            description: `Template guidelines for ${secData.title}`,
            guidingQuestions: [
              `What are the core learning objectives for ${secData.title}?`,
              `What common student misconceptions should the volunteer watch out for?`
            ]
          }
        });
      }
    }
  }

  return subject;
}
