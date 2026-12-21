import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  clearTestDatabase,
  createSessionForRole,
  createTicket,
  mutate,
  registerSession,
  startTestApp,
  stopTestApp,
} from './helpers/testApp.js';

describe('SLA calculations and workflow integration', () => {
  let Ticket;
  let calculateSlaDeadline;
  let getSlaComplianceSummary;
  let computeSlaDeadline;
  let isTicketOverdue;
  let getRemainingSlaMs;
  let wasResolvedWithinSla;

  beforeAll(async () => {
    ({ models: { Ticket } } = await startTestApp());
    ({ calculateSlaDeadline, getSlaComplianceSummary } = await import('../src/services/slaService.js'));
    ({ computeSlaDeadline, isTicketOverdue, getRemainingSlaMs, wasResolvedWithinSla } = await import('../src/utils/slaCalculator.js'));
  });
  afterEach(clearTestDatabase);
  afterAll(stopTestApp);

  it.each([['Critical', 2], ['High', 8], ['Medium', 24], ['Low', 48]])('calculates %s deadline as %i elapsed hours', (priority, hours) => {
    const start = new Date('2026-01-02T10:15:00.000Z');
    expect(computeSlaDeadline(priority, start).getTime()).toBe(start.getTime() + hours * 3600000);
  });

  it('detects overdue only for active tickets and preserves negative remaining time', () => {
    const deadline = new Date('2026-01-02T10:00:00Z');
    const now = new Date('2026-01-02T10:00:00.001Z');
    expect(isTicketOverdue({ status: 'Open', slaDeadline: deadline }, now)).toBe(true);
    expect(getRemainingSlaMs({ status: 'Open', slaDeadline: deadline }, now)).toBe(-1);
    expect(isTicketOverdue({ status: 'Resolved', slaDeadline: deadline }, now)).toBe(false);
    expect(getRemainingSlaMs({ status: 'Closed', slaDeadline: deadline }, now)).toBe(0);
  });

  it('returns correct compliance and active overdue summary in one scoped calculation', async () => {
    const { createUser } = await import('./helpers/testApp.js');
    const customer = await createUser({ email: 'sla-summary@example.com' });
    const now = new Date();
    const deadline = new Date(now.getTime() - 3600000);
    await Ticket.create({ subject: 'On time resolution', description: 'Completed inside the expected SLA time.', category: 'General Support', customer: customer._id, status: 'Resolved', resolvedAt: new Date(deadline.getTime() - 1000), slaDeadline: deadline });
    await Ticket.create({ subject: 'Late resolution', description: 'Completed after the expected SLA time.', category: 'General Support', customer: customer._id, status: 'Closed', resolvedAt: new Date(deadline.getTime() + 1000), closedAt: new Date(), slaDeadline: deadline });
    await Ticket.create({ subject: 'Overdue active', description: 'Still open after the expected SLA time.', category: 'General Support', customer: customer._id, status: 'Open', slaDeadline: deadline });
    await Ticket.create({ subject: 'Soft deleted', description: 'Should not be counted by the SLA summary.', category: 'General Support', customer: customer._id, status: 'Resolved', resolvedAt: new Date(), slaDeadline: deadline, isDeleted: true });

    const summary = await getSlaComplianceSummary({ customer: customer._id });
    expect(summary).toEqual({ totalEvaluated: 2, withinSlaCount: 1, breachedCount: 1, overdueActiveCount: 1, complianceRate: 50 });
    expect(wasResolvedWithinSla({ status: 'Resolved', resolvedAt: new Date(deadline.getTime() - 1), slaDeadline: deadline })).toBe(true);
    expect(wasResolvedWithinSla({ status: 'Open', slaDeadline: deadline })).toBeNull();
  });

  it('recalculates SLA on priority change and from reopen time', async () => {
    const agent = await createSessionForRole({ role: 'agent', email: 'sla-agent@example.com' });
    const customer = await registerSession({ email: 'sla-customer@example.com' });
    const ticket = (await createTicket(customer)).body.data.ticket;
    const createdAt = new Date(ticket.createdAt).getTime();
    const changed = await mutate(agent, 'patch', `/api/tickets/${ticket._id}/priority`, { priority: 'Critical' }).expect(200);
    expect(new Date(changed.body.data.ticket.slaDeadline).getTime()).toBe(createdAt + 2 * 3600000);

    await Ticket.updateOne({ _id: ticket._id }, { $set: { status: 'Resolved', resolvedAt: new Date() } });
    const beforeReopen = Date.now();
    const reopened = await mutate(customer, 'patch', `/api/tickets/${ticket._id}/status`, { status: 'Reopened' }).expect(200);
    const reopenDeadline = new Date(reopened.body.data.ticket.slaDeadline).getTime();
    expect(reopenDeadline).toBeGreaterThanOrEqual(beforeReopen + 2 * 3600000 - 250);
    expect(reopenDeadline).toBeLessThanOrEqual(Date.now() + 2 * 3600000);
  });
});
