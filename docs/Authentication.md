# Basic Authentication - Product Spec

## Overview

This document outlines the product requirements for the Basic Authentication feature. Basic Authentication enables users to securely register, log in, and access protected resources as part of the QuizMaker platform. This is a foundational security feature that ensures only authenticated users can create and manage quizzes.

---

## Notes for AI Agents

When working with this product spec:

1. **Read the YAML first**: Always read the companion `shared-memory/01_product/authentication/basic_authentication_features.yaml` to get current feature specifications
2. **Update phase status**: Mark phases as created, in_progress, or completed as work progresses
3. **Add new features to YAML**: When adding features, update the YAML file first, then update this document
4. **Sync files**: Keep this document and the YAML file in sync
5. **Use code references**: Format `filepath:line-number` when citing code

---

## Feature Scope

### In Scope

- User registration with email and password
- User authentication (login) with credential verification
- Secure password storage using PBKDF2-SHA256 hashing
- Session management with secure HTTP-only cookies
- Route protection via middleware
- User logout with session destruction
- Input validation on both client and server
- Duplicate email prevention

### Out of Scope

- Password reset functionality
- Email verification
- OAuth/SSO integration (Google, GitHub, etc.)
- Two-factor authentication (2FA)
- Account recovery mechanisms
- Remember me functionality

---

## Feature Reference

**Feature definitions are maintained in**: `shared-memory/01_product/authentication/basic_authentication_features.yaml`

The YAML file contains structured feature specifications including:

- Feature name and type (ui feature, api feature, security feature, middleware feature)
- Input/output contracts
- Validation rules
- Error codes
- Status (created, in_progress, completed)

AI agents should read the YAML file for specific implementation details.

---

## Feature Categories

### UI Features
- User-facing forms and pages (signup, login)
- Client-side validation
- Located in: `app/` and `components/`

### API Features
- Backend endpoints for signup, login, logout
- Request/response handling
- Located in: `app/api/auth/`

### Security Features
- Password hashing (PBKDF2-SHA256)
- Session signing (HMAC-SHA256)
- Located in: `lib/auth.ts`

### Middleware Features
- Route protection
- Session validation
- Located in: `middleware.ts`

---

## Implementation Phases

### Phase 1: Database Foundation - completed

**Objective**: Set up user table schema and database connectivity

**Deliverables**:
- `migrations/0001_create_users_table.sql` - Users table with `id`, `email`, `password_hash`, `first_name`, `last_name`, `created_at`
- `src/lib/d1-client.ts` - D1 helpers: `executeQuery`, `executeQueryFirst`, `executeMutation`, `executeBatch`, `generateId`

### Phase 2: Authentication Backend - completed

**Objective**: Implement core authentication services and API endpoints

**Deliverables**:
- `src/lib/auth.ts` - Password hashing (PBKDF2-SHA256, 100k iterations) and session token utilities (HMAC-SHA256)
- `src/lib/services/user-service.ts` - `createUser`, `getUserByEmail`, `getUserById`
- `src/app/api/auth/signup/route.ts` - POST: validate → check duplicate → hash password → create user → set session cookie
- `src/app/api/auth/login/route.ts` - POST: validate → verify password → create session → set session cookie
- `src/app/api/auth/logout/route.ts` - POST: clear session cookie

### Phase 3: Authentication Frontend - completed

**Objective**: Build user interface for registration and login

**Deliverables**:
- `src/app/signup/page.tsx` - Signup page
- `src/app/login/page.tsx` - Login page
- `src/components/auth/signup-form.tsx` - Signup form (first name, last name, email, password, confirm password)
- `src/components/auth/login-form.tsx` - Login form (email, password)
- `src/components/auth/logout-button.tsx` - Logout button (calls POST /api/auth/logout)

### Phase 4: Route Protection - completed

**Objective**: Protect authenticated routes using middleware

**Deliverables**:
- `src/middleware.ts` - Verifies session cookie on every request; redirects unauthenticated users to `/login`; redirects authenticated users away from `/login` and `/signup` to `/mcqs`

---

## Key Implementation Details

### Session Token Format
- **Format**: `base64url(json)|hmac-hex`
- **Separator**: `|` (pipe) — avoids conflicts with base64url and JSON characters
- **Payload**: `{ userId, email, firstName, lastName, expiresAt }`
- **Expiry**: 7 days
- **Cookie**: HTTP-only, SameSite=Lax, Secure in production

