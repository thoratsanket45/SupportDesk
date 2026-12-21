# Ready-to-Use Code0 Prompts

Copy and execute each prompt in the **Code0 VS Code Extension** in order (Activities 1 through 5). Do not skip ahead, as later activities depend on earlier ones.

---

## Prompt 1 — Activity 1: MongoDB Schema Design and Database Modelling

```text
You are working in the SupportDesk MERN monorepo (Node.js ES Modules, Express, Mongoose).
Before writing any code, inspect:
- docs/DATABASE_DESIGN.md
- docs/API_CONTRACTS.md
- server/src/constants/enums.js
- server/src/config/db.js

Implement ONLY the following five Mongoose model files for Code0 Activity 1:
1. server/src/models/User.js
2. server/src/models/Ticket.js
3. server/src/models/Comment.js
4. server/src/models/ActivityLog.js
5. server/src/models/Notification.js

Requirements:
- Use JavaScript ES Modules (`import` / `export default`).
- Import all shared enum arrays/objects from `../constants/enums.js` instead of hardcoding duplicate strings.
- User.js:
  - Fields: name (required, trim, 2-100), email (required, unique, lowercase, trim, email regex), passwordHash (required, select: false), role (enum USER_ROLE_LIST, default 'customer'), department (trim, max 80, default ''), phone (trim, max 30, default ''), isActive (Boolean, default true), lastAssignedAt (Date, default null).
  - Timestamps enabled. Indexes: `{ email: 1 }` unique, `{ role: 1, isActive: 1 }`.
  - `toJSON` and `toObject` transforms must remove `passwordHash` and `__v`.
- Ticket.js:
  - Fields: ticketNumber (required, unique, trim, format `TKT-000001`), subject (5-200), description (10-5000), category (enum TICKET_CATEGORIES), priority (enum TICKET_PRIORITY_LIST, default 'Medium'), status (enum TICKET_STATUS_LIST, default 'Open'), customer (ObjectId ref User, required), assignedAgent (ObjectId ref User, default null), slaDeadline (Date, required), resolutionSummary (trim, max 2000, default ''), resolvedAt (Date, default null), closedAt (Date, default null), satisfactionRating (`{ score: Number min 1 max 5, feedback: String max 1000, ratedAt: Date }`, default null), isDeleted (Boolean, default false), deletedAt (Date, default null).
  - Include an atomic counter helper (e.g. `generateTicketNumber()` static method using an internal Counter model in MongoDB) so concurrent ticket creations produce unique sequential `TKT-000001`, `TKT-000002`, etc.
  - Add compound indexes from docs/DATABASE_DESIGN.md.
- Comment.js:
  - Fields: ticket (ObjectId ref Ticket, required), author (ObjectId ref User, required), body (required, trim, 1-3000), isInternal (Boolean, default false).
  - Indexes: `{ ticket: 1, createdAt: 1 }` and `{ ticket: 1, isInternal: 1, createdAt: 1 }`.
- ActivityLog.js:
  - Fields: ticket (ObjectId ref Ticket, required), actor (ObjectId ref User, required), action (required, enum Object.values(ACTIVITY_TYPES)), description (required, trim, max 500), metadata (Schema.Types.Mixed, default {}), isInternal (Boolean, default false).
  - Indexes: `{ ticket: 1, createdAt: -1 }`, `{ createdAt: -1 }`, `{ ticket: 1, isInternal: 1, createdAt: -1 }`.
- Notification.js:
  - Fields: recipient (ObjectId ref User, required), ticket (ObjectId ref Ticket, default null), type (required, enum Object.values(NOTIFICATION_TYPES)), title (required, trim, max 150), message (required, trim, max 500), isRead (Boolean, default false), readAt (Date, default null).
  - Indexes: `{ recipient: 1, isRead: 1, createdAt: -1 }` and `{ recipient: 1, createdAt: -1 }`.

Do NOT modify any Antigravity-owned files outside these 5 model files.
```

---

## Prompt 2 — Activity 2: Authentication and Role-Based Authorization

