# MCQ Management - Product Spec

## Overview

This document outlines the product requirements for the MCQ Management feature. MCQ Management enables teachers to create, edit, delete, and preview multiple choice questions as part of the QuizMaker platform. This feature provides a personal library where educators can manage their own questions with preview and attempt tracking capabilities.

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
- Located in: `app/mcqs/` and `components/`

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

### Phase 1: Database Schema - created

**Objective**: Set up database tables for MCQs, choices, and attempts

**Features** (from YAML):
- MCQs table with user ownership
- Choices table with order tracking
- Attempts table for tracking user responses

**Deliverables**:
- `migrations/0002_create_mcqs_tables.sql` - MCQs, choices, and attempts tables
- Foreign key relationships with cascade delete

### Phase 2: MCQ Backend Services - created

**Objective**: Implement core MCQ business logic and API endpoints

**Features** (from YAML):
- `create MCQ` - api feature
- `get single MCQ` - api feature
- `update MCQ` - api feature
- `delete MCQ` - api feature
- `list MCQs with search and pagination` - api feature
- `record MCQ attempt` - api feature
- `get user attempts` - api feature
- `user ownership enforcement` - security feature

**Deliverables**:
- `lib/services/mcq-service.ts` - MCQ CRUD operations with ownership checks
- `app/api/mcqs/route.ts` - List and create endpoints
- `app/api/mcqs/[id]/route.ts` - Get, update, delete endpoints
- `app/api/mcqs/[id]/attempts/route.ts` - Attempt tracking endpoints

### Phase 3: MCQ Frontend - created

**Objective**: Build user interface for MCQ management

**Features** (from YAML):
- `MCQ creation form` - ui feature
- `dynamic choice management` - ui feature
- `MCQ listing page` - ui feature
- `MCQ edit form` - ui feature
- `MCQ delete confirmation` - ui feature

**Deliverables**:
- `app/mcqs/page.tsx` - MCQ listing page
- `app/mcqs/new/page.tsx` - Create MCQ page
- `app/mcqs/[id]/edit/page.tsx` - Edit MCQ page
- `components/mcq/mcq-form.tsx` - Reusable MCQ form component
- `components/mcq/mcq-list.tsx` - MCQ list component
- `components/mcq/delete-dialog.tsx` - Delete confirmation dialog

### Phase 4: MCQ Preview and Attempts - created

**Objective**: Build preview interface and attempt tracking

**Features** (from YAML):
- `MCQ preview page` - ui feature
- `record MCQ attempt` - api feature
- `get user attempts` - api feature

**Deliverables**:
- `app/mcqs/[id]/preview/page.tsx` - Preview page with quiz interface
- `components/mcq/mcq-preview.tsx` - Preview component with attempt submission

**Status Values**:
- `created` - Defined but not started
- `in_progress` - Currently being worked on
- `completed` - Done and verified

---

## Feature Implementation Details

### Key Files
- `shared-memory/01_product/mcq/mcq_management_features.yaml` - Feature definitions
- `lib/services/mcq-service.ts` - MCQ business logic and database operations
- `lib/d1-client.ts` - D1 database client helpers
- `app/api/mcqs/route.ts` - List and create MCQ endpoints
- `app/api/mcqs/[id]/route.ts` - Get, update, delete MCQ endpoints
- `app/api/mcqs/[id]/attempts/route.ts` - Attempt tracking endpoints
- `app/mcqs/page.tsx` - MCQ listing page
- `app/mcqs/new/page.tsx` - Create MCQ page
- `app/mcqs/[id]/edit/page.tsx` - Edit MCQ page
- `app/mcqs/[id]/preview/page.tsx` - Preview MCQ page
- `components/mcq/mcq-form.tsx` - MCQ form component
- `components/mcq/mcq-list.tsx` - MCQ list component

### Implementation Conventions
- Use shadcn/ui components for all UI elements
- Use D1 client helpers for database access with parameterized queries
- Store booleans as integers in SQLite (1 for true, 0 for false)
- Enforce 2-6 choice limit strictly on both client and server
- Enforce exactly one correct answer per MCQ
- Always check user ownership before edit/delete operations
- Implement cascade deletion for related data (choices, attempts)
- Use react-hook-form and zod for form management
- Keep API routes thin - delegate to service layer
- Maintain separation of concerns between UI and business logic

---

## Success Criteria

- [ ] Users can create MCQs with 2-6 answer choices
- [ ] Users can mark exactly one choice as correct
- [ ] Users can view a list of their MCQs
- [ ] Users can search MCQs by keyword
- [ ] Users can edit existing MCQs
- [ ] Users can delete MCQs with confirmation
- [ ] Deleting an MCQ removes all related choices and attempts
- [ ] Users can preview MCQs in quiz-taking interface
- [ ] Users can attempt MCQs and see correct/incorrect feedback
- [ ] Users cannot edit or delete MCQs created by others
- [ ] Choice limit (2-6) is enforced on both client and server
- [ ] Pagination works correctly for MCQ lists

---

## Current Status

**Last Updated**: March 27, 2026
**Current Phase**: Phase 1 - Database Schema
**Status**: created
**Next Steps**: Create database migrations for MCQs, choices, and attempts tables