> **Why pipe separator?** Earlier versions used `.` as separator which broke because JSON payloads contain `.` characters (e.g. in email addresses like `user@test.com`), causing the split to produce 3 parts instead of 2.

### Environment Variables
| Variable | Where set | Purpose |
|----------|-----------|---------|
| `SESSION_SECRET` | `.dev.vars` (local), Cloudflare secret (production) | Signs and verifies session tokens |
| `NEXTJS_ENV` | `.dev.vars` | Identifies local development environment |

> **Important**: In Cloudflare edge runtime, env vars must be accessed via `getCloudflareContext().env` — NOT `process.env`. The `SESSION_SECRET` is passed explicitly as a parameter to `createSession()` and `verifySession()`.

### Cloudflare D1 Access Pattern
All API routes and server pages access the database via:
```ts
const { env } = await getCloudflareContext();
const db = env.DB;
```

### No `export const runtime = 'edge'` on API Routes
OpenNext Cloudflare runs the entire Worker in edge already. Adding `runtime = 'edge'` to API routes causes a build error. Only middleware uses edge runtime implicitly.

---

## Key Files

| File | Purpose |
|------|---------|
| `src/lib/auth.ts` | `hashPassword`, `verifyPassword`, `createSession`, `verifySession`, `createSessionCookie`, `clearSessionCookie` |
| `src/lib/services/user-service.ts` | `createUser`, `getUserByEmail`, `getUserById` |
| `src/lib/d1-client.ts` | D1 query helpers with `?` → `?1, ?2...` normalization |
| `src/app/api/auth/signup/route.ts` | Registration endpoint |
| `src/app/api/auth/login/route.ts` | Login endpoint |
| `src/app/api/auth/logout/route.ts` | Logout endpoint |
| `src/app/signup/page.tsx` | Signup page |
| `src/app/login/page.tsx` | Login page |
| `src/components/auth/signup-form.tsx` | Signup form component |
| `src/components/auth/login-form.tsx` | Login form component |
| `src/components/auth/logout-button.tsx` | Logout button component |
| `src/middleware.ts` | Route protection middleware |
| `migrations/0001_create_users_table.sql` | Users table schema |
| `.dev.vars` | Local environment variables |
| `wrangler.jsonc` | Cloudflare Workers config with D1 binding |

---

## Bugs Fixed During Implementation

| Bug | Root Cause | Fix |
|-----|-----------|-----|
| `SESSION_SECRET not set` | `process.env` doesn't work in Cloudflare edge runtime | Pass `env.SESSION_SECRET` from `getCloudflareContext()` as parameter |
| Session cookie split into 3 parts | Used `.` as separator; JSON payloads contain `.` in email addresses | Changed to `base64url(json)\|hmac-hex` format using `\|` separator |
| `D1 database binding not found` | Used `process.env.DB` instead of Cloudflare context | Use `getCloudflareContext().env.DB` in all API routes |
| Build error: `runtime = 'edge'` on API routes | OpenNext Cloudflare doesn't allow edge runtime on individual API routes | Removed `export const runtime = 'edge'` from all API routes |
| TypeScript: `data is of type unknown` | `response.json()` returns `unknown` in strict TS | Added explicit type casts: `await response.json() as { error?: string }` |
| `Module not found: @cloudflare/workers-types` | Package not installed | Ran `npm install --save-dev @cloudflare/workers-types` |

---

## Success Criteria

- [x] Users can register with valid information
- [x] Users can log in with correct credentials
- [x] Invalid credentials are rejected with clear error messages
- [x] Sessions persist across page refreshes
- [x] Protected routes redirect unauthenticated users to login
- [x] Public routes remain accessible without authentication
- [x] Users can log out successfully
- [x] Duplicate emails are prevented during registration
- [x] Passwords are securely hashed before storage
- [x] Sessions expire after 7 days

---

## Deployment

| Item | Value |
|------|-------|
| Platform | Cloudflare Workers |
| Live URL | https://aisprints-starter.sushanth-l.workers.dev |
| D1 Database | `quizmaker-app-database` (ID: `63ccb348-c574-4571-b087-7aac55c39e4d`) |
| D1 Binding | `DB` |
| Workers Subdomain | `sushanth-l.workers.dev` |
| Remote migration applied | `0001_create_users_table.sql` ✅ |

---

## Current Status

**Last Updated**: March 30, 2026
**Status**: completed and deployed
**Live URL**: https://aisprints-starter.sushanth-l.workers.dev
