# MCQ Management - Product Spec

## Overview

This document outlines the product requirements for the MCQ Management feature. MCQ Management enables teachers to create, edit, delete, and preview multiple choice questions as part of the QuizMaker platform. This feature provides a personal library where educators can manage their own questions with preview and attempt tracking capabilities.

After login, the MCQ listing page (`/mcqs`) is the landing page for all authenticated users.

---

## Notes for AI Agents

When working with this product spec:

1. **Read the YAML first**: Always read the companion `shared-memory/01_product/mcq/mcq_management_features.yaml` to get current feature specifications
2. **Update phase status**: Mark phases as created, in_progress, or completed as work progresses
3. **Add new features to YAML**: When adding features, update the YAML file first, then update this document
4. **Sync files**: Keep this document and the YAML file in sync
5. **Use code references**: Format `filepath:line-number` when citing code

---

## Feature Scope

### In Scope

- Create MCQs with title, description, question, and 2-6 answer choices
- Edit existing MCQs including question text and answer choices
- Delete MCQs with cascade deletion of related data
- View list of user's MCQs with search and pagination
- Preview MCQs in quiz-taking interface
- Record and track user attempts on MCQs
- Enforce user ownership (users can only manage their own MCQs)
- Validate exactly one correct answer per MCQ

### Out of Scope

- Sharing MCQs between users
- Full quiz/assessment creation
- Bulk import/export of MCQs
- Analytics and reporting
- Categories or tagging system
- MCQ templates
- Collaboration features

---

## Feature Reference

**Feature definitions are maintained in**: `shared-memory/01_product/mcq/mcq_management_features.yaml`

The YAML file contains structured feature specifications including:

- Feature name and type (ui feature, api feature, security feature)
- Input/output contracts
- Validation rules
- Error codes
- Status (created, in_progress, completed)

AI agents should read the YAML file for specific implementation details.

---

## Feature Categories

### UI Features
- MCQ creation and edit forms with dynamic choice management
- MCQ listing page with search and pagination
- MCQ preview interface (quiz-taking experience)
- Delete confirmation dialogs
- Located in: `app/mcqs/` and `components/mcq/`

### API Features
- CRUD operations for MCQs (create, read, update, delete)
- List MCQs with search and pagination
- Record and retrieve user attempts
- Located in: `app/api/mcqs/`

### Security Features
- User ownership enforcement
- Authorization checks on edit/delete operations
- Located in: `lib/services/mcq-service.ts`

---

## Implementation Phases

### Phase 1: Database Schema - completed

**Objective**: Set up database tables for MCQs, choices, and attempts

**Deliverables**:
- `migrations/0002_create_mcqs_tables.sql` — Three tables:
  - `mcqs` — `id`, `title`, `description`, `question`, `created_by` (FK → users), `created_at`, `updated_at`
  - `choices` — `id`, `mcq_id` (FK → mcqs, CASCADE), `choice_text`, `is_correct` (INTEGER 0/1), `order_index`
  - `attempts` — `id`, `mcq_id` (FK → mcqs, CASCADE), `user_id` (FK → users), `selected_choice_id` (FK → choices), `is_correct` (INTEGER 0/1), `attempted_at`
  - Indexes on `created_by`, `mcq_id`, `user_id` for query performance

### Phase 2: MCQ Backend Services - completed

**Objective**: Implement core MCQ business logic and API endpoints

**Deliverables**:

`src/lib/services/mcq-service.ts` — All business logic:
| Function | Description |
|----------|-------------|
| `createMCQ` | Validates input, inserts MCQ + choices, returns `MCQWithChoices` |
| `getMCQById` | Fetches MCQ + choices, enforces ownership |
| `getMCQByIdPublic` | Fetches MCQ + choices without ownership check (for preview) |
| `listMCQs` | Paginated list with optional keyword search on title/question |
| `updateMCQ` | Validates ownership, replaces all choices, updates MCQ |
| `deleteMCQ` | Validates ownership, deletes MCQ (cascade removes choices + attempts) |
| `recordAttempt` | Validates choice belongs to MCQ, records attempt with `is_correct` |
| `getAttempts` | Returns all attempts by user for a given MCQ |

`src/app/api/mcqs/route.ts`:
- `GET /api/mcqs` — List MCQs with `?search=`, `?page=`, `?limit=`
- `POST /api/mcqs` — Create new MCQ

`src/app/api/mcqs/[id]/route.ts`:
- `GET /api/mcqs/:id` — Get single MCQ with choices
- `PUT /api/mcqs/:id` — Update MCQ (ownership enforced)
- `DELETE /api/mcqs/:id` — Delete MCQ (ownership enforced)

`src/app/api/mcqs/[id]/attempts/route.ts`:
- `GET /api/mcqs/:id/attempts` — Get user's attempts for an MCQ
- `POST /api/mcqs/:id/attempts` — Submit an attempt with `{ selectedChoiceId }`

### Phase 3: MCQ Frontend - completed

**Objective**: Build user interface for MCQ management

**Deliverables**:

| File | Purpose |
|------|---------|
| `src/app/mcqs/page.tsx` | Landing page after login — lists MCQs, search bar, pagination, action buttons |
| `src/app/mcqs/new/page.tsx` | Create MCQ page |
| `src/app/mcqs/[id]/edit/page.tsx` | Edit MCQ page — pre-fills form with existing data |
| `src/components/mcq/mcq-form.tsx` | Reusable form for create and edit — dynamic choices, correct answer picker |
| `src/components/mcq/mcq-search.tsx` | Client-side search input that updates URL params |
| `src/components/mcq/delete-dialog.tsx` | AlertDialog confirmation before deletion |

### Phase 4: MCQ Preview and Attempts - completed

**Objective**: Build preview interface and attempt tracking

**Deliverables**:

| File | Purpose |
|------|---------|
| `src/app/mcqs/[id]/preview/page.tsx` | Preview page — loads MCQ and renders preview component |
| `src/components/mcq/mcq-preview.tsx` | Interactive quiz UI — select answer, submit, show correct/incorrect feedback, retry |

---

## Key Implementation Details

### Validation Rules (enforced on both client and server)
| Rule | Detail |
|------|--------|
| Title required | Cannot be empty |
| Question required | Cannot be empty |
| Choices: min 2, max 6 | Enforced in service and in form via `useFieldArray` |
| Exactly 1 correct answer | Validated with `.filter(c => c.isCorrect).length === 1` |
| Ownership check | `created_by` must match session `userId` before edit/delete |

### Boolean Storage in SQLite
SQLite has no native boolean. All boolean fields are stored as integers:
- `is_correct`: `1` = true, `0` = false
- Always compare with `=== 1` not `=== true`

### Choice Management in Form
- Uses `react-hook-form` `useFieldArray` for dynamic add/remove
- Correct answer selected by clicking a circle icon (toggles `isCorrect` on that choice, sets all others to `false`)
- Min 2 choices enforced — remove button hidden when only 2 choices remain
- Max 6 choices enforced — add button hidden when 6 choices exist

### Attempt Flow
1. User opens `/mcqs/:id/preview`
2. Selects a radio-style choice button
3. Clicks "Submit Answer"
4. `POST /api/mcqs/:id/attempts` records the attempt
5. Correct answer highlighted in green, wrong answer in red
6. "Try Again" button resets the state for another attempt

### Landing Page After Login
- `src/app/page.tsx` simply redirects to `/mcqs`
- `src/middleware.ts` redirects authenticated users from `/login` or `/signup` to `/mcqs`
- `/mcqs` is in `protectedRoutes` — unauthenticated access redirects to `/login`

---

## Key Files

| File | Purpose |
|------|---------|
| `src/lib/services/mcq-service.ts` | All MCQ business logic |
| `src/lib/d1-client.ts` | D1 database helpers (shared with auth) |
| `src/app/api/mcqs/route.ts` | List + create endpoints |
| `src/app/api/mcqs/[id]/route.ts` | Get, update, delete endpoints |
| `src/app/api/mcqs/[id]/attempts/route.ts` | Attempt tracking endpoints |
| `src/app/mcqs/page.tsx` | MCQ listing page (landing page after login) |
| `src/app/mcqs/new/page.tsx` | Create MCQ page |
| `src/app/mcqs/[id]/edit/page.tsx` | Edit MCQ page |
| `src/app/mcqs/[id]/preview/page.tsx` | Preview MCQ page |
| `src/components/mcq/mcq-form.tsx` | Reusable MCQ form (create + edit) |
| `src/components/mcq/mcq-search.tsx` | Search input component |
| `src/components/mcq/delete-dialog.tsx` | Delete confirmation dialog |
| `src/components/mcq/mcq-preview.tsx` | Interactive quiz preview component |
| `migrations/0002_create_mcqs_tables.sql` | MCQs, choices, attempts schema |

---

## shadcn/ui Components Used

| Component | Used in |
|-----------|---------|
| `Button` | All pages |
| `Input` | MCQ form, search |
| `Textarea` | MCQ form (description, question) |
| `Card`, `CardHeader`, `CardContent` | MCQ form, preview |
| `Form`, `FormField`, `FormItem`, `FormLabel`, `FormMessage` | MCQ form |
| `Badge` | MCQ list items |
| `AlertDialog` | Delete confirmation |

---

## Success Criteria

- [x] Users can create MCQs with 2-6 answer choices
- [x] Users can mark exactly one choice as correct
- [x] Users can view a list of their MCQs
- [x] Users can search MCQs by keyword
- [x] Users can edit existing MCQs
- [x] Users can delete MCQs with confirmation
- [x] Deleting an MCQ removes all related choices and attempts
- [x] Users can preview MCQs in quiz-taking interface
- [x] Users can attempt MCQs and see correct/incorrect feedback
- [x] Users cannot edit or delete MCQs created by others
- [x] Choice limit (2-6) is enforced on both client and server
- [x] Pagination works correctly for MCQ lists

---

## Deployment

| Item | Value |
|------|-------|
| Platform | Cloudflare Workers |
| Live URL | https://aisprints-starter.sushanth-l.workers.dev |
| D1 Database | `quizmaker-app-database` (ID: `63ccb348-c574-4571-b087-7aac55c39e4d`) |
| Remote migration applied | `0002_create_mcqs_tables.sql` ✅ |

---

## Current Status

**Last Updated**: March 30, 2026
**Status**: completed and deployed
**Live URL**: https://aisprints-starter.sushanth-l.workers.dev/mcqs
