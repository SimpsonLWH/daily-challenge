# Pushup Circles Implementation Plan

## Phase 1: Foundation

- Set up Mongoose connection and schemas for users, sessions, circles, memberships, daily entries, and evidence.
- Add helpers for dates, stats, challenge math, and slug/token generation.
- Add input validation with zod.

## Phase 2: Authentication and Session Management

- Use username and password auth.
- Hash passwords with PBKDF2 (salted) before storage.
- Create server-side session documents with expiration and secure cookie token.
- Add auth API routes:
  - POST /api/auth/register
  - POST /api/auth/login
  - POST /api/auth/logout
  - GET /api/me

## Phase 3: Circle and Entry API

- Add circle CRUD/join flow with route handlers:
  - GET/POST /api/circles
  - GET /api/circles/[slug]
  - POST /api/circles/[slug]/join
  - POST /api/circles/[slug]/entries
  - GET /api/circles/[slug]/stats
  - POST /api/daily-entries/[entryId]/evidence
- Enforce session checks and membership authorization.

## Phase 4: App Router UI

- Landing page with clear CTA.
- Auth page with login and registration forms.
- Dashboard page listing circles and personal totals.
- Create circle page.
- Share page with QR code and social share links.
- Public join page at /c/[slug] with token-based join.
- Circle dashboard page with daily logging, progress, and leaderboard.
- Evidence page for the last 7 entries.

## Phase 5: Polish and Validation

- Add metadata for core pages and join links.
- Validate with eslint and fix issues.
- Document environment setup and local run instructions.

## Current status

- Phase 1 complete.
- Phase 2 complete (username/password + server sessions).
- Phase 3 complete.
- Phase 4 complete for MVP scope.
- Phase 5 in progress (lint and docs).
