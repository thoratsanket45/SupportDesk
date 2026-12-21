# SupportDesk — System Architecture

## 1. Overview

SupportDesk is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) Customer Support and Ticket Management System structured as an npm workspace monorepo (`client/` and `server/`).

It serves three distinct user personas with strict server-side role-based access control (RBAC):
- **Customer (`customer`)**: Submits tickets, tracks resolution progress, replies to agents, reopens/closes resolved tickets, and submits satisfaction ratings.
- **Support Agent (`agent`)**: Manages assigned tickets, communicates publicly with customers, records private internal notes, updates statuses/priorities, and tracks SLA deadlines.
- **Administrator (`admin`)**: Has platform-wide visibility over all tickets, agents, customers, SLA compliance, analytics, activity logs, and CSV exports.

---

## 2. Monorepo Layout

```text
supportdesk/
├── client/          # React 18 + Vite + Tailwind CSS SPA
├── server/          # Node.js + Express (ESM) + Mongoose REST API
├── docs/            # Architecture, API contracts, DB design, Code0 guides
├── package.json     # Root npm workspace scripts
└── README.md
```

---

## 3. High-Level Request Flow

1. **Browser (React + TanStack React Query)** sends JSON requests via a centralized Axios instance (`client/src/services/apiClient.js`) configured with `withCredentials: true` and CSRF header propagation (`X-CSRF-Token`).
2. **Express Application (`server/src/app.js`)** applies security middleware in order:
   - `helmet` security headers
   - explicit `cors` policy (`CLIENT_ORIGIN`, credentials enabled)
   - `express-rate-limit` on `/api` routes
   - `cookie-parser` and JSON body parser (`limit: '1mb'`)
   - `morgan` request logging (disabled in `test` mode)
   - CSRF double-submit cookie verification on state-changing requests (`POST`, `PATCH`, `PUT`, `DELETE`)
3. **Authentication & RBAC Middleware (Code0 Activity 2)**:
   - `authMiddleware.js` validates the HTTP-only JWT cookie and attaches `req.user`.
   - `roleMiddleware.js` verifies `req.user.role` against allowed roles.
4. **Thin Controllers -> Service Layer -> Mongoose Models**:
   - Controllers parse validated inputs, invoke services, and return standardized `{ success, message, data }` JSON payloads.
   - Services enforce business rules, ownership checks, activity logging, and notifications.
   - Mongoose models (Code0 Activity 1) enforce schema constraints and indexes.
5. **Centralized Error Handler (`server/src/middleware/errorMiddleware.js`)**:
   - Formats validation, Mongoose cast/duplicate-key, authentication, and application errors cleanly without leaking stack traces in production.

---

## 4. Module Ownership Boundary (Antigravity vs. Code0)

To preserve strict separation between Antigravity-implemented modules and the five Code0-reserved activities, the backend uses a runtime integration bridge (`server/src/utils/code0Bridge.js`).

- When a Code0-owned file exists on disk, `code0Bridge.js` dynamically imports and exposes it.
- When a Code0-owned file has not yet been created, dependent endpoints **fail closed** with HTTP `503 Service Unavailable` and an explicit message naming the pending Code0 Activity.
- No authorization bypasses or duplicate business logic are placed in Antigravity-owned files.

### Antigravity-Owned Modules
- Complete React frontend (all 23 pages/views, reusable UI primitives, layout shell, React Query hooks, Zod form validation, Recharts dashboards, dark/light theme, isolated development fixtures).
- Backend infrastructure (`app.js`, `server.js`, `db.js`, `env.js`, `enums.js`, error handler, CSRF middleware, validation middleware, integration bridge).
- Non-reserved backend modules:
  - Comments (`commentController`, `commentService`, `commentRoutes`)
  - Activity History (`activityController`, `activityService`, `activityRoutes`)
  - Notifications (`notificationController`, `notificationService`, `notificationRoutes`)
  - User Management (`userController`, `userService`, `userRoutes`)
  - Analytics (`analyticsController`, `analyticsService`, `analyticsRoutes`)
  - Customer Satisfaction Ratings (`ratingController`, `ratingService`, `ratingRoutes`)
  - CSV Reports Export (`reportController`, `reportService`, `reportRoutes`)
- Frontend unit/component tests (Vitest + React Testing Library) and full documentation.

### Code0-Owned Modules (Reserved)
1. **Activity 1**: Mongoose models (`User`, `Ticket`, `Comment`, `ActivityLog`, `Notification`)
2. **Activity 2**: Authentication & RBAC (`authController`, `authRoutes`, `authMiddleware`, `roleMiddleware`, `authService`, `tokenUtils`)
3. **Activity 3**: Ticket CRUD REST APIs (`ticketController`, `ticketRoutes`, `ticketService`, `ticketValidator`)
4. **Activity 4**: Automatic agent assignment & SLA management (`assignmentService`, `slaService`, `slaCalculator`)
5. **Activity 5**: Backend integration test suite (`auth.test.js`, `ticket.test.js`, `assignment.test.js`, `sla.test.js`, `accessControl.test.js`)

---

## 5. Development Preview Fixtures

During Phase 2–4 (while Code0 backend modules are still pending), the frontend can run in **Development Fixture Mode** when `VITE_USE_DEMO_FIXTURES=true` in `client/.env` and `import.meta.env.DEV` is true:
- Fixtures live strictly inside `client/src/mocks/`.
- A visible banner clearly indicates Demo Preview Mode is active and allows switching between Customer, Agent, and Admin personas for UI review.
- Demo mode is strictly disabled in production builds (`import.meta.env.PROD`).
- API errors in live mode never silently fall back to mock data.
