# Definition of Done

A feature is ready when:
- Its acceptance criteria are met.
- Permissions are strictly enforced on the backend.
- Loading, empty, success, conflict and error states are handled.
- Relevant automated tests exist and pass.
- Keyboard and responsive behaviour are checked for UI changes.
- No secrets or private content are exposed.
- Documentation and `.env.example` are kept aligned.

## Release-critical end-to-end flow (Common Collaboration Model)
1. Admin seeds curriculum structure (Grade 10 Mathematics pilot).
2. Active registered volunteers browse approved content, create chapters/sections, and collaboratively edit section drafts without assignment gates.
3. Editor autosaves and protects concurrent edits via optimistic concurrency (`baseVersion` conflict detection).
4. Volunteer submits an immutable review snapshot.
5. Admin requests changes or approves that snapshot.
6. Admin exports official PDF and DOCX editions from canonical book model.
7. Outputs contain strictly approved revisions only.
8. Previous export manifest remains reproducible.
