# Code0 Reserved Development Activities

This document tracks the **five development activities** intentionally reserved for the **Code0 VS Code Extension**. Antigravity does not implement these files; instead, integration boundaries and contracts are prepared in advance.

---

## Activity 1: MongoDB Schema Design and Database Modelling

- **Files Owned by Code0**:
  - `server/src/models/User.js`
  - `server/src/models/Ticket.js`
  - `server/src/models/Comment.js`
  - `server/src/models/ActivityLog.js`
  - `server/src/models/Notification.js`
- **Expected Functionality**:
  - Mongoose schemas matching `docs/DATABASE_DESIGN.md` and `server/src/constants/enums.js`.
  - Relationships via `ObjectId` references (`User`, `Ticket`).
  - Appropriate indexes for filtering, pagination, workload aggregation, and SLA queries.
  - Validation rules, defaults, soft-delete fields, and JSON transform stripping `passwordHash`.
  - Atomic sequential `ticketNumber` generation (`TKT-000001`).
- **Dependencies**: `mongoose`, `server/src/constants/enums.js`.
- **Acceptance Criteria**:
  - All 5 models export default Mongoose models (`User`, `Ticket`, `Comment`, `ActivityLog`, `Notification`).
  - Schema validations reject invalid enums, missing required fields, and invalid satisfaction scores.
  - `User.toJSON()` never exposes `passwordHash`.
- **Verification Steps**:
  1. Check `GET /api/health` — `code0Modules.models` reports `true`.
  2. Run `npm run lint --workspace=server`.
  3. Verify model imports succeed cleanly via Node ESM (`node -e "import('./server/src/models/User.js')"`).

---

## Activity 2: Authentication and Role-Based Authorization

- **Files Owned by Code0**:
  - `server/src/utils/tokenUtils.js`
  - `server/src/services/authService.js`
  - `server/src/middleware/authMiddleware.js`
  - `server/src/middleware/roleMiddleware.js`
  - `server/src/controllers/authController.js`
  - `server/src/routes/authRoutes.js`
- **Expected Functionality**:
  - Password hashing (`hashPassword`, `comparePassword`) using `bcrypt`.
  - JWT signing/verification and HTTP-only cookie + CSRF cookie helpers in `tokenUtils.js`.
  - Public registration (`POST /api/auth/register`) strictly enforcing role `'customer'`.
  - Login (`POST /api/auth/login`) checking active status (`isActive: true`) and password hash.
  - Logout (`POST /api/auth/logout`) clearing auth and CSRF cookies.
  - Current user (`GET /api/auth/me`).
  - `authenticate` middleware (verifies cookie JWT, loads active user onto `req.user`).
  - `authorize(...roles)` middleware (enforces allowed roles, returns `403` otherwise).
- **Dependencies**: Activity 1 (`User` model), `server/src/config/env.js`, `server/src/constants/enums.js`.
- **Acceptance Criteria**:
  - `authService` exports `hashPassword`, `comparePassword`, `registerCustomer`, `loginUser`, `getCurrentUser`.
  - `authMiddleware` exports `authenticate` (default and named).
  - `roleMiddleware` exports `authorize` (default and named).
  - Public registration cannot create `agent` or `admin` accounts.
  - Inactive users receive `403`.
