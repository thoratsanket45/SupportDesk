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

describe('ticket management', () => {
  let app;
  let Ticket;

  beforeAll(async () => {
    ({ app, models: { Ticket } } = await startTestApp());
  });
  afterEach(clearTestDatabase);
  afterAll(stopTestApp);

  it('creates and persists a ticket with generated number and SLA fields', async () => {
    const customer = await registerSession({ email: 'ticket-create@example.com' });
    const response = await createTicket(customer);

    expect(response.status).toBe(201);
    expect(response.body.data.ticket.ticketNumber).toBe('TKT-000001');
    expect(response.body.data.ticket.customer._id).toBe(customer.user._id);
    expect(response.body.data.ticket.slaDeadline).toBeTruthy();
    expect(await Ticket.countDocuments({ customer: customer.user._id })).toBe(1);
  });

  it('rejects invalid ticket input and invalid priority', async () => {
    const customer = await registerSession({ email: 'ticket-invalid@example.com' });
    expect((await createTicket(customer, { subject: 'bad', description: 'short' })).status).toBe(400);
    expect((await createTicket(customer, { priority: 'Urgent' })).status).toBe(400);
    expect(await Ticket.countDocuments()).toBe(0);
  });

  it('prevents one customer from reading another customer ticket', async () => {
    const owner = await registerSession({ email: 'owner@example.com' });
    const other = await registerSession({ email: 'other@example.com' });
    const created = await createTicket(owner);
    await other.agent.get(`/api/tickets/${created.body.data.ticket._id}`).expect(403);
    const list = await other.agent.get('/api/tickets').expect(200);
    expect(list.body.data.items).toHaveLength(0);
  });

  it('rejects invalid database identifiers with 400', async () => {
    const customer = await registerSession({ email: 'bad-id@example.com' });
    await customer.agent.get('/api/tickets/not-an-object-id').expect(400);
  });

  it('validates status transitions and records resolution history', async () => {
    const agent = await createSessionForRole({ role: 'agent', email: 'assigned-agent@example.com' });
    const customer = await registerSession({ email: 'resolve-owner@example.com' });
    const ticket = (await createTicket(customer)).body.data.ticket;
    expect(String(ticket.assignedAgent._id)).toBe(agent.user._id);

    await mutate(agent, 'patch', `/api/tickets/${ticket._id}/status`, { status: 'Resolved' }).expect(400);
    const resolved = await mutate(agent, 'patch', `/api/tickets/${ticket._id}/status`, {
      status: 'Resolved', resolutionSummary: 'Reset the account credentials.',
    }).expect(200);
    expect(resolved.body.data.ticket.resolvedAt).toBeTruthy();
    expect(resolved.body.data.ticket.resolutionSummary).toBe('Reset the account credentials.');

    const history = await customer.agent.get(`/api/tickets/${ticket._id}/activity`).expect(200);
    expect(history.body.data.activities.some((entry) => entry.action === 'ticket_resolved')).toBe(true);
  });

  it('allows a customer to reopen a resolved ticket and recalculates its deadline', async () => {
    const customer = await registerSession({ email: 'reopen-owner@example.com' });
    const ticket = (await createTicket(customer)).body.data.ticket;
    await Ticket.updateOne({ _id: ticket._id }, { $set: { status: 'Resolved', resolvedAt: new Date() } });
    const before = new Date();
    const reopened = await mutate(customer, 'patch', `/api/tickets/${ticket._id}/status`, { status: 'Reopened' }).expect(200);

    expect(reopened.body.data.ticket.status).toBe('Reopened');
    expect(reopened.body.data.ticket.resolvedAt).toBeNull();
    expect(new Date(reopened.body.data.ticket.slaDeadline).getTime()).toBeGreaterThanOrEqual(before.getTime() + 23 * 60 * 60 * 1000);
  });

  it('soft deletes tickets and excludes them from reads and lists', async () => {
    const customer = await registerSession({ email: 'deleted-owner@example.com' });
    const admin = await createSessionForRole({ role: 'admin', email: 'ticket-admin@example.com' });
    const ticket = (await createTicket(customer)).body.data.ticket;

    await mutate(admin, 'delete', `/api/tickets/${ticket._id}`).expect(200);
    await customer.agent.get(`/api/tickets/${ticket._id}`).expect(404);
    const list = await customer.agent.get('/api/tickets').expect(200);
    expect(list.body.data.items).toHaveLength(0);
    expect((await Ticket.findById(ticket._id)).isDeleted).toBe(true);
  });

  it('supports search, filtering, pagination, and sort query validation', async () => {
    const customer = await registerSession({ email: 'list-owner@example.com' });
    await createTicket(customer, { subject: 'Billing refund request', category: 'Billing' });
    await createTicket(customer, { subject: 'Technical login issue', category: 'Technical Issue', priority: 'High' });
    const response = await customer.agent.get('/api/tickets?search=login&category=Technical%20Issue&priority=High&page=1&limit=1&sortBy=createdAt&sortOrder=desc').expect(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.pagination.total).toBe(1);
    await customer.agent.get('/api/tickets?sortBy=passwordHash').expect(400);
  });
});
