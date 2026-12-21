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

describe('comment visibility, resolution history, and notifications', () => {
  let Notification;

  beforeAll(async () => {
    ({ models: { Notification } } = await startTestApp());
  });
  afterEach(clearTestDatabase);
  afterAll(stopTestApp);

  it('hides internal notes from customers and does not notify them about internal notes', async () => {
    const agent = await createSessionForRole({ role: 'agent', email: 'comment-agent@example.com' });
    const customer = await registerSession({ email: 'comment-customer@example.com' });
    const ticket = (await createTicket(customer)).body.data.ticket;
    expect(String(ticket.assignedAgent._id)).toBe(agent.user._id);

    await mutate(agent, 'post', `/api/tickets/${ticket._id}/comments`, { body: 'Private staff note.', isInternal: true }).expect(201);
    await mutate(agent, 'post', `/api/tickets/${ticket._id}/comments`, { body: 'Public reply.', isInternal: false }).expect(201);
    const customerComments = await customer.agent.get(`/api/tickets/${ticket._id}/comments`).expect(200);
    const agentComments = await agent.agent.get(`/api/tickets/${ticket._id}/comments`).expect(200);

    expect(customerComments.body.data.comments).toHaveLength(1);
    expect(customerComments.body.data.comments[0].body).toBe('Public reply.');
    expect(agentComments.body.data.comments).toHaveLength(2);
    expect(await Notification.countDocuments({ recipient: customer.user._id, type: 'agent_reply' })).toBe(1);
  });

  it('keeps notifications private to their recipient', async () => {
    const recipient = await createSessionForRole({ role: 'agent', email: 'notification-recipient@example.com' });
    const other = await createSessionForRole({ role: 'customer', email: 'notification-other@example.com' });
    const notification = await Notification.create({
      recipient: recipient.user._id, type: 'ticket_assigned', title: 'Assigned', message: 'A ticket was assigned.',
    });

    await mutate(other, 'patch', `/api/notifications/${notification._id}/read`, {}).expect(403);
    const ownList = await recipient.agent.get('/api/notifications').expect(200);
    expect(ownList.body.data.items.some((item) => item._id === String(notification._id))).toBe(true);
  });

  it('returns resolution history to the ticket owner and blocks unassigned agents', async () => {
    const assignedAgent = await createSessionForRole({ role: 'agent', email: 'history-assigned@example.com' });
    const customer = await registerSession({ email: 'history-customer@example.com' });
    const ticket = (await createTicket(customer)).body.data.ticket;
    const otherAgent = await createSessionForRole({ role: 'agent', email: 'history-agent@example.com' });

    expect(String(ticket.assignedAgent._id)).toBe(assignedAgent.user._id);
    await otherAgent.agent.get(`/api/tickets/${ticket._id}`).expect(403);
    await mutate(assignedAgent, 'patch', `/api/tickets/${ticket._id}/status`, {
      status: 'Resolved', resolutionSummary: 'Verified account access was restored.',
    }).expect(200);
    const history = await customer.agent.get(`/api/tickets/${ticket._id}/activity`).expect(200);
    expect(history.body.data.activities.some((entry) => entry.action === 'ticket_resolved')).toBe(true);
  });
});
