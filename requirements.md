# Teach Guide Platform — Product Requirements

**Document status:** Baseline for MVP (Common Collaboration Model)  
**Product:** Collaborative Teach Guide  
**Primary pilot:** Grade 10 Mathematics teaching guide  
**Primary users:** Volunteers and administrators  
**Publishing outputs:** PDF and editable DOCX

## 1. Product vision

Build a shared, open collaborative workspace where volunteers across centres can create and improve a high-quality teaching guide. Any active registered volunteer can create and edit chapters and sections, browse all approved content, and submit contributions for administrator review. Administrators curate approved content and generate the complete official guidebook.

The platform is not merely a file-upload repository. Content is stored in structured chapters and sections, edited in a browser-based rich-text editor, reviewed through an immutable snapshot workflow, and assembled into consistent documents.

## 2. Goals

1. Centralise teaching knowledge contributed collaboratively by volunteers across centres.
2. Make approved content discoverable to every registered volunteer.
3. Support common collaborative content creation—any active volunteer can create chapters, create sections, and collaborate on drafts without waiting for manual assignment delegation.
4. Make it easy to paste formatted text and insert images, tables, equations, links and teaching resources.
5. Protect drafts and prevent silent overwrites through optimistic concurrency (`baseVersion` checking).
6. Establish admin review and approval before content enters the official published guide.
7. Generate a consolidated PDF and an editable DOCX from the same approved content snapshot via a shared canonical book model.
8. Start with Grade 10 Mathematics and support future grades, subjects, academic years and centres.

## 3. Non-goals for the MVP

- Google Docs-style real-time simultaneous character-by-character Operational Transformation/CRDT editing.
- AI-generated teaching content.
- Native mobile applications.
- Public anonymous editing (active authentication is strictly required).
- Complex gamification or advanced analytics.
- Automatic proof that submitted material is factually correct or copyright-cleared.

## 4. User roles & Permissions (Common Collaboration Model)

### Volunteer (Active Registered)
- Register and sign in.
- Browse all chapters and read all approved content.
- Create chapters and sections across the curriculum.
- Collaborate on drafts across any section (no chapter/section assignment gates required).
- Add text, upload/paste images, and insert rich content (equations, tables, callouts).
- Save working drafts, resume later, and resolve concurrent editing conflicts via optimistic concurrency warnings.
- Submit section drafts for administrator review (freezes an immutable snapshot).
- View review feedback, revise drafts when changes are requested, and resubmit.
- Cannot approve or publish official content.

### Admin
- All volunteer capabilities.
- Seed curriculum structures and manage subjects and academic years.
- Review submitted versions in the central review queue: comment, request changes, approve, or reject.
- Manage user accounts, centres, and account statuses (active, suspended).
- View audit events and platform activity.
- Configure book metadata, chapter ordering, and export scope.
- Generate and download official PDF and DOCX editions from canonical approved snapshots.

## 5. Information architecture

Recommended navigation:
- Dashboard (overview of guide progress, recent contributions, and pending reviews)
- Guide Library
  - Subject / Grade / Academic Year
  - Course-Level Guide (14 core pedagogical blueprints)
  - Chapters (8 core subject chapters + volunteer-added chapters)
  - Chapter Sections (14 standard pedagogical templates + custom sections)
- My Contributions (active drafts, pending submissions, revision history)
- Review Queue (admin only: inspect submitted snapshots, comment, approve, request changes)
- Publishing Centre (admin only: generate PDF & DOCX from canonical book model)
- User Management (admin only: view volunteers, manage account status)

## 6. Functional requirements

### FR-01 Authentication and accounts
- Users can register, sign in, sign out and view their profile.
- First registered user automatically bootstraps as Admin; subsequent users register as Volunteer.
- Account status can be active or suspended. Suspended users are immediately denied access to write operations and draft views.
- The server enforces roles and permissions on every protected operation.

### FR-02 Browse and search
- Registered volunteers can browse all subjects, chapters and sections across the guide.
- Approved content is readable by all registered volunteers.
- Active volunteers can view working collaborative drafts; unauthenticated visitors and suspended users are denied.
- Users can search chapter/section titles and content via plain text search indexing.

### FR-03 Common Collaboration Model
- Every registered, active volunteer can create new chapters and sections without assignment bottlenecks.
- Any active volunteer can initialize and contribute to working drafts on any section.
- Collaborators on each draft are automatically tracked in the contribution record.
- Chapter and section reordering and title updates are open to active volunteers.
- Volunteers do NOT need chapter assignments or section assignments.

