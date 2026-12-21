# SupportDesk — REST API Contracts

Base URL: `/api`

All responses follow a consistent JSON envelope:

**Success**:
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

**Error**:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "Valid email is required" }
  ]
}
```

**Pagination Meta (when paginated)**:
```json
{
  "items": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 42,
    "totalPages": 5
  }
}
```

**Security Headers & Cookies**:
- JWT stored in HTTP-only cookie (`supportdesk_token`, `SameSite=Lax`, `Secure` in production).
- CSRF double-submit cookie (`supportdesk_csrf`) must be echoed in the `X-CSRF-Token` request header for `POST`, `PATCH`, `PUT`, and `DELETE` requests when authenticated.

---

## 1. System — Antigravity

### `GET /api/health`
- **Access**: Public
- **Response `200`**:
  ```json
  {
    "success": true,
    "message": "SupportDesk API is running",
    "data": {
      "status": "ok",
      "database": "connected",
      "code0Modules": {
        "models": false,
        "auth": false,
        "tickets": false,
        "assignmentAndSla": false
      },
      "timestamp": "2026-12-21T13:00:00.000Z"
    }
  }
  ```

---

## 2. Authentication — Code0 (Activity 2)

### `POST /api/auth/register`
- **Access**: Public (always creates role `'customer'`; ignores or rejects privileged role fields)
- **Body**: `{ "name": "string (2-100)", "email": "string (email)", "password": "string (min 8)" }`
- **Response `201`**: Sets HTTP-only JWT cookie and CSRF cookie. Returns `{ user: { _id, name, email, role, department, phone, isActive, createdAt } }`.
- **Errors**: `400` validation error, `409` duplicate email.

### `POST /api/auth/login`
- **Access**: Public
- **Body**: `{ "email": "string", "password": "string" }`
- **Response `200`**: Sets HTTP-only JWT cookie and CSRF cookie. Returns `{ user }`.
- **Errors**: `400` validation error, `401` invalid credentials, `403` inactive account.

### `POST /api/auth/logout`
- **Access**: Authenticated (or idempotent public)
- **Response `200`**: Clears JWT and CSRF cookies. Returns `{}`.

### `GET /api/auth/me`
- **Access**: Authenticated (`customer`, `agent`, `admin`)
- **Response `200`**: Returns `{ user }`.
- **Errors**: `401` unauthenticated.

---

## 3. Tickets — Code0 (Activity 3) + Assignment/SLA (Activity 4)

### `POST /api/tickets`
- **Access**: `customer` (and optionally `admin` on behalf of a customer)
- **Body**: `{ "subject": "string (5-200)", "description": "string (10-5000)", "category": "enum", "priority": "Low|Medium|High|Critical" }`
- **Behavior**:
  - Generates sequential `ticketNumber` (`TKT-000001`).
  - Computes `slaDeadline` via `slaService` / `slaCalculator` (Activity 4).
  - Auto-assigns lowest-workload active agent via `assignmentService` (Activity 4); leaves `null` if none available.
  - Logs `ticket_created` (and `agent_assigned` if assigned) via `activityService.recordActivity(...)`.
  - Notifies assigned agent via `notificationService.createNotification(...)`.
- **Response `201`**: Returns `{ ticket }` (populated with `customer` and `assignedAgent` basic fields + computed `isOverdue`, `slaRemainingMs`).

### `GET /api/tickets`
- **Access**: `customer` (own tickets only), `agent` (assigned tickets only), `admin` (all tickets)
- **Query Params**: `page=1`, `limit=10`, `search`, `status`, `priority`, `category`, `assignedAgent` (admin only), `fromDate`, `toDate`, `overdue=true|false`, `sortBy=createdAt|updatedAt|slaDeadline|priority`, `sortOrder=asc|desc`
- **Response `200`**: `{ items: Ticket[], pagination }` (excludes soft-deleted tickets).

### `GET /api/tickets/:id`
- **Access**: `customer` (owner only), `agent` (assigned only), `admin` (all)
- **Response `200`**: `{ ticket }` with populated `customer`, `assignedAgent`, and SLA status fields.
- **Errors**: `400` invalid ObjectId, `403` forbidden, `404` not found or soft-deleted.

### `PATCH /api/tickets/:id`
- **Access**: `customer` (owner, only when status is `Open` or `Reopened`, subject/description/category only), `agent` (assigned, resolutionSummary/category), `admin` (all mutable fields)
- **Response `200`**: `{ ticket }`.

### `DELETE /api/tickets/:id`
- **Access**: `admin` (soft delete: sets `isDeleted: true`, `deletedAt: new Date()`)
- **Response `200`**: `{ id }`.

### `PATCH /api/tickets/:id/status`
- **Access**: `customer` (owner: only `Resolved -> Closed` or `Resolved -> Reopened`), `agent` (assigned: valid transitions), `admin` (valid transitions)
- **Body**: `{ "status": "Open|In Progress|Waiting for Customer|Resolved|Closed|Reopened", "resolutionSummary": "optional string (required when setting Resolved)" }`
- **Response `200`**: `{ ticket }`.

### `PATCH /api/tickets/:id/priority`
- **Access**: `agent` (assigned), `admin`
- **Body**: `{ "priority": "Low|Medium|High|Critical" }`
- **Behavior**: Updates priority, recalculates `slaDeadline` via Activity 4, logs `priority_changed`.
- **Response `200`**: `{ ticket }`.

### `PATCH /api/tickets/:id/assign`
- **Access**: `admin` only
- **Body**: `{ "agentId": "ObjectId | null" }`
- **Behavior**: Verifies target user is an active `agent`, updates `assignedAgent`, logs `agent_assigned` / `agent_reassigned`, notifies agent.
- **Response `200`**: `{ ticket }`.

---

## 4. Comments — Antigravity

### `GET /api/tickets/:id/comments`
- **Access**: `customer` (owner, public comments only: `isInternal: false`), `agent` (assigned, all comments), `admin` (all comments)
- **Response `200`**: `{ comments: Comment[] }` sorted ascending by `createdAt`.

### `POST /api/tickets/:id/comments`
- **Access**: `customer` (owner, `isInternal` forced `false`), `agent` (assigned, `isInternal` optional), `admin` (`isInternal` optional)
- **Body**: `{ "body": "string (1-3000)", "isInternal": false }`
- **Response `201`**: `{ comment }`. Records activity and creates notification (never notifies customer for internal notes).

---

## 5. Activity History — Antigravity

### `GET /api/tickets/:id/activity`
- **Access**: `customer` (owner, `isInternal: false` only), `agent` (assigned, all), `admin` (all)
- **Response `200`**: `{ activities: ActivityLog[] }` sorted descending by `createdAt`.

### `GET /api/activity`
- **Access**: `admin` only
- **Query Params**: `page=1`, `limit=20`, `action`, `ticketId`
- **Response `200`**: `{ items: ActivityLog[], pagination }`.

### Shared Service Interface for Code0 (`server/src/services/activityService.js`)
```js
export async function recordActivity({
  ticketId,
  actorId,
  action,
  description,
  metadata = {},
  isInternal = false,
})
```

---

## 6. Notifications — Antigravity

### `GET /api/notifications`
- **Access**: Authenticated (own notifications only)
- **Query Params**: `page=1`, `limit=20`, `unreadOnly=true|false`
- **Response `200`**: `{ items: Notification[], unreadCount: number, pagination }`.

### `PATCH /api/notifications/read-all`
- **Access**: Authenticated
- **Response `200`**: `{ modifiedCount }`.

### `PATCH /api/notifications/:id/read`
- **Access**: Authenticated (recipient only)
- **Response `200`**: `{ notification }`.

### Shared Service Interface for Code0 (`server/src/services/notificationService.js`)
```js
export async function createNotification({
  recipientId,
  ticketId = null,
  type,
  title,
  message,
})
```

---

## 7. Users — Antigravity

### `GET /api/users`
- **Access**: `admin` only
- **Query Params**: `page=1`, `limit=10`, `role`, `isActive`, `search`
- **Response `200`**: `{ items: User[], pagination }`.

### `GET /api/users/agents`
- **Access**: `admin`, `agent`
- **Query Params**: `includeInactive=false`
- **Response `200`**: `{ agents: Array<User & { activeTicketCount: number }> }`.

### `POST /api/users/agents`
- **Access**: `admin` only
- **Body**: `{ "name": "string", "email": "string", "password": "string (min 8)", "department": "optional string", "phone": "optional string" }`
- **Behavior**: Uses Code0's `authService.hashPassword` (Activity 2) to create an `agent` account.
- **Response `201`**: `{ user }`.

### `PATCH /api/users/:id/status`
- **Access**: `admin` only (cannot deactivate own admin account)
- **Body**: `{ "isActive": true | false }`
- **Response `200`**: `{ user }`.

### `PATCH /api/users/profile`
- **Access**: Authenticated (own profile only; cannot update `role` or `isActive`)
- **Body**: `{ "name": "string", "department": "optional string", "phone": "optional string" }`
- **Response `200`**: `{ user }`.

---

## 8. Analytics — Antigravity

### `GET /api/analytics/dashboard`
- **Access**: Authenticated (data scoped by role: `customer` -> own tickets, `agent` -> assigned tickets, `admin` -> all tickets)
- **Query Params**: `days=30`
- **Response `200`**: Role-appropriate KPI summary (`totalTickets`, `openTickets`, `inProgressTickets`, `waitingTickets`, `resolvedTickets`, `overdueTickets`, `activeAgents`, `avgResolutionHours`, `slaComplianceRate`, `averageRating`, `byStatus`, `byPriority`).

### `GET /api/analytics/trends`
- **Access**: `admin`, `agent`
- **Query Params**: `days=14` (7, 14, 30, 90)
- **Response `200`**: `{ trends: [{ date, created, resolved }] }`.

### `GET /api/analytics/agents`
- **Access**: `admin` only
- **Response `200`**: `{ agents: [{ _id, name, email, department, isActive, activeTickets, resolvedTickets, overdueTickets, avgResolutionHours }] }`.

---

## 9. Customer Satisfaction Ratings — Antigravity

### `POST /api/tickets/:id/rating`
- **Access**: `customer` (ticket owner only)
- **Preconditions**: Ticket status must be `Resolved` or `Closed`, and `satisfactionRating` must not already exist.
- **Body**: `{ "score": 1..5, "feedback": "optional string (max 1000)" }`
- **Response `201`**: `{ ticket }`.

---

## 10. CSV Reports Export — Antigravity

### `GET /api/reports/tickets/export`
- **Access**: `admin` (all tickets), `agent` (assigned tickets only)
- **Query Params**: `status`, `priority`, `category`, `assignedAgent` (admin only), `fromDate`, `toDate`
- **Response `200`**: `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="supportdesk-tickets.csv"`.
- **Security**: Sanitizes cells starting with `=`, `+`, `-`, `@`, `\t`, `\r` against CSV formula injection; excludes password hashes, tokens, and internal notes.
