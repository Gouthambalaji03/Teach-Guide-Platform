# AGENTS.md — Instructions for Coding Agents

## Mission
Build the Teach Guide Platform according to `requirements.md`, `plan.md` and `implementation.md`. Treat those files as the source of truth. If requirements conflict, stop and ask for clarification rather than silently changing product behaviour.

## Working rules
1. Inspect the existing repository before editing. Do not overwrite working code without understanding it.
2. Implement in small, testable increments. State the intended files and acceptance criteria before large changes.
3. Prefer clear, maintainable TypeScript where practical. If the repository is JavaScript, do not perform a large unrequested migration.
4. Keep the frontend, backend, shared schemas and export pipeline modular.
5. Do not add dependencies without explaining why they are needed.
6. Never hard-code credentials, tokens, private keys or production URLs.
7. Update `.env.example` when introducing configuration.
8. Do not claim a feature works unless tests or a reproducible manual check support that claim.
9. Run relevant lint, type-check and test commands after changes; report failures honestly.
10. Keep docs aligned with implementation.

## Non-negotiable product invariants
- All active registered volunteers can read approved content.
- Editing permission is based on common collaboration (any active registered volunteer can create and edit chapters and sections) and strictly enforced by the server.
- Volunteers cannot approve or publish official content.
- Submitted review versions and approved versions are immutable.
- Saves must detect stale revisions and must not silently overwrite concurrent edits.
- Only selected approved revision IDs may be included in official exports.
- PDF and DOCX are generated from the same canonical book model, not by converting one format into the other.
- Private drafts and media are not publicly accessible by default.

## Security requirements
- Validate and authorise every write operation on the server.
- Sanitise pasted HTML and validate URLs.
- Validate uploaded file size, type and content.
- Use private storage and short-lived signed links where appropriate.
- Do not expose secrets or stack traces in production responses.
- Add tests for both allowed and denied permission cases.

## UI requirements
- Design for clarity, readability and low-friction content creation.
- Show workflow status, contributor presence, and save status clearly.
- Use semantic HTML, keyboard access, visible focus states and alt text.
- Avoid colour-only status indicators.
- Include loading, empty, success, conflict and error states.
- Make layouts usable on desktop and tablet, with mobile support for browsing and light edits.

## Definition of done
A task is complete only when:
- Acceptance criteria are met.
- Relevant tests are added or updated.
- Existing tests still pass, or failures are explicitly reported.
- Error and loading states are considered.
- Documentation is updated where needed.
- No secrets or generated temporary exports are committed.
