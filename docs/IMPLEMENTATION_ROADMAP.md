# SRS implementation roadmap

Changes will be delivered in small phases. Each phase must pass the existing build/lint checks and include documentation before the next phase starts.

## Phase 1 — Quality foundation

- [x] Add backend test configuration and initial security tests.
- [x] Add unit coverage for attendance rules and login throttling.
- [x] Add frontend Vitest configuration and test scripts.
- [x] Add a CI workflow that runs lint, build, and tests.
- [x] Add initial frontend test smoke coverage.
- [x] Add authentication-provider coverage and align shared token storage keys.
- [x] Add frontend authentication/protected-route tests.
- [x] Add endpoint tests using a disposable SQLite test database.

## Phase 2 — Security hardening

- [x] Preserve explicit token expiry and enforce a password policy on password changes.
- [x] Validate reset-token purpose and expiry during password reset.
- [x] Reject purpose-scoped reset tokens from normal authenticated API access.
- [x] Exclude purpose-scoped reset tokens from general token validation.
- [x] Enforce named permission checks on protected team-attendance and leave-approval endpoints.
- [x] Add login rate limiting and security headers.
- [x] Add optional Redis-backed rate-limit counters for multi-instance production.
- [x] Replace direct password-reset logging with an email-provider abstraction.
- [x] Add environment-driven SMTP password-reset delivery.
- [x] Add transactional-email provider configuration and persistent delivery monitoring.
- [x] Add token revocation through per-user token versions.
- [x] Add audit events for logout and password reset.
- [x] Add refresh-token rotation with token-version reuse protection.

## Phase 3 — Attendance and leave completeness

- [x] Correct manager access for team attendance and enforce manager department scope.
- [x] Validate leave date input, prevent duplicate decisions, re-check balance at approval, and protect leave details.
- [x] Add controlled manual attendance corrections with manager scope and audit logging.
- [x] Reject invalid device event types and recalculate corrected working hours.
- [x] Add configurable late cutoff, half-day threshold, weekend, and holiday rules.
- [x] Add overtime annotations and structured import diagnostics for unknown statuses and invalid times.
- [x] Add configurable early-departure rules and an administrator UI for reviewing import diagnostics.
- [x] Add configurable active leave types and expose them to the application.
- [x] Add half-day leave using fractional balances and an Alembic migration.
- [x] Add unit coverage for leave-day and duration rules.
- [x] Add transactional tests for leave application, approval, fractional balance use, and duplicate decisions.

## Phase 4 — Notifications and reporting

- [x] Add per-user notification preferences for leave, attendance, and system categories.
- [x] Apply notification preferences to leave application and decision delivery.
- [x] Add notification preference controls to the user-facing notifications page.
- [x] Add in-app notification creation for attendance corrections.
- [x] Add SMTP/logging adapters for workflow notification emails with preference controls.
- [x] Add CSV, Excel, and PDF attendance report exports.
- [x] Add attendance/leave charts and employee report query endpoints for dashboard filters.
- [x] Add validated scheduled-report definitions with admin CRUD.
- [x] Add payroll export dataset support.
- [x] Add report export format selection to the dashboard.
- [x] Add a runnable scheduled-report worker with frequency advancement and provider delivery.
- [x] Add department filtering to dashboard employee reports.

## Phase 5 — Organization and user administration

- [x] Add department CRUD with duplicate and assigned-user safeguards.
- [x] Add named permissions, role mapping, and a current-user permissions endpoint.
- [x] Apply permissions to user listing/creation/update and department management.
- [x] Apply permissions to devices, reports, and settings.
- [x] Add same-department manager assignment with validation and migration.
- [x] Add CSV bulk user import with row-level errors and generated temporary passwords.
- [x] Apply named permissions to remaining user-management actions.
- [x] Add admin bulk-import UI.
- [x] Add profile documents with validated storage and access control.

## Phase 6 — UX and production operations

- [x] Add accessible labels, expanded-state semantics, and live loading status to shared navigation.
- [x] Add a global React error boundary with a recoverable reload screen.
- [x] Improve loading, empty, error, mobile, and broader accessibility states across reports, users, notifications, navigation, and profile documents.
- [x] Add Docker/deployment configuration for PostgreSQL, FastAPI, and the frontend.
- [x] Add database health checks to the compose startup dependency.
- [x] Add backend health checks, frontend readiness dependency, and restart policies to compose.
- [x] Add request IDs, JSON request logs, and a database-aware API health endpoint.
- [x] Add a Prometheus-compatible API metrics endpoint.
- [x] Add environment templates and a guarded PostgreSQL backup script.
- [x] Add secret-key strength validation and production secret-management guidance.
- [x] Add monitoring and Windows backup scheduling automation.
- [x] Add backup retention and a guarded restore-drill script.

## Delivery rule

Do not combine unrelated phases in one change. After each phase, update `PROJECT_DOCUMENTATION.md`, run `npm run lint`, `npm run build`, and the backend test suite, then review migrations and security impact.
