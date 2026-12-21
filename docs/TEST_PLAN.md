# SupportDesk — Test Plan & Verification Checklist

## 1. Frontend Automated Tests (Antigravity — Vitest + React Testing Library)

Run via: `npm run test:client`

| # | Area | Test Cases |
|---|---|---|
| 1 | Login Form | Validates required/invalid email, empty password, submits valid credentials |
| 2 | Registration Form | Validates name, email, password strength, confirm password match |
| 3 | Create Ticket Form | Validates subject min length, description min length, category, priority |
| 4 | Ticket List | Renders tickets, searches by ticket ID/subject, filters by status/priority, shows loading & error states |
| 5 | Role-Based Navigation | Renders Customer, Agent, and Admin sidebar links according to authenticated role |
| 6 | Notifications | Renders unread badge, notification items, and empty state |
| 7 | Empty Dashboard States | Renders clean empty states when a user has zero tickets |

---

## 2. Backend Integration Tests (Reserved for Code0 Activity 5 — Vitest + Supertest + MongoDB Memory Server)

Run via: `npm run test:server`

### `server/tests/auth.test.js`
1. Successful customer registration (`201`, sets HTTP-only cookie + CSRF cookie, forces role `'customer'`)
2. Duplicate email rejection (`409`)
3. Invalid login credentials (`401`)
4. Unauthorized API access without cookie (`401`)
5. Deactivated user login rejection (`403`)

### `server/tests/ticket.test.js`
6. Ticket creation & MongoDB persistence (`201`, sequential `TKT-000001`)
7. Invalid priority rejection (`400`)
8. Ticket resolution with `resolutionSummary` (`200`, sets `resolvedAt`)
9. Customer reopening a resolved ticket (`200`, clears `resolvedAt`)
10. Invalid ObjectId handling (`400`)
11. Soft-deleted ticket access returns `404` and is excluded from listings

### `server/tests/assignment.test.js`
12. Automatic assignment selects active agent with lowest active workload
13. Fair tie-breaking across equal-workload agents (`lastAssignedAt`)
14. Graceful unassigned behavior (`assignedAgent: null`) when no active agents exist
15. Admin manual agent assignment and reassignment (`200`)

### `server/tests/sla.test.js`
16. SLA deadline calculation for `Critical` (2h), `High` (8h), `Medium` (24h), `Low` (48h)
17. Overdue ticket detection and SLA compliance rate calculation
18. Priority change and ticket reopen recalculate `slaDeadline`

### `server/tests/accessControl.test.js`
19. Customer accessing another customer's ticket (`403`)
20. Agent accessing an unassigned ticket (`403`)
21. Customer attempting admin operations (`403`)
22. Internal notes never returned to customers in comments, activity logs, or exports
23. Unauthorized notification read access (`403` / `404`)
