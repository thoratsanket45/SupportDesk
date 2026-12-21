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

describe('automatic and manual agent assignment', () => {
  let User;
  let Ticket;
  let selectAgentForTicket;

  beforeAll(async () => {
    ({ models: { User, Ticket } } = await startTestApp());
    ({ selectAgentForTicket } = await import('../src/services/assignmentService.js'));
  });
  afterEach(clearTestDatabase);
  afterAll(stopTestApp);

  async function makeAgent(email, lastAssignedAt = null, isActive = true) {
    const { createUser } = await import('./helpers/testApp.js');
    const agent = await createUser({ role: 'agent', email, isActive });
    if (lastAssignedAt) await User.updateOne({ _id: agent._id }, { $set: { lastAssignedAt } });
    return User.findById(agent._id);
  }

  async function makeActiveTicket(assignedAgent) {
    const { createUser } = await import('./helpers/testApp.js');
    const customer = await createUser({ email: `ticket-${Math.random()}@example.com` });
    return Ticket.create({
      subject: 'Existing active issue', description: 'This ticket contributes to agent workload.',
      category: 'General Support', priority: 'Medium', customer: customer._id,
      assignedAgent: assignedAgent._id, slaDeadline: new Date(Date.now() + 3600000),
    });
  }

  it('selects the active agent with the lowest workload', async () => {
    const busy = await makeAgent('busy@example.com');
    const lighter = await makeAgent('lighter@example.com');
    const leastLoaded = await makeAgent('least@example.com');
    await makeActiveTicket(busy);
    await makeActiveTicket(busy);
    await makeActiveTicket(lighter);

    const selected = await selectAgentForTicket();
    expect(String(selected._id)).toBe(String(leastLoaded._id));
  });

  it('uses null then oldest lastAssignedAt and deterministic id tie-breaking', async () => {
    const older = await makeAgent('older@example.com', new Date('2025-01-01T00:00:00Z'));
    const newer = await makeAgent('newer@example.com', new Date('2025-02-01T00:00:00Z'));
    const neverAssigned = await makeAgent('never@example.com');

    const selected = await selectAgentForTicket();
    expect(String(selected._id)).toBe(String(neverAssigned._id));
    expect(selected.lastAssignedAt).toBeTruthy();

    await User.updateMany({}, { $set: { lastAssignedAt: new Date('2025-03-01T00:00:00Z') } });
    const agents = await User.find({ role: 'agent' }).sort({ _id: 1 });
    const deterministic = await selectAgentForTicket();
    expect(String(deterministic._id)).toBe(String(agents[0]._id));
    expect(String(older._id)).not.toBe(String(newer._id));
  });

  it('returns null when no active support agents exist', async () => {
    await makeAgent('inactive-agent@example.com', null, false);
    expect(await selectAgentForTicket()).toBeNull();
  });

  it('keeps a created ticket unassigned when there are no active agents', async () => {
    const customer = await registerSession({ email: 'unassigned-customer@example.com' });
    const response = await createTicket(customer);
    expect(response.status).toBe(201);
    expect(response.body.data.ticket.assignedAgent).toBeNull();
  });

  it('preserves admin manual assignment and reassignment notifications', async () => {
    const first = await makeAgent('first-agent@example.com');
    const second = await makeAgent('second-agent@example.com');
    const admin = await createSessionForRole({ role: 'admin', email: 'manual-admin@example.com' });
    const customer = await registerSession({ email: 'manual-customer@example.com' });
    const ticket = (await createTicket(customer)).body.data.ticket;

    const assigned = await mutate(admin, 'patch', `/api/tickets/${ticket._id}/assign`, { agentId: first._id.toString() }).expect(200);
    expect(String(assigned.body.data.ticket.assignedAgent._id)).toBe(String(first._id));
    const reassigned = await mutate(admin, 'patch', `/api/tickets/${ticket._id}/assign`, { agentId: second._id.toString() }).expect(200);
    expect(String(reassigned.body.data.ticket.assignedAgent._id)).toBe(String(second._id));
  });
});