- **Verification Steps**:
  1. Start server and verify `GET /api/health` reports `code0Modules.auth: true`.
  2. Test `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, and `POST /api/auth/logout`.
  3. Confirm `HttpOnly` cookie is set and `passwordHash` is never returned.

---

## Activity 3: Ticket Management REST APIs

- **Files Owned by Code0**:
  - `server/src/validators/ticketValidator.js`
  - `server/src/services/ticketService.js`
  - `server/src/controllers/ticketController.js`
  - `server/src/routes/ticketRoutes.js`
- **Expected Functionality**:
  - Full ticket lifecycle endpoints matching `docs/API_CONTRACTS.md`:
    - `POST /api/tickets`
    - `GET /api/tickets` (search, filter, date range, overdue filter, sorting, server-side pagination, role scoping)
    - `GET /api/tickets/:id`
    - `PATCH /api/tickets/:id`
    - `DELETE /api/tickets/:id` (soft delete)
    - `PATCH /api/tickets/:id/status` (lifecycle validation + resolution summary)
    - `PATCH /api/tickets/:id/priority` (recalculates SLA)
    - `PATCH /api/tickets/:id/assign` (admin manual assignment/reassignment)
  - Calls Antigravity's `activityService.recordActivity` and `notificationService.createNotification`.
  - Calls Activity 4's `assignmentService` and `slaService` (gracefully handling when Activity 4 is not yet completed, or integrating once Activity 4 is ready).
- **Dependencies**: Activity 1, Activity 2, Activity 4 (for auto-assignment and SLA), `activityService`, `notificationService`.
- **Acceptance Criteria**:
  - Customers only see/edit their own tickets; agents only see/update assigned tickets; admins have full access.
  - Soft-deleted tickets return `404` on single lookup and are excluded from listings.
  - Invalid ObjectIds return `400`.
- **Verification Steps**:
  1. Verify `GET /api/health` reports `code0Modules.tickets: true`.
  2. Exercise create, list, filter, detail, status transition, priority update, assign, and soft-delete flows.

---

## Activity 4: Automatic Agent Assignment and SLA Management

- **Files Owned by Code0**:
  - `server/src/utils/slaCalculator.js`
  - `server/src/services/slaService.js`
  - `server/src/services/assignmentService.js`
- **Expected Functionality**:
  - `slaCalculator.js`: pure UTC date helpers computing `slaDeadline` from priority (`Critical: 2h`, `High: 8h`, `Medium: 24h`, `Low: 48h`), `isTicketOverdue(ticket, now)`, `getRemainingSlaMs(ticket, now)`, and `wasResolvedWithinSla(ticket)`.
  - `slaService.js`: `calculateSlaDeadline(priority, fromDate)`, `enrichTicketWithSla(ticket)`, `getSlaComplianceSummary(matchFilter)` (used by Antigravity's `analyticsService.js`).
  - `assignmentService.js`: `selectAgentForTicket()` finding active `agent` users, counting active assigned tickets (`Open`, `In Progress`, `Waiting for Customer`, `Reopened`, `isDeleted: false`), picking lowest workload with fair tie-breaking (`lastAssignedAt` oldest/null first, then `_id`), updating `lastAssignedAt`, or returning `null` if no active agent exists.
- **Dependencies**: Activity 1 (`User`, `Ticket`), `server/src/constants/enums.js`.
- **Acceptance Criteria**:
  - New tickets automatically get assigned to the least-loaded active agent and receive accurate UTC `slaDeadline`.
  - When no active agents exist, ticket remains unassigned (`assignedAgent: null`) without throwing.
  - Analytics SLA compliance percentage uses `slaService.getSlaComplianceSummary`.
- **Verification Steps**:
  1. Verify `GET /api/health` reports `code0Modules.assignmentAndSla: true`.
  2. Create multiple tickets with 3 active agents and confirm balanced round-robin/lowest-load assignment.
  3. Confirm SLA deadlines match priority hours in UTC.

---

## Activity 5: Backend API Testing and Debugging

- **Files Owned by Code0**:
  - `server/tests/auth.test.js`
  - `server/tests/ticket.test.js`
  - `server/tests/assignment.test.js`
  - `server/tests/sla.test.js`
  - `server/tests/accessControl.test.js`
- **Expected Functionality**:
  - Vitest + Supertest + `mongodb-memory-server` integration tests covering all 20 scenarios listed in `docs/TEST_PLAN.md`.
  - Debugging and fixing any issues discovered inside Code0-owned modules.
- **Dependencies**: Activities 1–4 and Antigravity's `server/src/app.js` + non-reserved routes.
- **Acceptance Criteria**:
  - `npm run test:server` passes with all 5 test suites green and isolated in-memory MongoDB cleanup.
- **Verification Steps**:
  1. Run `npm run test:server`.
  2. Review test output for every scenario in `docs/TEST_PLAN.md`.
