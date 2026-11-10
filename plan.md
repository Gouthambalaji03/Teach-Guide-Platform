# Teach Guide Platform — Product and Delivery Plan

## 1. Product strategy

Deliver a reliable pilot before building advanced collaboration. The core value is a structured contribution workflow that turns distributed volunteer knowledge into one curated teaching guidebook.

### MVP priorities (Common Collaboration Model)
1. Common collaboration permission model (open volunteer creation and editing across chapters/sections).
2. Reliable rich-text editor with math blocks, tables, image handling, and autosave.
3. Optimistic concurrency control (`baseVersion`) to protect concurrent edits without assignment barriers.
4. Admin review queue with immutable snapshot freezing.
5. Dual PDF and DOCX generation from the same shared canonical book model.
6. Intuitive dashboards with progress indicators and guide coverage tracking.

### Deferred until after pilot
- Real-time simultaneous co-editing (WebSocket Operational Transformation/CRDT).
- AI content generation or automatic correctness scoring.
- Advanced analytics, gamification and native mobile apps.
- Complex multi-organisation tenancy if the initial deployment is for one programme.

## 2. Delivery phases

### Phase 0 — Discovery and setup
Deliverables:
- Confirm branding, deployment target and registration policy.
- Turn the supplied Teach Guide Format into editable seed templates (Grade 10 Mathematics pilot).
- Define the content schema and Common Collaboration permission matrix.
- Establish repository, linting, formatting, environment management and test harness.

Exit criteria:
- Product decisions and Common Collaboration model documented.
- Architecture approved.
- Local development environment boots with `npm run dev`.

### Phase 1 — Foundation & Common Collaboration
Deliverables:
- React/Vite/Tailwind frontend.
- Express API and MongoDB connection.
- Authentication, bootstrap admin, and role enforcement.
- Subjects, chapters, sections, and common collaboration permissions.
- Admin pilot seed flow (Grade 10 Mathematics: 9 chapters + 50+ sections).
- Open chapter and section creation by active registered volunteers.

Exit criteria:
- Any active registered volunteer can create chapters, create sections, and browse curriculum.
- Suspended and unauthenticated users are rejected.
- Comprehensive integration tests verify curriculum and permission rules.

### Phase 2 — Editor and contributions
Deliverables:
- TipTap editor with formatting, tables, links, image upload/paste and math support.
- Structured editor JSON schema with plain text indexing.
- Autosave, save state, retry handling and optimistic concurrency (`baseVersion` check returning HTTP 409).
- Contribution draft and revision history.
- Multiple active volunteers can collaboratively contribute to any section.

Exit criteria:
- Active volunteer can create, save, resume and submit content.
- Images remain available after refresh and login via secure streaming.
- Stale writes are rejected safely with conflict warnings.

### Phase 3 — Admin review
Deliverables:
- Review queue and immutable version preview.
- Commenting, request changes, approval, and rejection.
- Audit log for workflow transitions.
- Guide coverage and chapter completeness indicators.

Exit criteria:
- Only admins can approve or request changes.
- Review decision applies to an immutable submitted snapshot.
- Resubmission creates new draft increments while preserving audit history.

### Phase 4 — Publishing
Deliverables:
- Canonical book model and version manifest.
- HTML/print CSS templates and Playwright PDF renderer.
- DOCX renderer using the `docx` library.
- Export jobs, progress status, download authorization and export history.
- Incomplete-content warnings and preview.

Exit criteria:
- Both formats include the same approved content versions in the intended order.
- Images, tables, headings and page breaks are tested.
- Unapproved drafts are strictly excluded from publication manifests.

### Phase 5 — Pilot and hardening
Deliverables:
- Full test suite passing.
- Security and upload tests.
- Backup/restore verification.
- Accessibility and responsive review.
- Pilot with a volunteer group.

Exit criteria:
- All MVP acceptance criteria pass.
- Admins can complete the full review and export workflow cleanly.

## 3. Indicative timeline

For one experienced MERN developer, estimate 6–9 weeks for a pilot:
- Week 1: setup, authentication, curriculum structure and common collaboration model.
- Weeks 2–3: editor, media, autosave, revisions and collaborative contribution flow.
- Week 4: admin review and permissions.
- Weeks 5–6: PDF/DOCX publishing via canonical model.
- Weeks 7–9: testing, deployment, pilot and refinements.

## 4. UX and visual direction

Product personality:
- Calm, dependable, education-focused and collaborative.
- Prioritise readability and low-friction content creation over decorative effects.
- Avoid gamification in the MVP.

Design principles:
- Clear hierarchy: subject → chapter → section.
- Always show current role, content workflow state, and save state.
- Use consistent status labels: Draft, Submitted, In review, Changes requested, Approved, Rejected.
- Use a persistent editor toolbar and a distraction-reduced editing canvas.
- Keep primary actions explicit: Save status, Submit for review, Request changes, Approve, Export.
- Use responsive layouts and keyboard-accessible interactions.
- Make approved content visibly distinct from drafts without relying on colour alone.

Core screens:
1. Login/register/account recovery.
2. Volunteer dashboard (guide progress, active drafts, recent submissions).
3. Guide library and chapter overview (direct "Edit Section" button for any active volunteer).
4. Section editor (TipTap rich text, math blocks, media upload, autosave, submission).
5. My Contributions (personal drafts, collaborative edits, submission history).
6. Admin review queue (review submitted snapshots, comment, approve, request changes).
7. Guide structure manager (create chapters/sections).
8. Publishing centre and export history (PDF & DOCX generation).

## 5. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Volunteers overwrite each other | Optimistic concurrency control (`baseVersion`) returning 409 conflict warnings |
| Pasted content breaks formatting | Sanitise and normalise pasted HTML; validate TipTap JSON nodes |
| Images disappear in export | Persistent object storage, canonical media references and export preflight |
| Equations differ in PDF and DOCX | Canonical math notation rendered cleanly in both print CSS and DOCX equations |
| Unapproved content gets published | Export strictly from immutable approved revision IDs in manifest |
| Huge books make exports slow | Background export jobs, progress tracking and retry support |
| Admin review bottleneck | Clear review queue, filtering, and actionable feedback comments |
| Data loss | Immutable snapshots, revision history, and persistent database storage |

## 6. Release gates

Do not launch the pilot until:
- Permission matrix tests pass (Common Collaboration rules).
- Autosave and stale-write handling are verified (409 conflict detection).
- Upload validation and private-file access are tested.
- Approval snapshots are immutable.
- PDF and DOCX have been verified with representative curriculum content.
- Admin workflow is usable end-to-end.