```text
You are working in the SupportDesk MERN monorepo (Node.js ES Modules).
Before writing any code, inspect:
- docs/API_CONTRACTS.md (Section 2: Authentication)
- server/src/config/env.js
- server/src/constants/enums.js
- server/src/models/User.js
- server/src/utils/AppError.js
- server/src/utils/code0Bridge.js
- server/src/middleware/csrfMiddleware.js

Implement ONLY the following six files for Code0 Activity 2:
1. server/src/utils/tokenUtils.js
2. server/src/services/authService.js
3. server/src/middleware/authMiddleware.js
4. server/src/middleware/roleMiddleware.js
5. server/src/controllers/authController.js
6. server/src/routes/authRoutes.js

Requirements:
- tokenUtils.js:
  - Export `signAccessToken(payload)`, `verifyAccessToken(token)`, `setAuthCookies(res, token)`, `clearAuthCookies(res)`.
  - `setAuthCookies` must set:
    1. HTTP-only JWT cookie named `env.cookieName` (`httpOnly: true`, `sameSite: 'lax'`, `secure: env.isProduction`, `path: '/'`).
    2. Non-HttpOnly CSRF cookie named `env.csrfCookieName` containing a cryptographically random hex string (`crypto.randomBytes(24).toString('hex')`, `sameSite: 'lax'`, `secure: env.isProduction`, `path: '/'`).
- authService.js:
  - Export `hashPassword(plainPassword)` (bcrypt cost 12) and `comparePassword(plainPassword, hash)` — note that `server/src/services/userService.js` also uses `hashPassword` when admins create agent accounts.
  - Export `registerCustomer({ name, email, password })`: strictly sets `role: USER_ROLES.CUSTOMER` (reject or ignore any privileged role input), checks duplicate email (409), hashes password, creates user, returns `{ user, token }`.
  - Export `loginUser({ email, password })`: fetches user with `+passwordHash`, verifies password (401 on failure), verifies `user.isActive === true` (403 if deactivated), returns `{ user, token }`.
  - Export `getCurrentUser(userId)`: returns active user without passwordHash.
- authMiddleware.js:
  - Export named and default `authenticate(req, res, next)`: reads JWT from `req.cookies[env.cookieName]`, verifies token, loads user from DB, confirms `user.isActive === true`, attaches `req.user`, otherwise passes 401/403 `AppError` to `next`.
- roleMiddleware.js:
  - Export named and default `authorize(...allowedRoles)`: verifies `req.user` exists and `allowedRoles.includes(req.user.role)`, otherwise passes 403 `AppError` to `next`.
- authController.js & authRoutes.js:
  - Implement `POST /register`, `POST /login`, `POST /logout`, `GET /me` using Zod validation and the standard `{ success, message, data }` response format.
  - Export default Express router from `authRoutes.js`.

Do NOT modify Antigravity-owned files.
```

---

## Prompt 3 — Activity 3: Ticket Management REST APIs

```text
You are working in the SupportDesk MERN monorepo (Node.js ES Modules).
Before writing any code, inspect:
- docs/API_CONTRACTS.md (Section 3: Tickets)
- docs/DATABASE_DESIGN.md
- server/src/constants/enums.js
- server/src/models/Ticket.js
- server/src/models/User.js
- server/src/services/activityService.js
- server/src/services/notificationService.js
- server/src/utils/code0Bridge.js
- server/src/utils/AppError.js

Implement ONLY the following four files for Code0 Activity 3:
1. server/src/validators/ticketValidator.js
2. server/src/services/ticketService.js
3. server/src/controllers/ticketController.js
4. server/src/routes/ticketRoutes.js

Requirements:
- ticketValidator.js:
  - Zod schemas for: createTicket, updateTicket, updateStatus, updatePriority, assignTicket, listTicketsQuery.
  - Validate MongoDB ObjectIds cleanly (return 400 on invalid ObjectId).
- ticketService.js:
  - Enforce strict role scoping on every operation:
    - Customer: only own tickets (`customer === req.user._id`).
    - Agent: only assigned tickets (`assignedAgent === req.user._id`).
    - Admin: all non-deleted tickets.
  - Exclude soft-deleted tickets (`isDeleted: false`) from all queries; return 404 for deleted tickets.
  - Create ticket: generate `ticketNumber` via `Ticket.generateTicketNumber()`, compute `slaDeadline` via Activity 4 `slaService` (if loaded via `code0Bridge` or direct import once Activity 4 exists; fail clearly with 503 if Activity 4 is missing rather than duplicating SLA logic), auto-assign agent via Activity 4 `assignmentService`, call `activityService.recordActivity`, and call `notificationService.createNotification` for assigned agent.
  - List tickets: support `search` (ticketNumber or subject regex), `status`, `priority`, `category`, `assignedAgent` (admin only), `fromDate`, `toDate`, `overdue`, `sortBy`, `sortOrder`, `page`, `limit`. Return `{ items, pagination }`.
  - Update status: enforce valid lifecycle transitions:
    - Customer can only transition `Resolved -> Closed` or `Resolved -> Reopened`.
    - Setting `Resolved` requires `resolutionSummary` and sets `resolvedAt`.
    - Setting `Closed` sets `closedAt`.
    - Setting `Reopened` clears `resolvedAt` and recalculates `slaDeadline` via Activity 4 `slaService`.
    - Record activity and send notifications.
  - Update priority: allowed for assigned agent and admin; recalculates `slaDeadline` via Activity 4 `slaService` and records `priority_changed`.
  - Assign ticket: admin only; verifies target user is an active `agent` (or `null` to unassign); records `agent_assigned` or `agent_reassigned` and notifies assigned agent.
  - Soft delete: admin only; sets `isDeleted: true`, `deletedAt: new Date()`.
- ticketController.js & ticketRoutes.js:
  - Mount routes with `authenticate` and `authorize(...)` from Activity 2.
  - Export default Express router from `ticketRoutes.js`.

Do NOT duplicate Activity 4 assignment/SLA math inside ticketService.js and do NOT modify Antigravity-owned files.
```

---

## Prompt 4 — Activity 4: Automatic Agent Assignment and SLA Management

