# SupportDesk — Database Design (MongoDB + Mongoose)

All 5 Mongoose models under `server/src/models/` are reserved for **Code0 Activity 1**. This document defines the exact collection schemas, field names, types, constraints, and indexes that both Antigravity-owned services and Code0-owned modules rely on.

---

## 1. `User` (`server/src/models/User.js`)

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `name` | `String` | required, trim, min 2, max 100 | Full display name |
| `email` | `String` | required, unique, lowercase, trim, valid email | Indexed uniquely |
| `passwordHash` | `String` | required, `select: false` | bcrypt hash (never returned by default) |
| `role` | `String` | enum `['customer', 'agent', 'admin']`, default `'customer'` | Public registration only creates `'customer'` |
| `department` | `String` | trim, max 80, default `''` | Useful for agents/admins |
| `phone` | `String` | trim, max 30, default `''` | Optional contact info |
| `isActive` | `Boolean` | default `true` | Inactive users cannot log in or receive auto-assignments |
| `lastAssignedAt` | `Date` | default `null` | Used by Activity 4 fair tie-breaking logic |
| `createdAt` | `Date` | timestamps: true | UTC |
| `updatedAt` | `Date` | timestamps: true | UTC |

**Indexes**:
- `{ email: 1 }` (unique)
- `{ role: 1, isActive: 1 }`

**JSON Transform**:
- Exclude `passwordHash` and `__v` in `toJSON` / `toObject`.

---

## 2. `Ticket` (`server/src/models/Ticket.js`)

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `ticketNumber` | `String` | required, unique, trim | Format `TKT-000001` (sequential, zero-padded 6 digits) |
| `subject` | `String` | required, trim, min 5, max 200 | Concise issue title |
| `description` | `String` | required, trim, min 10, max 5000 | Full problem description |
| `category` | `String` | required, enum: `'Technical Issue'`, `'Billing'`, `'Account Access'`, `'Product Inquiry'`, `'Feature Request'`, `'General Support'`, `'Other'` | Matches `server/src/constants/enums.js` |
| `priority` | `String` | required, enum: `'Low'`, `'Medium'`, `'High'`, `'Critical'`, default `'Medium'` | Determines SLA hours |
| `status` | `String` | required, enum: `'Open'`, `'In Progress'`, `'Waiting for Customer'`, `'Resolved'`, `'Closed'`, `'Reopened'`, default `'Open'` | Lifecycle state |
| `customer` | `ObjectId` | ref `'User'`, required | Ticket owner |
| `assignedAgent` | `ObjectId` | ref `'User'`, default `null` | Assigned support agent |
| `slaDeadline` | `Date` | required | UTC timestamp computed from priority |
| `resolutionSummary` | `String` | trim, max 2000, default `''` | Recorded when resolved |
| `resolvedAt` | `Date` | default `null` | UTC timestamp when resolved |
| `closedAt` | `Date` | default `null` | UTC timestamp when closed |
| `satisfactionRating` | `Object` | `{ score: Number (1..5), feedback: String (max 1000), ratedAt: Date }` | Default `null`; one rating per eligible ticket |
| `isDeleted` | `Boolean` | default `false` | Soft deletion flag |
| `deletedAt` | `Date` | default `null` | Soft deletion timestamp |
| `createdAt` | `Date` | timestamps: true | UTC |
| `updatedAt` | `Date` | timestamps: true | UTC |

**Indexes**:
- `{ ticketNumber: 1 }` (unique)
- `{ customer: 1, isDeleted: 1, createdAt: -1 }`
- `{ assignedAgent: 1, status: 1, isDeleted: 1 }`
- `{ status: 1, priority: 1, isDeleted: 1 }`
- `{ slaDeadline: 1, status: 1, isDeleted: 1 }`
- `{ subject: 'text', ticketNumber: 'text' }` (optional text search index)

**Helper Collection / Counter**:
- A lightweight `Counter` model (or atomic counter schema inside `Ticket.js`) may be used to guarantee atomic sequential `TKT-000001` generation under concurrent ticket creation.

---

## 3. `Comment` (`server/src/models/Comment.js`)

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `ticket` | `ObjectId` | ref `'Ticket'`, required | Parent ticket |
| `author` | `ObjectId` | ref `'User'`, required | Authoring user |
| `body` | `String` | required, trim, min 1, max 3000 | Comment text |
| `isInternal` | `Boolean` | default `false` | `true` for staff-only internal notes; never exposed to customers |
| `createdAt` | `Date` | timestamps: true | UTC |
| `updatedAt` | `Date` | timestamps: true | UTC |

**Indexes**:
- `{ ticket: 1, createdAt: 1 }`
- `{ ticket: 1, isInternal: 1, createdAt: 1 }`

---

## 4. `ActivityLog` (`server/src/models/ActivityLog.js`)

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `ticket` | `ObjectId` | ref `'Ticket'`, required | Related ticket |
| `actor` | `ObjectId` | ref `'User'`, required | User who triggered the event |
| `action` | `String` | required, enum from `ACTIVITY_TYPES` | e.g., `ticket_created`, `status_changed`, `internal_note_added` |
| `description` | `String` | required, trim, max 500 | Human-readable summary |
| `metadata` | `Mixed` | default `{}` | Structured diff (`from`, `to`, `agentId`, etc.) |
| `isInternal` | `Boolean` | default `false` | `true` for internal notes or staff-only entries |
| `createdAt` | `Date` | timestamps: true | UTC |

**Indexes**:
- `{ ticket: 1, createdAt: -1 }`
- `{ createdAt: -1 }`
- `{ ticket: 1, isInternal: 1, createdAt: -1 }`

---

## 5. `Notification` (`server/src/models/Notification.js`)

| Field | Type | Constraints / Default | Notes |
|---|---|---|---|
| `recipient` | `ObjectId` | ref `'User'`, required | User who receives the notification |
| `ticket` | `ObjectId` | ref `'Ticket'`, default `null` | Optional linked ticket |
| `type` | `String` | required, enum from `NOTIFICATION_TYPES` | e.g., `ticket_assigned`, `agent_reply` |
| `title` | `String` | required, trim, max 150 | Notification title |
| `message` | `String` | required, trim, max 500 | Notification body |
| `isRead` | `Boolean` | default `false` | Read status |
| `readAt` | `Date` | default `null` | UTC timestamp when marked read |
| `createdAt` | `Date` | timestamps: true | UTC |

**Indexes**:
- `{ recipient: 1, isRead: 1, createdAt: -1 }`
- `{ recipient: 1, createdAt: -1 }`

---

## 6. SLA & Lifecycle Rules

### SLA Deadlines (Elapsed Clock Hours, UTC)
- `Critical`: 2 hours
- `High`: 8 hours
- `Medium`: 24 hours
- `Low`: 48 hours

### How Events Affect SLA
1. **Ticket Creation**: `slaDeadline = createdAt + SLA_HOURS_BY_PRIORITY[priority]`.
2. **Priority Change**: Recalculate `slaDeadline` from the ticket's `createdAt` using the new priority's SLA hours (or from `now` if reopened).
3. **Resolution / Closure**: A resolved or closed ticket is evaluated for SLA compliance by checking `resolvedAt <= slaDeadline`. It is no longer flagged as overdue once resolved/closed.
4. **Reopening**: When a ticket transitions to `Reopened`, `resolvedAt` is cleared (`null`) and `slaDeadline` is recalculated from the reopen timestamp using the ticket's current priority hours.
