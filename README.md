# Teach Guide Platform

A collaborative web platform where volunteers across multiple centres create a comprehensive teaching guide for **Grade 10 Mathematics**, designed to scale to additional grades, subjects, academic years, and centres.

Volunteers browse all approved content, collaboratively create and edit chapters and sections, and submit their contributions for admin review. Administrators curate the curriculum, review submitted snapshots, approve content, and generate a consolidated teaching guidebook in print-ready **PDF** and editable **DOCX** formats.

---

## Table of Contents

- [Key Features](#key-features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Testing](#testing)
- [User Roles & Permissions](#user-roles--permissions)
- [Content Workflow](#content-workflow)
- [Publishing Pipeline](#publishing-pipeline)
- [Architecture Decisions](#architecture-decisions)
- [License](#license)

---

## Key Features

### Common Collaboration Model
- Any active registered volunteer can create chapters and sections across the entire guidebook — no assignment gates or ownership bottlenecks.
- All active registered volunteers can browse and read approved content.
- Contributions are tracked with automatic collaborator attribution.

### Rich-Text TipTap Editor
- Headings, bold, italic, bullet/ordered lists, blockquotes, links, and horizontal rules.
- Tables with row and column manipulation.
- Mathematical notation via custom LaTeX/KaTeX blocks with live rendering.
- Image upload, clipboard paste, and drag-and-drop with captions, alt text, and file size validation (max 10 MB).
- Debounced autosave with real-time status indicator (`Saving…`, `Saved`, `Unsaved changes`, `Conflict`).
- Revision history drawer with snapshot timestamps.

### Optimistic Concurrency Control
- Every save sends a `baseVersion` parameter checked server-side.
- Stale writes are rejected with HTTP 409 `REVISION_CONFLICT` — concurrent edits never silently overwrite each other.

### Admin Review Queue
- Submission freezes an immutable snapshot (`isImmutable: true`).
- Admins review the exact frozen revision: approve, request changes, or reject.
- Approval sets the snapshot as the canonical `currentApprovedRevision` for that section.
- All review decisions are recorded in an immutable audit trail.

### Dual-Engine Publishing Pipeline
- **PDF Renderer:** Headless Playwright/Chromium with print CSS paged media (`@page`, margins, running page numbers, typography).
- **DOCX Renderer:** Native Microsoft Word document generator (`docx` npm library) with styled headings, tables, formulas, and page breaks.
- Both formats are generated **independently** from a shared **canonical book model** — never by converting one format into the other.
- Only approved revision IDs are included in official exports; unapproved drafts are strictly excluded.

### User & Account Management
- Admin-managed user accounts with active/suspended status.
- First registered user is auto-bootstrapped as Admin; subsequent users register as Volunteer.
- Suspended users are immediately denied all write operations and draft views.

---

## Architecture

The platform is a **modular monolith**:

- **Frontend:** React 18 SPA with Vite, TypeScript, and Tailwind CSS.
- **Backend:** Express.js REST API with modular domain modules.
- **Database:** MongoDB with Mongoose ODM.
- **Media Storage:** Private local filesystem or S3-compatible object storage.
- **Publishing:** Playwright (PDF) and `docx` (DOCX) from a shared canonical book model.
- **Testing:** Vitest + Supertest with an in-memory MongoDB server.

```mermaid
flowchart LR
    Client["React SPA<br/>(Vite + Tailwind)"]
    API["Express API<br/>(/api/v1)"]
    DB["MongoDB"]
    Storage["File Storage<br/>(Local / S3)"]
    Playwright["Playwright<br/>(PDF)"]
    DocxLib["docx lib<br/>(DOCX)"]

    Client --> API
    API --> DB
    API --> Storage
    API --> Playwright
    API --> DocxLib
```

---

## Tech Stack

| Layer       | Technology                                                       |
|-------------|------------------------------------------------------------------|
| Frontend    | React 18, TypeScript, Vite 6, Tailwind CSS 3, TipTap, KaTeX, Lucide React |
| Backend     | Node.js (≥ 18), Express 4, Mongoose 8, JWT (jsonwebtoken)       |
| Database    | MongoDB                                                          |
| Editor      | TipTap / ProseMirror with custom math and image extensions       |
| PDF Export  | Playwright (headless Chromium)                                   |
| DOCX Export | `docx` npm library (native OpenXML)                              |
| Security    | Helmet, bcryptjs, sanitize-html, CORS, JWT Bearer auth           |
| File Upload | Multer with UUID storage keys                                    |
| Testing     | Vitest, Supertest, mongodb-memory-server                         |

---

## Repository Structure

```text
Teach Guide Platform/
├── client/                          # React + Vite + TypeScript + Tailwind CSS SPA
│   ├── src/
│   │   ├── components/              # Navbar, StatusBadge
│   │   ├── context/                 # AuthContext (JWT session management)
│   │   ├── features/
│   │   │   ├── auth/                # AuthModal (Sign In / Register)
│   │   │   ├── contributions/       # MyContributionsView (personal drafts & history)
│   │   │   ├── curriculum/          # CurriculumManagerView (structure management)
│   │   │   ├── dashboard/           # DashboardView (metrics, progress, quick actions)
│   │   │   ├── editor/              # SectionEditorView (TipTap, LaTeX math, autosave)
│   │   │   ├── library/             # GuideLibraryView (curriculum navigator)
│   │   │   ├── publishing/          # PublishingCentreView (PDF & DOCX export)
│   │   │   ├── reader/              # ApprovedReaderView (read-only approved content)
│   │   │   ├── reviews/             # ReviewQueueView (admin moderation & snapshot diffs)
│   │   │   └── users/               # UserManagementView (admin account management)
│   │   └── services/                # Typed ApiService client (api.ts)
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
├── server/                          # Express.js API
│   ├── src/
│   │   ├── config/                  # env.js (environment), db.js (MongoDB connection)
│   │   ├── middleware/              # auth.js (JWT + role guards), errorHandler.js, requestId.js
│   │   ├── modules/
│   │   │   ├── auth/                # authController, authRoutes, permissionService
│   │   │   ├── users/               # User model, controller, routes
│   │   │   ├── subjects/            # Subject model, controller, Grade 10 Math seeder
│   │   │   ├── chapters/            # Chapter model, controller, routes
│   │   │   ├── sections/            # Section model, controller, routes
│   │   │   ├── contributions/       # Contribution model (drafts, concurrency, revisions)
│   │   │   ├── revisions/           # Revision model (immutable snapshots)
│   │   │   ├── reviews/             # Review model, queue, approvals & change requests
│   │   │   ├── media/               # Media model, storage service, upload & streaming
│   │   │   ├── exports/             # Canonical book model, PDF & DOCX renderers
│   │   │   └── audit/               # Immutable audit log model & service
│   │   ├── app.js                   # Express app setup, middleware, route mounting
│   │   └── server.js                # Server entry point, DB connection, graceful shutdown
│   ├── tests/                       # Vitest + Supertest integration tests
│   ├── uploads/                     # Local file storage directory
│   ├── tmp/exports/                 # Temporary export output directory
│   ├── vitest.config.js
│   └── package.json
├── shared/                          # Shared constants used by both client and server
│   └── constants/
│       ├── roles.js                 # ROLES (volunteer, admin), ACCOUNT_STATUS
│       └── workflow.js              # WORKFLOW_STATUS, EXPORT_FORMAT, EXPORT_STATUS
├── scripts/
│   └── dev.js                       # Concurrent dev server launcher (backend + frontend)
├── docs/
│   ├── architecture.md              # Architecture Decision Records (ADRs)
│   └── definition-of-done.md        # Release criteria and DoD checklist
├── .env.example                     # Environment variable template
├── package.json                     # Root workspace scripts
├── requirements.md                  # Product requirements document
├── plan.md                          # Delivery plan and phased roadmap
├── implementation.md                # Engineering playbook and implementation guide
└── AGENTS.md                        # Instructions for coding agents
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18.x (tested with Node v22.17)
- **MongoDB** running locally on `localhost:27017` or accessible via `MONGODB_URI`

### 1. Clone the Repository

```bash
git clone <repository-url>
cd "Teach Guide Platform"
```

### 2. Configure Environment

Copy the environment template and edit as needed:

```bash
cp .env.example .env
```

At minimum, set a strong `SESSION_SECRET`. See [Environment Variables](#environment-variables) for the full reference.

### 3. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
cd ..
```

### 4. Start the Application

**Option A — Both servers concurrently (recommended):**

```bash
npm run dev
```

This starts backend and frontend together via `scripts/dev.js`.

**Option B — Separately:**

```bash
# Terminal 1: Backend API
npm run dev:server

# Terminal 2: Frontend dev server
npm run dev:client
```

### 5. Access the Application

| Service           | URL                                       |
|-------------------|-------------------------------------------|
| Frontend          | http://localhost:5173                      |
| Backend API       | http://localhost:4000                      |
| Health Check      | http://localhost:4000/api/v1/health        |

### 6. First-Time Setup

1. **Register the first account** — it is automatically bootstrapped as **Admin**.
2. Open the **Dashboard** and click **Seed Grade 10 Mathematics Pilot** to populate the curriculum with 9 chapters and 50+ section templates.
3. Register additional accounts — they are created as **Volunteer** by default.

---

## Environment Variables

| Variable                  | Default                                    | Description                                    |
|---------------------------|--------------------------------------------|------------------------------------------------|
| `NODE_ENV`                | `development`                              | Runtime environment                            |
| `PORT`                    | `4000`                                     | Backend server port                            |
| `CLIENT_ORIGIN`           | `http://localhost:5173`                     | Allowed CORS origin for the frontend           |
| `MONGODB_URI`             | `mongodb://localhost:27017/teach_guide`     | MongoDB connection string                      |
| `SESSION_SECRET`          | *(required)*                                | JWT signing secret — use a long random string  |
| `STORAGE_PROVIDER`        | `local`                                    | Storage backend: `local` or `s3`               |
| `STORAGE_BUCKET`          | `teach-guide-assets`                       | S3 bucket name (when `STORAGE_PROVIDER=s3`)    |
| `STORAGE_REGION`          | —                                          | S3 region (when `STORAGE_PROVIDER=s3`)         |
| `STORAGE_ENDPOINT`        | —                                          | Custom S3 endpoint (MinIO, R2, etc.)           |
| `STORAGE_ACCESS_KEY_ID`   | —                                          | S3 access key ID                               |
| `STORAGE_SECRET_ACCESS_KEY`| —                                         | S3 secret access key                           |
| `EXPORT_TEMP_DIR`         | `./tmp/exports`                            | Temporary directory for export file generation |
| `MAX_UPLOAD_BYTES`        | `10485760` (10 MB)                         | Maximum file upload size in bytes              |
| `MAX_EXPORT_CHAPTERS`     | `100`                                      | Maximum chapters per export                    |

---

## API Reference

All endpoints are prefixed with `/api/v1`. Authenticated endpoints require a `Bearer` token in the `Authorization` header.

### Authentication

| Method | Endpoint              | Auth     | Description                          |
|--------|-----------------------|----------|--------------------------------------|
| POST   | `/auth/register`      | None     | Register a new account               |
| POST   | `/auth/login`         | None     | Sign in and receive JWT              |
| GET    | `/auth/me`            | Required | Get current authenticated user       |

### Subjects

| Method | Endpoint                | Auth     | Description                          |
|--------|-------------------------|----------|--------------------------------------|
| GET    | `/subjects`             | Required | List all subjects                    |
| GET    | `/subjects/:id`         | Required | Get subject with its chapters        |
| POST   | `/subjects/seed/grade10`| Admin    | Seed Grade 10 Mathematics pilot      |

### Chapters

| Method | Endpoint                        | Auth       | Description                          |
|--------|---------------------------------|------------|--------------------------------------|
| GET    | `/chapters`                     | Required   | List chapters (optional `?subjectId=`)  |
| GET    | `/chapters/:id`                 | Required   | Get chapter with its sections        |
| POST   | `/chapters`                     | Active     | Create a new chapter                 |
| PATCH  | `/chapters/:id`                 | Active     | Update chapter title/order           |

### Sections

| Method | Endpoint                        | Auth       | Description                          |
|--------|---------------------------------|------------|--------------------------------------|
| GET    | `/sections/:id`                 | Required   | Get section details                  |
| POST   | `/sections`                     | Active     | Create a new section                 |
| PATCH  | `/sections/:id`                 | Active     | Update section metadata              |

### Contributions & Drafts

| Method | Endpoint                             | Auth       | Description                              |
|--------|--------------------------------------|------------|------------------------------------------|
| GET    | `/contributions/my`                  | Required   | List current user's contributions        |
| GET    | `/sections/:id/contributions`        | Required   | Get contribution for a section           |
| GET    | `/contributions/:id`                 | Required   | Get a specific contribution              |
| PATCH  | `/contributions/:id`                 | Active     | Autosave draft (sends `baseVersion`)     |
| POST   | `/contributions/:id/submit`          | Active     | Submit draft for review (freezes snapshot) |
| GET    | `/contributions/:id/revisions`       | Required   | Get revision history                     |

### Reviews (Admin Only)

| Method | Endpoint                             | Auth    | Description                              |
|--------|--------------------------------------|---------|------------------------------------------|
| GET    | `/reviews/queue`                     | Admin   | List pending review submissions          |
| POST   | `/contributions/:id/approve`         | Admin   | Approve a submitted snapshot             |
| POST   | `/contributions/:id/request-changes` | Admin   | Request changes on a submission          |
| POST   | `/contributions/:id/reject`          | Admin   | Reject a submission                      |

### Media

| Method | Endpoint                | Auth       | Description                              |
|--------|-------------------------|------------|------------------------------------------|
| POST   | `/media/upload`         | Active     | Upload a file (multipart/form-data)      |
| GET    | `/media/:id/stream`     | Required   | Stream an uploaded file (authenticated)  |

### Exports (Admin Only)

| Method | Endpoint                        | Auth    | Description                              |
|--------|---------------------------------|---------|------------------------------------------|
| GET    | `/exports`                      | Admin   | List export history                      |
| POST   | `/exports`                      | Admin   | Generate PDF or DOCX export              |
| GET    | `/exports/:id/download`         | Admin   | Download a completed export file         |
| GET    | `/exports/preview/canonical`    | Admin   | Preview canonical book model             |

### Users (Admin Only)

| Method | Endpoint                | Auth    | Description                              |
|--------|-------------------------|---------|------------------------------------------|
| GET    | `/users`                | Admin   | List users with optional filters         |
| PATCH  | `/users/:id/status`     | Admin   | Update user account status               |
| PATCH  | `/users/:id/role`       | Admin   | Update user role                         |

---

## Testing

The project uses **Vitest** with **Supertest** for integration testing and **mongodb-memory-server** for an isolated in-memory database per test run.

### Run Tests

```bash
# From the project root
npm test

# Or from the server directory
cd server && npx vitest run
```

### Test Suites

| Test File                                | Tests | Coverage                                                  |
|------------------------------------------|------:|-----------------------------------------------------------|
| `permissionService.test.js`              |  16   | Common collaboration rules, allowed & denied cases        |
| `auth.test.js`                           |  15   | Registration, admin bootstrapping, password hashing, JWT  |
| `curriculumAndCollaboration.test.js`     |  11   | Pilot seeding, volunteer chapter/section creation & editing |
| `contributionsAndConcurrency.test.js`    |   6   | Autosave, optimistic conflict 409, immutable submission   |
| `adminReviewWorkflow.test.js`            |   4   | Review queue, change requests, approvals                  |
| `mediaStorage.test.js`                   |   3   | Upload, type validation, private streaming                |
| `publishingAndExports.test.js`           |   3   | Canonical model, PDF generation, DOCX generation          |
| **Total**                                | **58**| **7 test suites**                                         |

---

## User Roles & Permissions

The platform uses a **Common Collaboration Model** enforced by a centralized [`permissionService.js`](file:///c:/Users/26gou/Teach%20Guide%20Platform/server/src/modules/auth/permissionService.js):

| Capability                          | Volunteer (Active) | Admin |
|-------------------------------------|:------------------:|:-----:|
| Register and sign in                | ✅                  | ✅    |
| Browse chapters and approved content| ✅                  | ✅    |
| Create chapters and sections        | ✅                  | ✅    |
| Edit drafts (any section)           | ✅                  | ✅    |
| Upload images and media             | ✅                  | ✅    |
| Submit drafts for review            | ✅                  | ✅    |
| View review feedback                | ✅                  | ✅    |
| Approve / reject submissions        | ❌                  | ✅    |
| Manage user accounts                | ❌                  | ✅    |
| Seed curriculum pilot               | ❌                  | ✅    |
| Generate official exports           | ❌                  | ✅    |

> **Suspended users** are immediately denied all write operations, draft views, and content browsing.

---

## Content Workflow

```mermaid
stateDiagram-v2
    [*] --> draft: Volunteer creates/edits
    draft --> submitted: Volunteer submits
    submitted --> in_review: Admin begins review
    in_review --> approved: Admin approves
    in_review --> changes_requested: Admin requests changes
    in_review --> rejected: Admin rejects
    submitted --> changes_requested: Admin requests changes
    submitted --> rejected: Admin rejects
    changes_requested --> submitted: Volunteer revises & resubmits
    rejected --> submitted: Volunteer revises & resubmits
    approved --> [*]
```

**Key invariants:**
- **Submission** creates an immutable revision snapshot — the exact content the admin reviews.
- **Draft editing is locked** while content is under review (`submitted` or `in_review`).
- **Changes requested** unlocks the section for new revision increments.
- **Approval** sets the snapshot as the canonical `currentApprovedRevision` for that section.
- **Saves** always send a `baseVersion`; the server rejects stale writes with HTTP 409 `REVISION_CONFLICT`.

---

## Publishing Pipeline

Official exports are generated from a **canonical book model** — a renderer-neutral JSON tree built exclusively from approved revision IDs:

1. Admin opens the **Publishing Centre** and selects subject, edition title, and format (PDF or DOCX).
2. The server builds the canonical model: ordered chapters → sections → parsed TipTap blocks (headings, paragraphs, lists, tables, images, equations).
3. **Unapproved drafts are strictly excluded.** Missing required sections generate warnings.
4. The renderer generates the output:
   - **PDF:** Playwright headless Chromium with print CSS, `@page` rules, margins, page numbers, and clean typography.
   - **DOCX:** Native OpenXML document via the `docx` library with heading styles, formatted tables, and embedded images.
5. The export is recorded with status, file size, storage key, and the approved version manifest.

---

## Architecture Decisions

| ADR | Decision | Rationale |
|-----|----------|-----------|
| 001 | Modular monolith for MVP | Simpler development, deployment, and debugging for an early-stage platform |
| 002 | Structured TipTap JSON as source of truth | Preserves semantic structure; enables multiple renderers |
| 003 | Immutable submitted and approved revisions | Prevents draft mutations from changing reviewed or published content |
| 004 | Common Collaboration Model | Maximizes collaborative participation without assignment bottlenecks |
| 005 | Canonical model for publishing | Independent PDF/DOCX generation avoids unreliable format conversion |
| 006 | Object storage for media | Better lifecycle, access control, and scalability than database-embedded blobs |

Full ADRs are documented in [`docs/architecture.md`](file:///c:/Users/26gou/Teach%20Guide%20Platform/docs/architecture.md).

---

## Available Scripts

| Command              | Description                                               |
|----------------------|-----------------------------------------------------------|
| `npm run dev`        | Start backend and frontend concurrently                   |
| `npm run dev:server` | Start only the backend (Express API on port 4000)         |
| `npm run dev:client` | Start only the frontend (Vite dev server on port 5173)    |
| `npm test`           | Run the full server integration test suite                |
| `npm run test:server`| Run server tests (alias)                                  |
| `npm run build:client`| Build the frontend for production                        |

---

## License

UNLICENSED — Private project.
