# Teach Guide Platform — Implementation Guide

This file is the engineering playbook for implementing the MVP based on the **Common Collaboration Model**. Follow the order below; do not build all UI screens against mock data and postpone the permission/version model.

## 1. Architecture decisions

- Use a modular monolith: React frontend, Express API, MongoDB, and private persistent media storage.
- Store editor documents as structured TipTap JSON with plain text indexing.
- Use stable IDs for subjects, chapters, sections, contributions, and revisions.
- Separate drafts from submitted review snapshots and approved versions.
- **Common Collaboration Model:** Every registered, active volunteer can create and edit chapters and sections across the entire guidebook without requiring chapter or section assignments.
- Prevent accidental concurrent overwrites via optimistic concurrency (`baseVersion` check returning HTTP 409 `REVISION_CONFLICT`).
- Build PDF and DOCX independently from one renderer-neutral canonical book model.
- Enforce all access rules and invariants strictly on the server.

## 2. Repository layout

```text
teach-guide/
  client/
    src/
      components/
      context/
      features/
        auth/
        dashboard/
        library/
        editor/
        reviews/
        publishing/
      services/
      styles/
  server/
    src/
      app.js
      server.js
      config/
      middleware/
      modules/
        auth/
        users/
        subjects/
        chapters/
        sections/
        contributions/
        revisions/
        reviews/
        media/
        exports/
        audit/
      utils/
  shared/
    schemas/
    constants/
  tests/
  docs/
  .env.example
  README.md
  AGENTS.md
  requirements.md
  plan.md
  implementation.md
```

## 3. Suggested domain model

### User
- `_id`
- `name`
- `email` (unique, normalised)
- `role`: `volunteer | admin`
- `accountStatus`: `active | suspended`
- `centreId` (optional)
- timestamps

### Subject
- `_id`
- `name`
- `grade`
- `academicYear`
- `status`
- timestamps

### Chapter
- `_id`
- `subjectId`
- `title`
- `slug`
- `order`
- `isCourseLevel` (boolean)
- `status`
- timestamps

### Section
- `_id`
- `chapterId`
- `title`
- `slug`
- `sectionType`: e.g. `chapter_overview`, `worked_examples`, `concept_summary`
- `order`
- `required` (boolean)
- `templateConfig` (includes default TipTap starter blocks)
- timestamps

### Contribution
- `_id`
- `sectionId`
- `authorId`
- `collaboratorIds` (array of User ObjectIds who collaborated on this draft)
- `currentDraftRevision` (ObjectId of latest mutable working draft revision)
- `currentApprovedRevision` (ObjectId of official approved immutable revision)
- `workflowStatus`: `draft | submitted | in_review | changes_requested | approved | rejected`
- timestamps

### Revision
- `_id`
- `contributionId`
- `version` (sequential integer: 1, 2, 3...)
- `contentJson` (structured TipTap ProseMirror document)
- `plainTextIndex` (extracted for full-text search)
- `createdBy` (User ObjectId)
- `createdAt`
- `submittedAt` (nullable date)
- `contentHash` (sha256 digest)
- `mediaRefs` (array of Media ObjectIds referenced in content)
- `isImmutable` (boolean: true once submitted or approved)

Submitted and approved revisions must not be mutated. Editing after approval creates a new draft revision increment.

### Review
- `_id`
- `contributionId`
- `revisionId`
- `reviewerId`
- `decision`: `approved | changes_requested | rejected`
- `comments`
- `createdAt`

### Media
- `_id`
- `storageKey`
- `originalFilename` (sanitised)
- `mimeType`
- `sizeBytes`
- `altText`
- `caption`
- `uploadedBy`
- timestamps

### Export
- `_id`
- `requestedBy`
- `subjectId`
- `editionTitle`
- `format`: `pdf | docx`
- `status`: `queued | processing | completed | failed`
- `manifest`: ordered list of chapter, section, and approved revision IDs
- `storageKey`
- `fileSizeBytes`
- timestamps

## 4. Permission policy (Common Collaboration Model)

Implement a central permission service (`permissionService.js`); do not duplicate ad-hoc role checks in every controller.

Rules:
1. Active registered users can read approved content across the entire guide.
2. Active registered volunteers can browse working drafts and collaborate on any section.
3. Any active registered volunteer or admin can create chapters and sections.
4. Any active registered volunteer or admin can edit drafts and save updates, provided the content is not currently frozen under review (`submitted` or `in_review`).
5. A volunteer cannot approve official content or publish official editions.
6. Only admins can review/approve/reject submitted snapshots and publish official editions.
7. Saves must detect stale revisions (`baseVersion` check) and must not silently overwrite concurrent edits.
8. Suspended users are immediately denied all write operations and draft views.

