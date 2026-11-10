# Architecture Decision Record

## ADR-001: Modular monolith for MVP
**Decision:** One Express backend with domain modules.

**Reason:** Easier local development, deployment and debugging for an early-stage platform. Export generation can be moved to a worker later.

## ADR-002: Structured editor documents
**Decision:** Store TipTap JSON as the editable source of truth.

**Reason:** Preserves semantic structure and enables different renderers. Sanitised HTML is a rendering output, not the canonical content store.

## ADR-003: Immutable submitted and approved revisions
**Decision:** Every submission references an immutable revision ID. Approval attaches to that exact revision.

**Reason:** Prevents moving drafts from changing what an admin reviewed or what was published.

## ADR-004: Common Collaboration Model
**Decision:** Every registered active volunteer can create and edit chapters and sections across the entire guidebook without requiring chapter or section assignments. Active registered volunteers can browse approved content and collaborate on working drafts. Accidental overwrites are prevented by server-enforced optimistic concurrency (`baseVersion` check returning HTTP 409 `REVISION_CONFLICT`).

**Reason:** Maximizes collaborative participation across volunteer teachers without administrative bottlenecks, while protecting data integrity through optimistic concurrency and requiring administrative review before content is officially published.

## ADR-005: Canonical model for publishing
**Decision:** Generate PDF and DOCX independently from a renderer-neutral canonical book model.

**Reason:** Preserves document structure and avoids unreliable PDF-to-DOCX conversion.

## ADR-006: Object storage for media
**Decision:** Store binary files in private persistent storage and metadata in MongoDB.

**Reason:** Better lifecycle, access control and scalability than embedding image data in database documents.
