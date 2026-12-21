# SupportDesk — Customer Support and Ticket Management System

SupportDesk is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application for managing customer support requests, ticket lifecycles, automated agent assignment, SLA deadlines, internal staff collaboration, and support analytics.

Developed for the Software Developer Internship technical assessment at **Frigga Cloud**, with five core backend engineering activities intentionally reserved for implementation via the **Code0 VS Code Extension**.

---

## 1. Problem Statement

Businesses frequently manage customer issues across scattered emails, chat threads, and spreadsheets, leading to delayed responses, inconsistent ticket ownership, missed SLAs, and poor operational visibility. SupportDesk centralizes customer requests, balances workloads across support agents, tracks SLA compliance in UTC, and provides role-scoped analytics for administrators.

---

## 2. Features

- **Role-Based Workspaces**: Dedicated experiences for **Customers**, **Support Agents**, and **Administrators**.
- **Ticket Lifecycle Management**: Sequential `TKT-000001` IDs, categories, priorities, status transitions, resolution summaries, reopening, and soft deletion.
- **Automated Assignment & SLA Tracking**: Lowest-workload active agent assignment with fair tie-breaking and priority-based SLA windows (`Critical: 2h`, `High: 8h`, `Medium: 24h`, `Low: 48h`).
- **Conversation & Private Internal Notes**: Public customer-agent threads plus staff-only internal notes strictly excluded from customer APIs, activity logs, notifications, and exports.
- **Activity Audit Trail & In-App Notifications**: Database-backed activity logs and polling-based unread notifications.
- **Analytics & CSV Export**: MongoDB aggregation-powered Recharts dashboards (trends, status/priority distribution, agent workload, SLA compliance, customer satisfaction) and formula-injection-safe CSV export.
- **Light & Dark Themes**: Accessible SaaS UI built with Tailwind CSS and Lucide icons.

---

## 3. Technology Stack

- **Frontend**: React 18, Vite, JavaScript (ES6+), Tailwind CSS, React Router DOM, Axios, TanStack React Query, React Hook Form, Zod, Lucide React, Recharts, Sonner, date-fns
- **Backend**: Node.js, Express.js (ES Modules), MongoDB, Mongoose, JWT, bcrypt, Zod, Helmet, CORS, Morgan, Express Rate Limit, Cookie Parser, dotenv
- **Testing & Tooling**: Vitest, Supertest, React Testing Library, MongoDB Memory Server, ESLint, Prettier, npm workspaces

---

## 4. Application Architecture

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the complete request flow, security design, and Code0 integration bridge (`server/src/utils/code0Bridge.js`).

---

## 5. User Roles

| Role | Capabilities |
|---|---|
| **Customer** | Public registration, create/view/search own tickets, public replies, reopen/close resolved tickets, submit 1–5 satisfaction ratings, manage profile |
| **Support Agent** | View assigned queue, update status/priority, post public replies and private internal notes, record resolution summaries, monitor SLA deadlines |
| **Administrator** | View/assign/reassign all tickets, manage customers and provision agents, monitor analytics & SLA compliance, inspect audit logs, export CSV reports |

---

## 6. Ticket Lifecycle

`Open` -> `In Progress` <-> `Waiting for Customer` -> `Resolved` -> `Closed` (or `Reopened` by customer, which clears `resolvedAt` and recalculates `slaDeadline`).

---

## 7. Project Folder Structure

```text
supportdesk/
├── client/          # React + Vite frontend
│   └── src/
│       ├── components/  (ui, common, charts, tickets)
│       ├── pages/       (auth, customer, agent, admin, shared)
│       ├── layouts/
│       ├── routes/
│       ├── services/
│       ├── context/
│       ├── schemas/
│       ├── mocks/       (development-only preview fixtures)
│       └── tests/
├── server/          # Express + Mongoose backend
│   ├── src/
│   │   ├── config/
│   │   ├── constants/
│   │   ├── models/      (Reserved: Code0 Activity 1)
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── services/
│   │   ├── validators/
│   │   └── utils/
│   └── tests/           (Reserved: Code0 Activity 5)
└── docs/                # Architecture, API contracts, DB design, Code0 guides
```

---

## 8. Installation & Environment Setup

```bash
# Install all workspace dependencies
npm install

# Configure environment files (do not commit .env files)
cp client/.env.example client/.env
cp server/.env.example server/.env
```

Key environment variables:
- `client/.env`: `VITE_API_BASE_URL`, `VITE_USE_DEMO_FIXTURES` (`true` for dev preview before Code0 backend activities complete; set `false` for live MongoDB integration)
- `server/.env`: `PORT`, `CLIENT_ORIGIN`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `COOKIE_NAME`, `CSRF_COOKIE_NAME`

---

## 9. Database Setup

Start a local MongoDB instance (`mongodb://127.0.0.1:27017/supportdesk`) or configure a MongoDB Atlas connection string in `server/.env`. Once Code0 Activities 1 & 2 are completed, the development seed script will be added to populate sample admin, agent, customer, and ticket records.

---

## 10. Development & Testing Commands

```bash
# Run frontend preview only
npm run dev:client

# Run backend API server only
npm run dev:server

# Run both client and server concurrently
npm run dev

# Build frontend for production
npm run build

# Run frontend automated tests
npm run test:client

# Run backend integration tests (available after Code0 Activity 5)
npm run test:server

# Lint client and server
npm run lint
```

---

## 11. API Documentation

Complete endpoint specifications, validation rules, RBAC permissions, and response envelopes are documented in [docs/API_CONTRACTS.md](./docs/API_CONTRACTS.md).

---

## 12. Application Screenshots

_Screenshots will be captured and added here after all five Code0 activities are completed and the full application is verified end-to-end against live MongoDB._

---

## 13. AI-Assisted Development & Code0 Activities

This project follows a strict division of ownership between Antigravity and the **Code0 VS Code Extension**:
- **Code0 Activity 1**: MongoDB Schema Design (`User`, `Ticket`, `Comment`, `ActivityLog`, `Notification`) — _Pending_
- **Code0 Activity 2**: Authentication & RBAC (`authController`, `authRoutes`, `authMiddleware`, `roleMiddleware`, `authService`, `tokenUtils`) — _Pending_
- **Code0 Activity 3**: Ticket Management REST APIs (`ticketController`, `ticketRoutes`, `ticketService`, `ticketValidator`) — _Pending_
- **Code0 Activity 4**: Automatic Agent Assignment & SLA Management (`assignmentService`, `slaService`, `slaCalculator`) — _Pending_
- **Code0 Activity 5**: Backend Integration Testing & Debugging (`server/tests/*.test.js`) — _Pending_

Detailed prompts, acceptance criteria, and the activity log are maintained in [docs/CODE0_TASKS.md](./docs/CODE0_TASKS.md), [docs/CODE0_PROMPTS.md](./docs/CODE0_PROMPTS.md), and [docs/CODE0_USAGE.md](./docs/CODE0_USAGE.md).

---

## 14. Known Limitations & Future Enhancements

- **Current Status**: Backend endpoints dependent on Code0 Activities 1–4 intentionally fail closed with HTTP `503` until those activities are completed in Code0.
- **Future Enhancements**: Email/SMTP notifications, file attachments on tickets, canned agent responses, and business-hours SLA calendars.

---

## 15. Author

**Sanket Babasaheb Thorat**