```text
You are working in the SupportDesk MERN monorepo (Node.js ES Modules).
Before writing any code, inspect:
- docs/DATABASE_DESIGN.md (Section 6: SLA & Lifecycle Rules)
- docs/API_CONTRACTS.md
- server/src/constants/enums.js
- server/src/models/User.js
- server/src/models/Ticket.js
- server/src/services/analyticsService.js (see how it consumes `slaService.getSlaComplianceSummary`)

Implement ONLY the following three files for Code0 Activity 4:
1. server/src/utils/slaCalculator.js
2. server/src/services/slaService.js
3. server/src/services/assignmentService.js

Requirements:
- slaCalculator.js:
  - Use `SLA_HOURS_BY_PRIORITY` (`Critical: 2`, `High: 8`, `Medium: 24`, `Low: 48`) and `ACTIVE_TICKET_STATUSES` from `../constants/enums.js`.
  - Export pure UTC functions:
    - `computeSlaDeadline(priority, fromDate = new Date())` -> `Date`
    - `isTicketOverdue(ticket, now = new Date())` -> `boolean` (true only if ticket status is active and `now > ticket.slaDeadline`)
    - `getRemainingSlaMs(ticket, now = new Date())` -> `number` (can be negative when overdue; `0` when resolved/closed)
    - `wasResolvedWithinSla(ticket)` -> `boolean | null` (`null` if not yet resolved/closed)
- slaService.js:
  - Export `calculateSlaDeadline(priority, fromDate = new Date())`.
  - Export `enrichTicketWithSla(ticketDoc, now = new Date())` -> returns plain object with `isOverdue`, `slaRemainingMs`, `withinSla`.
  - Export `getSlaComplianceSummary(matchFilter = {})` -> queries MongoDB `Ticket` collection matching `{ ...matchFilter, isDeleted: false }` and returns `{ totalEvaluated, withinSlaCount, breachedCount, overdueActiveCount, complianceRate }` (where `complianceRate` is a number 0–100 rounded to 1 decimal place).
- assignmentService.js:
  - Export `selectAgentForTicket()`:
    - Find all active users with `role: USER_ROLES.AGENT` and `isActive: true`.
    - If none exist, return `null`.
    - Aggregate active ticket counts (`status: { $in: ACTIVE_TICKET_STATUSES }, isDeleted: false`) grouped by `assignedAgent`.
    - Select the active agent with the lowest active ticket count.
    - Fair tie-breaking: if multiple agents share the lowest count, pick the agent with the oldest `lastAssignedAt` (`null` treated as oldest), and finally sort by `_id` ascending for determinism.
    - Update the selected agent's `lastAssignedAt = new Date()` and return the selected agent document.

Do NOT modify Antigravity-owned files.
```

---

## Prompt 5 — Activity 5: Backend API Testing and Debugging

```text
You are working in the SupportDesk MERN monorepo (Node.js ES Modules, Vitest, Supertest, mongodb-memory-server).
Before writing any code, inspect:
- docs/TEST_PLAN.md
- docs/API_CONTRACTS.md
- server/src/app.js
- server/vitest.config.js
- server/src/middleware/csrfMiddleware.js

Implement ONLY the following five integration test files for Code0 Activity 5:
1. server/tests/auth.test.js
2. server/tests/ticket.test.js
3. server/tests/assignment.test.js
4. server/tests/sla.test.js
5. server/tests/accessControl.test.js

Requirements:
- Use `vitest`, `supertest`, and `mongodb-memory-server` with `createApp()` from `../src/app.js`.
- Create a clean per-suite setup/teardown connecting Mongoose to an in-memory MongoDB instance and clearing collections between tests.
- Remember to pass both the auth cookie and the `X-CSRF-Token` header (extracted from `supportdesk_csrf` cookie) on authenticated mutating requests (`POST`, `PATCH`, `DELETE`).
- Cover every backend scenario listed in docs/TEST_PLAN.md:
  - auth.test.js: successful customer registration, duplicate email rejection (409), public registration ignoring/rejecting admin/agent role, valid login, invalid login (401), deactivated user login (403), logout, `/api/auth/me`, unauthenticated access (401).
  - ticket.test.js: ticket creation & MongoDB persistence, sequential `TKT-000001` numbering, invalid priority rejection (400), invalid ObjectId handling (400), filtering/search/pagination, ticket resolution with resolutionSummary, customer reopening resolved ticket, customer closing resolved ticket, soft delete and deleted ticket access returning 404.
  - assignment.test.js: automatic assignment to lowest-workload active agent, fair tie-breaking across equal-workload agents, graceful unassigned behavior when no active agents exist, admin manual assignment and reassignment.
  - sla.test.js: SLA deadline calculation for Critical/High/Medium/Low priorities, priority change recalculating SLA, overdue identification, reopen recalculating SLA, SLA compliance summary calculation.
  - accessControl.test.js: customer accessing another customer's ticket (403), agent accessing an unassigned ticket (403), customer attempting admin endpoints (403), internal notes never returned to customers in comments or activity logs, unauthorized notification access (403/404).
- Run `npm run test:server` and fix any bugs found inside Code0-owned files. Report any integration issues in Antigravity-owned files without silently rewriting them.
```