### FR-04 Rich-text editor
- Support headings, paragraphs, bold, italic, lists, quotations, links, tables and horizontal rules.
- Support copy/paste from common document editors while sanitising pasted HTML.
- Support image upload, clipboard image paste, drag-and-drop, captions, alt text, and alignment.
- Support mathematical notation using dedicated Math / LaTeX editor blocks.
- Support autosave with visible save status (saved, saving, conflict, error).
- Content is stored as structured TipTap editor JSON, with plain text extraction for indexing.

### FR-05 Media handling
- Images and attachments are stored in persistent private local/cloud storage.
- Database records store media metadata, MIME types, and file hashes.
- Validate file size (max 10MB) and MIME type; reject unsafe executables and scripts.
- Media files are authenticated and streamed securely through `/api/v1/media/:id/stream`.

### FR-06 Contributions and versioning
- Volunteers can create contributions for any section.
- Every save uses `baseVersion` optimistic concurrency checks to detect stale concurrent edits and return HTTP 409 `REVISION_CONFLICT`.
- Submission creates an immutable review snapshot (`isImmutable: true`).
- Draft editing is locked while content is under review (`submitted` or `in_review`).
- Changes requested by admin unlock the section for further revision increments.

### FR-07 Review workflow
- Required states: `draft`, `submitted`, `in_review`, `changes_requested`, `approved`, `rejected`.
- Admins can comment, request changes, approve or reject submitted snapshots.
- Volunteers cannot approve official content.
- Approval sets the snapshot as the canonical `currentApprovedRevision` for that section.
- Every review decision records reviewer, timestamp, and review comments in the audit trail.

### FR-08 Publishing and export
- Admin can choose subject, edition title, and target format (PDF or DOCX).
- Dual export renderers build independently from a shared canonical book model.
- PDF generated via headless Playwright engine with print CSS, page numbers, running headers, and clean typography.
- DOCX generated structurally using the `docx` library with hierarchical styles, tables, and embedded images.
- Unapproved drafts and incomplete work are excluded from official publication manifests.
- Warn about missing required sections in the export response.
- Exports are recorded with status, file size, storage keys, and approved version manifests.

### FR-09 Dashboard and progress
- Shows guide coverage percentage across chapters and sections.
- Highlights sections needing attention, recent drafts, and review feedback.
- Admin dashboard provides review queue metrics and publication history.

### FR-10 Audit and administration
- Log significant events: chapter/section creation, draft saves, submissions, review decisions, exports, and account suspensions.
- Store actor ID, action type, entity ID, and timestamp.

## 7. Core user journeys

### Journey A: Volunteer contribution
1. Volunteer signs in.
2. Browses Guide Library and selects a chapter and section.
3. Reads existing approved content or opens the working draft editor.
4. Adds explanations, worked examples, formulas, and diagrams; autosave keeps draft current.
5. If another volunteer saved changes concurrently, system prompts to reload and review latest changes.
6. Submits draft for review when ready (snapshot freezes).
7. If admin requests changes, volunteer reviews feedback, updates draft, and resubmits.

### Journey B: Collaborative chapter enhancement
1. Volunteer identifies an opportunity for a new worked example section or new chapter.
2. Creates chapter/section directly from the Guide Library.
3. Fellow volunteers immediately see the new section and can contribute content collaboratively.

### Journey C: Admin review and publishing
1. Admin opens review queue and inspects frozen submitted snapshot.
2. Admin approves with comments or requests revisions with actionable guidance.
3. Once curriculum coverage is complete, admin opens Publishing Centre.
4. Admin triggers PDF or DOCX generation.
5. Downloadable guidebook is compiled from canonical approved snapshots and archived in publication history.

## 8. Non-functional requirements

- Responsive desktop-first UI with tablet and mobile browsing support.
- Accessibility: semantic HTML5, keyboard navigation, visible focus indicators, and alt text.
- Security: server-side JWT authentication, strict RBAC, sanitized inputs, and private media storage.
- Reliability: resilient optimistic concurrency, transactional state changes, and immutable review snapshots.
- Performance: lightweight pagination and modular component loading.

## 9. MVP acceptance criteria

- A registered active volunteer can read all approved chapters and sections.
- An active volunteer can create chapters, create sections, and collaboratively edit drafts without assignment gates.
- Suspended users cannot create content, edit drafts, or browse working drafts.
- Concurrent edits on the same section detect stale base versions and reject silent overwrites with HTTP 409 `REVISION_CONFLICT`.
- Volunteers cannot approve official content or trigger official exports.
- Admin review queue displays submitted snapshots and supports approve/request-changes actions.
- Official PDF and DOCX editions are generated from the shared canonical model using approved revision IDs only.
- All unit, integration, and security tests pass cleanly.