Helper methods:
- `isActiveUser(user)`
- `isAdmin(user)`
- `canReadContribution(user, contribution)`
- `canCreateChapter(user)`
- `canCreateSection(user)`
- `canEditContribution(user, contribution)`
- `canSubmitContribution(user, contribution)`
- `canReviewContribution(user)`
- `canPublish(user)`

## 5. Workflow implementation

States:
- `draft → submitted → in_review → approved`
- `submitted / in_review → changes_requested → submitted`
- `submitted / in_review → rejected`

Rules:
- Submission freezes an immutable snapshot (`isImmutable: true`).
- Draft editing is locked while under review.
- Admin decision applies to that frozen revision snapshot, not to a moving pointer.
- Requested changes unlock the section for revision increments (`version + 1`).
- Approval sets the snapshot as the canonical `currentApprovedRevision` for that section.
- Official export query includes strictly approved revision IDs in the manifest.

## 6. Rich-text editor

Use TipTap/ProseMirror with:
- Headings (levels 1-3), Paragraphs, Bold, Italic, BulletList, OrderedList, Blockquote, CodeBlock, HorizontalRule.
- Tables (`Table`, `TableRow`, `TableHeader`, `TableCell`).
- Custom Image node with alt text and caption.
- Custom Math block for LaTeX equations.
- Autosave with debouncing, sending `baseVersion`.
- On 409 `REVISION_CONFLICT`, display a prominent conflict resolution banner prompting the volunteer to reload and merge latest changes.

## 7. Media storage strategy

- Authenticated multipart upload endpoint (`POST /api/v1/media/upload`).
- Server validates file MIME type (JPEG, PNG, WEBP, GIF, SVG) and max file size (10MB).
- Stores file in local private storage or cloud object storage using random UUID keys.
- Serves media via authenticated streaming endpoint (`GET /api/v1/media/:id/stream`).
- Content references media by ID/stream path, avoiding base64 data bloat.

## 8. API conventions

- Prefix: `/api/v1`
- Consistent JSON envelope with status and error codes.
- Validate request bodies and route params using shared validation logic.
- Standard HTTP status codes (200, 201, 400, 401, 403, 404, 409, 500).

Core Endpoints:
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `POST /api/v1/subjects/seed/grade10` (Admin only)
- `GET /api/v1/subjects`
- `GET /api/v1/chapters`
- `POST /api/v1/chapters` (Active volunteers & admins)
- `PATCH /api/v1/chapters/:id` (Active volunteers & admins)
- `GET /api/v1/chapters/:id`
- `POST /api/v1/sections` (Active volunteers & admins)
- `PATCH /api/v1/sections/:id` (Active volunteers & admins)
- `GET /api/v1/sections/:id`
- `GET /api/v1/sections/:id/contributions`
- `PATCH /api/v1/contributions/:id` (Optimistic concurrency autosave)
- `POST /api/v1/contributions/:id/submit` (Freeze immutable snapshot)
- `GET /api/v1/contributions/:id/revisions`
- `GET /api/v1/reviews/queue` (Admin only)
- `POST /api/v1/contributions/:id/approve` (Admin only)
- `POST /api/v1/contributions/:id/request-changes` (Admin only)
- `POST /api/v1/contributions/:id/reject` (Admin only)
- `POST /api/v1/media/upload`
- `GET /api/v1/media/:id/stream`
- `POST /api/v1/exports` (Admin only)
- `GET /api/v1/exports`
- `GET /api/v1/exports/:id/download` (Admin only)

## 9. Book generation & Publishing

### Canonical book model
Transforms approved section revisions into an intermediate renderer-neutral JSON tree:
- Subject & Edition metadata
- Ordered chapters and sections
- Structured blocks: headings, paragraphs, lists, tables, images, and math equations

### PDF renderer
- Playwright headless Chromium engine renders canonical HTML template.
- High-quality print CSS: `@page` rules, margins, running headers/footers, and page numbers.

### DOCX renderer
- Native OpenXML document tree constructed via `docx` npm library.
- Maps semantic headings to Word Heading 1-3 styles, renders formatted tables, and embeds images.

## 10. Testing strategy

- Unit & integration tests in `server/tests/`:
  - `auth.test.js`: Bootstrap admin, volunteer registration, JWT, and suspension.
  - `permissionService.test.js`: Common collaboration rules, allowed and denied cases.
  - `curriculumAndCollaboration.test.js`: Pilot seeding, volunteer chapter/section creation and editing.
  - `contributionsAndConcurrency.test.js`: Collaborative draft editing, 409 conflict detection, and submission freeze.
  - `adminReviewWorkflow.test.js`: Admin review queue, request changes lifecycle, and approval gating.
  - `publishingAndExports.test.js`: Dual PDF/DOCX generation from canonical model, manifest verification.
  - `mediaStorage.test.js`: Secure file upload and authenticated streaming.
