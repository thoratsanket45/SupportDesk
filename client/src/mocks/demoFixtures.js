import { ACTIVE_STATUSES, SLA_HOURS_BY_PRIORITY } from '../constants/ticketConstants';

const now = Date.now();
const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();
const hoursFromNow = (h) => new Date(now + h * 3600 * 1000).toISOString();

const initialUsers = [
  {
    _id: 'usr-admin-1',
    name: 'Aarav Kulkarni',
    email: 'admin@supportdesk.demo',
    role: 'admin',
    department: 'Support Operations',
    phone: '+91 98200 10001',
    isActive: true,
    createdAt: hoursAgo(720),
  },
  {
    _id: 'usr-agent-1',
    name: 'Priya Deshmukh',
    email: 'priya@supportdesk.demo',
    role: 'agent',
    department: 'Cloud Infrastructure',
    phone: '+91 98200 20001',
    isActive: true,
    createdAt: hoursAgo(600),
  },
  {
    _id: 'usr-agent-2',
    name: 'Rohan Joshi',
    email: 'rohan@supportdesk.demo',
    role: 'agent',
    department: 'Billing & Accounts',
    phone: '+91 98200 20002',
    isActive: true,
    createdAt: hoursAgo(580),
  },
  {
    _id: 'usr-agent-3',
    name: 'Meera Nair',
    email: 'meera@supportdesk.demo',
    role: 'agent',
    department: 'Application Support',
    phone: '+91 98200 20003',
    isActive: true,
    createdAt: hoursAgo(540),
  },
  {
    _id: 'usr-cust-1',
    name: 'Ananya Sharma',
    email: 'ananya@acme.demo',
    role: 'customer',
    department: 'Engineering',
    phone: '+91 98200 30001',
    isActive: true,
    createdAt: hoursAgo(400),
  },
  {
    _id: 'usr-cust-2',
    name: 'Vikram Patel',
    email: 'vikram@northstar.demo',
    role: 'customer',
    department: 'Finance',
    phone: '+91 98200 30002',
    isActive: true,
    createdAt: hoursAgo(360),
  },
  {
    _id: 'usr-cust-3',
    name: 'Sneha Verma',
    email: 'sneha@veridian.demo',
    role: 'customer',
    department: 'Product',
    phone: '+91 98200 30003',
    isActive: true,
    createdAt: hoursAgo(300),
  },
];

const pickUser = (id) => {
  const user = initialUsers.find((u) => u._id === id);
  return user ? { _id: user._id, name: user.name, email: user.email, role: user.role, department: user.department } : null;
};

const initialTickets = [
  {
    _id: 'tkt-1',
    ticketNumber: 'TKT-000001',
    subject: 'Production API gateway returning 502 on webhook callbacks',
    description:
      'Since 09:30 UTC our webhook receiver is receiving intermittent 502 Bad Gateway responses from the eu-west endpoint. Retries succeed after 20 seconds.',
    category: 'Technical Issue',
    priority: 'Critical',
    status: 'In Progress',
    customer: pickUser('usr-cust-1'),
    assignedAgent: pickUser('usr-agent-1'),
    slaDeadline: hoursAgo(1.2),
    resolutionSummary: '',
    resolvedAt: null,
    closedAt: null,
    satisfactionRating: null,
    createdAt: hoursAgo(3.2),
    updatedAt: hoursAgo(0.5),
  },
  {
    _id: 'tkt-2',
    ticketNumber: 'TKT-000002',
    subject: 'Duplicate invoice generated for December subscription cycle',
    description:
      'Our finance team noticed two identical PDF invoices (#INV-2026-441 and #INV-2026-442) for the same workspace plan. Please confirm only one charge will be settled.',
    category: 'Billing',
    priority: 'High',
    status: 'Open',
    customer: pickUser('usr-cust-2'),
    assignedAgent: pickUser('usr-agent-2'),
    slaDeadline: hoursFromNow(1.5),
    resolutionSummary: '',
    resolvedAt: null,
    closedAt: null,
    satisfactionRating: null,
    createdAt: hoursAgo(6.5),
    updatedAt: hoursAgo(2),
  },
  {
    _id: 'tkt-3',
    ticketNumber: 'TKT-000003',
    subject: 'Unable to enable SSO SAML login for new engineering hires',
    description:
      'After uploading the Okta metadata XML, users get redirected back to the login screen with an invalid assertion audience error.',
    category: 'Account Access',
    priority: 'High',
    status: 'Waiting for Customer',
    customer: pickUser('usr-cust-1'),
    assignedAgent: pickUser('usr-agent-1'),
    slaDeadline: hoursFromNow(4.5),
    resolutionSummary: '',
    resolvedAt: null,
    closedAt: null,
    satisfactionRating: null,
    createdAt: hoursAgo(3.5),
    updatedAt: hoursAgo(1),
  },
  {
    _id: 'tkt-4',
    ticketNumber: 'TKT-000004',
    subject: 'CSV export drops UTF-8 characters in customer names',
    description:
      'When exporting monthly reports to CSV and opening in Excel, accented characters appear garbled. Adding a UTF-8 BOM should resolve this.',
    category: 'Feature Request',
    priority: 'Medium',
    status: 'Resolved',
    customer: pickUser('usr-cust-3'),
    assignedAgent: pickUser('usr-agent-3'),
    slaDeadline: hoursFromNow(6),
    resolutionSummary:
      'Updated the CSV export stream to include a UTF-8 BOM header and verified Excel import compatibility.',
    resolvedAt: hoursAgo(4),
    closedAt: null,
    satisfactionRating: { score: 5, feedback: 'Fast turnaround and works cleanly in Excel now.', ratedAt: hoursAgo(2) },
    createdAt: hoursAgo(18),
    updatedAt: hoursAgo(4),
  },
  {
    _id: 'tkt-5',
    ticketNumber: 'TKT-000005',
    subject: 'Clarification on API rate limits for batch ticket imports',
    description:
      'We plan to migrate 3,500 historical tickets over the weekend. Could you confirm the burst rate limit per minute?',
    category: 'Product Inquiry',
    priority: 'Low',
    status: 'Closed',
    customer: pickUser('usr-cust-1'),
    assignedAgent: pickUser('usr-agent-3'),
    slaDeadline: hoursAgo(12),
    resolutionSummary:
      'Shared rate-limit documentation (120 req/min default) and provided guidance on chunked batch requests.',
    resolvedAt: hoursAgo(26),
    closedAt: hoursAgo(20),
    satisfactionRating: { score: 4, feedback: 'Clear and helpful explanation.', ratedAt: hoursAgo(19) },
    createdAt: hoursAgo(60),
    updatedAt: hoursAgo(20),
  },
  {
    _id: 'tkt-6',
    ticketNumber: 'TKT-000006',
    subject: 'Notification badge count does not reset after marking all read',
    description:
      'After clicking Mark all as read on the notifications page, the top bar badge still displays 3 until a full browser refresh.',
    category: 'Technical Issue',
    priority: 'Medium',
    status: 'Reopened',
    customer: pickUser('usr-cust-1'),
    assignedAgent: pickUser('usr-agent-3'),
    slaDeadline: hoursFromNow(14),
    resolutionSummary: '',
    resolvedAt: null,
    closedAt: null,
    satisfactionRating: null,
    createdAt: hoursAgo(30),
    updatedAt: hoursAgo(2),
  },
  {
    _id: 'tkt-7',
    ticketNumber: 'TKT-000007',
    subject: 'Role permissions update for regional billing managers',
    description:
      'Need confirmation on whether read-only finance contacts can download monthly billing statements without admin privileges.',
    category: 'General Support',
    priority: 'Low',
    status: 'Open',
    customer: pickUser('usr-cust-2'),
    assignedAgent: pickUser('usr-agent-2'),
    slaDeadline: hoursFromNow(38),
    resolutionSummary: '',
    resolvedAt: null,
    closedAt: null,
    satisfactionRating: null,
    createdAt: hoursAgo(10),
    updatedAt: hoursAgo(10),
  },
  {
    _id: 'tkt-8',
    ticketNumber: 'TKT-000008',
    subject: 'Database backup schedule window adjustment request',
    description:
      'Requesting to shift the automated snapshot window from 04:00 UTC to 01:00 UTC to avoid overlap with our nightly ETL.',
    category: 'Technical Issue',
    priority: 'High',
    status: 'In Progress',
    customer: pickUser('usr-cust-3'),
    assignedAgent: pickUser('usr-agent-1'),
    slaDeadline: hoursAgo(0.5),
    resolutionSummary: '',
    resolvedAt: null,
    closedAt: null,
    satisfactionRating: null,
    createdAt: hoursAgo(8.5),
    updatedAt: hoursAgo(1.2),
  },
];

const initialComments = [
  {
    _id: 'cmt-1',
    ticket: 'tkt-1',
    author: pickUser('usr-agent-1'),
    body: 'Thanks for reporting this, Ananya. I am checking our eu-west ingress logs right now and will update you within 20 minutes.',
    isInternal: false,
    createdAt: hoursAgo(2.8),
  },
  {
    _id: 'cmt-2',
    ticket: 'tkt-1',
    author: pickUser('usr-agent-1'),
    body: 'Internal note: upstream worker pool hit 95% connection saturation at 09:32 UTC. Scaling pool from 20 to 40.',
    isInternal: true,
    createdAt: hoursAgo(2.1),
  },
  {
    _id: 'cmt-3',
    ticket: 'tkt-1',
    author: pickUser('usr-cust-1'),
    body: 'Appreciate the quick check. We are seeing fewer 502s over the last 10 minutes.',
    isInternal: false,
    createdAt: hoursAgo(0.8),
  },
  {
    _id: 'cmt-4',
    ticket: 'tkt-3',
    author: pickUser('usr-agent-1'),
    body: 'Could you share the Entity ID configured in your Okta SAML app settings so we can verify it matches our ACS URL?',
    isInternal: false,
    createdAt: hoursAgo(1.5),
  },
];

const initialActivities = [
  {
    _id: 'act-1',
    ticket: { _id: 'tkt-1', ticketNumber: 'TKT-000001', subject: initialTickets[0].subject },
    actor: pickUser('usr-cust-1'),
    action: 'ticket_created',
    description: 'Created ticket TKT-000001 with Critical priority',
    isInternal: false,
    createdAt: hoursAgo(3.2),
  },
  {
    _id: 'act-2',
    ticket: { _id: 'tkt-1', ticketNumber: 'TKT-000001', subject: initialTickets[0].subject },
    actor: pickUser('usr-admin-1'),
    action: 'agent_assigned',
    description: 'Automatically assigned to Priya Deshmukh',
    isInternal: false,
    createdAt: hoursAgo(3.15),
  },
  {
    _id: 'act-3',
    ticket: { _id: 'tkt-1', ticketNumber: 'TKT-000001', subject: initialTickets[0].subject },
    actor: pickUser('usr-agent-1'),
    action: 'internal_note_added',
    description: 'Added an internal note regarding connection pool scaling',
    isInternal: true,
    createdAt: hoursAgo(2.1),
  },
  {
    _id: 'act-4',
    ticket: { _id: 'tkt-4', ticketNumber: 'TKT-000004', subject: initialTickets[3].subject },
    actor: pickUser('usr-agent-3'),
    action: 'ticket_resolved',
    description: 'Marked ticket TKT-000004 as Resolved',
    isInternal: false,
    createdAt: hoursAgo(4),
  },
];

const initialNotifications = [
  {
    _id: 'ntf-1',
    recipient: 'usr-cust-1',
    ticket: 'tkt-1',
    type: 'agent_reply',
    title: 'New reply on TKT-000001',
    message: 'Priya Deshmukh replied to "Production API gateway returning 502 on webhook callbacks".',
    isRead: false,
    createdAt: hoursAgo(2.8),
  },
  {
    _id: 'ntf-2',
    recipient: 'usr-agent-1',
    ticket: 'tkt-1',
    type: 'customer_reply',
    title: 'Customer responded on TKT-000001',
    message: 'Ananya Sharma added a new message on TKT-000001.',
    isRead: false,
    createdAt: hoursAgo(0.8),
  },
  {
    _id: 'ntf-3',
    recipient: 'usr-admin-1',
    ticket: 'tkt-1',
    type: 'status_changed',
    title: 'SLA Warning on TKT-000001',
    message: 'Critical ticket TKT-000001 has exceeded its 2-hour SLA deadline.',
    isRead: false,
    createdAt: hoursAgo(1.1),
  },
  {
    _id: 'ntf-4',
    recipient: 'usr-admin-1',
    ticket: 'tkt-4',
    type: 'ticket_resolved',
    title: 'Ticket TKT-000004 resolved',
    message: 'Meera Nair resolved TKT-000004 within SLA.',
    isRead: true,
    createdAt: hoursAgo(4),
  },
];

// Mutable in-memory store strictly for local development preview
const demoState = {
  currentUserId: 'usr-admin-1',
  users: [...initialUsers],
  tickets: [...initialTickets],
  comments: [...initialComments],
  activities: [...initialActivities],
  notifications: [...initialNotifications],
  counter: initialTickets.length,
};

function enrichTicket(ticket) {
  const isActive = ACTIVE_STATUSES.includes(ticket.status);
  const slaRemainingMs = isActive ? new Date(ticket.slaDeadline).getTime() - Date.now() : 0;
  return {
    ...ticket,
    isOverdue: isActive && slaRemainingMs < 0,
    slaRemainingMs,
  };
}

export const demoStore = {
  getCurrentUser() {
    return demoState.users.find((u) => u._id === demoState.currentUserId) || null;
  },

  switchDemoRole(role) {
    const target = demoState.users.find((u) => u.role === role && u.isActive);
    if (target) {
      demoState.currentUserId = target._id;
    }
    return target;
  },

  login({ email }) {
    const found = demoState.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!found) {
      // Allow logging in with any email in demo mode as customer for quick preview
      const fallback = demoState.users.find((u) => u.role === 'admin');
      demoState.currentUserId = fallback._id;
      return fallback;
    }
    demoState.currentUserId = found._id;
    return found;
  },

  register({ name, email }) {
    const newUser = {
      _id: `usr-cust-${Date.now()}`,
      name,
      email,
      role: 'customer',
      department: '',
      phone: '',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    demoState.users.push(newUser);
    demoState.currentUserId = newUser._id;
    return newUser;
  },

  logout() {
    demoState.currentUserId = null;
  },

  listTickets(params = {}) {
    const user = this.getCurrentUser();
    let list = demoState.tickets.map(enrichTicket);

    if (user?.role === 'customer') {
      list = list.filter((t) => t.customer?._id === user._id);
    } else if (user?.role === 'agent') {
      list = list.filter((t) => t.assignedAgent?._id === user._id);
    }

    if (params.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (t) => t.ticketNumber.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q)
      );
    }
    if (params.status) list = list.filter((t) => t.status === params.status);
    if (params.priority) list = list.filter((t) => t.priority === params.priority);
    if (params.category) list = list.filter((t) => t.category === params.category);
    if (params.assignedAgent) list = list.filter((t) => t.assignedAgent?._id === params.assignedAgent);
    if (params.overdue === 'true' || params.overdue === true) {
      list = list.filter((t) => t.isOverdue);
    }

    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const page = Number(params.page) || 1;
    const limit = Number(params.limit) || 10;
    const total = list.length;
    const start = (page - 1) * limit;
    const items = list.slice(start, start + limit);

    return {
      items,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  },

  getTicketById(id) {
    const ticket = demoState.tickets.find((t) => t._id === id);
    if (!ticket) throw new Error('Ticket not found');
    return enrichTicket(ticket);
  },

  createTicket(payload) {
    const user = this.getCurrentUser();
    demoState.counter += 1;
    const num = String(demoState.counter).padStart(6, '0');
    const slaHours = SLA_HOURS_BY_PRIORITY[payload.priority] || 24;
    const activeAgents = demoState.users.filter((u) => u.role === 'agent' && u.isActive);
    const assignedAgent = activeAgents[0] ? pickUser(activeAgents[0]._id) : null;

    const newTicket = {
      _id: `tkt-${Date.now()}`,
      ticketNumber: `TKT-${num}`,
      subject: payload.subject,
      description: payload.description,
      category: payload.category,
      priority: payload.priority,
      status: 'Open',
      customer: user ? pickUser(user._id) || user : pickUser('usr-cust-1'),
      assignedAgent,
      slaDeadline: new Date(Date.now() + slaHours * 3600 * 1000).toISOString(),
      resolutionSummary: '',
      resolvedAt: null,
      closedAt: null,
      satisfactionRating: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    demoState.tickets.unshift(newTicket);
    demoState.activities.unshift({
      _id: `act-${Date.now()}`,
      ticket: { _id: newTicket._id, ticketNumber: newTicket.ticketNumber, subject: newTicket.subject },
      actor: newTicket.customer,
      action: 'ticket_created',
      description: `Created ticket ${newTicket.ticketNumber}`,
      isInternal: false,
      createdAt: newTicket.createdAt,
    });
    return enrichTicket(newTicket);
  },

  updateTicketStatus(id, { status, resolutionSummary }) {
    const ticket = demoState.tickets.find((t) => t._id === id);
    if (!ticket) throw new Error('Ticket not found');
    ticket.status = status;
    ticket.updatedAt = new Date().toISOString();
    if (status === 'Resolved') {
      ticket.resolutionSummary = resolutionSummary || ticket.resolutionSummary;
      ticket.resolvedAt = new Date().toISOString();
    } else if (status === 'Closed') {
      ticket.closedAt = new Date().toISOString();
    } else if (status === 'Reopened') {
      ticket.resolvedAt = null;
      const slaHours = SLA_HOURS_BY_PRIORITY[ticket.priority] || 24;
      ticket.slaDeadline = new Date(Date.now() + slaHours * 3600 * 1000).toISOString();
    }
    return enrichTicket(ticket);
  },

  updateTicketPriority(id, priority) {
    const ticket = demoState.tickets.find((t) => t._id === id);
    if (!ticket) throw new Error('Ticket not found');
    ticket.priority = priority;
    const slaHours = SLA_HOURS_BY_PRIORITY[priority] || 24;
    ticket.slaDeadline = new Date(new Date(ticket.createdAt).getTime() + slaHours * 3600 * 1000).toISOString();
    ticket.updatedAt = new Date().toISOString();
    return enrichTicket(ticket);
  },

  assignTicket(id, agentId) {
    const ticket = demoState.tickets.find((t) => t._id === id);
    if (!ticket) throw new Error('Ticket not found');
    ticket.assignedAgent = agentId ? pickUser(agentId) : null;
    ticket.updatedAt = new Date().toISOString();
    return enrichTicket(ticket);
  },

  getComments(ticketId) {
    const user = this.getCurrentUser();
    return demoState.comments
      .filter((c) => c.ticket === ticketId && (user?.role !== 'customer' || !c.isInternal))
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  },

  addComment(ticketId, { body, isInternal }) {
    const user = this.getCurrentUser();
    const comment = {
      _id: `cmt-${Date.now()}`,
      ticket: ticketId,
      author: user,
      body,
      isInternal: user?.role === 'customer' ? false : Boolean(isInternal),
      createdAt: new Date().toISOString(),
    };
    demoState.comments.push(comment);
    return comment;
  },

  getTicketActivity(ticketId) {
    const user = this.getCurrentUser();
    return demoState.activities.filter(
      (a) => (a.ticket?._id || a.ticket) === ticketId && (user?.role !== 'customer' || !a.isInternal)
    );
  },

  getAllActivity() {
    return {
      items: demoState.activities,
      pagination: { page: 1, limit: 20, total: demoState.activities.length, totalPages: 1 },
    };
  },

  getNotifications() {
    const user = this.getCurrentUser();
    const items = demoState.notifications.filter((n) => n.recipient === user?._id);
    return {
      items,
      unreadCount: items.filter((n) => !n.isRead).length,
      pagination: { page: 1, limit: 20, total: items.length, totalPages: 1 },
    };
  },

  markNotificationRead(id) {
    const target = demoState.notifications.find((n) => n._id === id);
    if (target) target.isRead = true;
    return target;
  },

  markAllNotificationsRead() {
    const user = this.getCurrentUser();
    demoState.notifications.forEach((n) => {
      if (n.recipient === user?._id) n.isRead = true;
    });
    return { modifiedCount: 1 };
  },

  listUsers(params = {}) {
    let list = [...demoState.users];
    if (params.role) list = list.filter((u) => u.role === params.role);
    if (params.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    }
    return {
      items: list,
      pagination: { page: 1, limit: 20, total: list.length, totalPages: 1 },
    };
  },

  listAgents() {
    return demoState.users
      .filter((u) => u.role === 'agent')
      .map((agent) => ({
        ...agent,
        activeTicketCount: demoState.tickets.filter(
          (t) => t.assignedAgent?._id === agent._id && ACTIVE_STATUSES.includes(t.status)
        ).length,
      }));
  },

  createAgent(payload) {
    const agent = {
      _id: `usr-agent-${Date.now()}`,
      name: payload.name,
      email: payload.email,
      role: 'agent',
      department: payload.department || 'General Support',
      phone: payload.phone || '',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    demoState.users.push(agent);
    return agent;
  },

  toggleUserStatus(id, isActive) {
    const target = demoState.users.find((u) => u._id === id);
    if (!target) throw new Error('User not found');
    target.isActive = isActive;
    return target;
  },

  updateProfile(payload) {
    const user = this.getCurrentUser();
    if (!user) throw new Error('Not authenticated');
    user.name = payload.name ?? user.name;
    user.department = payload.department ?? user.department;
    user.phone = payload.phone ?? user.phone;
    return { ...user };
  },

  submitRating(ticketId, { score, feedback }) {
    const ticket = demoState.tickets.find((t) => t._id === ticketId);
    if (!ticket) throw new Error('Ticket not found');
    ticket.satisfactionRating = { score, feedback: feedback || '', ratedAt: new Date().toISOString() };
    return enrichTicket(ticket);
  },

  getDashboardAnalytics() {
    const scoped = this.listTickets({ limit: 100 }).items;
    const countBy = (key, value) => scoped.filter((t) => t[key] === value).length;
    const activeAgents = demoState.users.filter((u) => u.role === 'agent' && u.isActive).length;
    const rated = scoped.filter((t) => t.satisfactionRating?.score);
    const averageRating = rated.length
      ? Number((rated.reduce((sum, t) => sum + t.satisfactionRating.score, 0) / rated.length).toFixed(1))
      : 0;

    return {
      totalTickets: scoped.length,
      openTickets: countBy('status', 'Open') + countBy('status', 'Reopened'),
      inProgressTickets: countBy('status', 'In Progress'),
      waitingTickets: countBy('status', 'Waiting for Customer'),
      resolvedTickets: countBy('status', 'Resolved') + countBy('status', 'Closed'),
      overdueTickets: scoped.filter((t) => t.isOverdue).length,
      highPriorityTickets: scoped.filter(
        (t) => ['High', 'Critical'].includes(t.priority) && ACTIVE_STATUSES.includes(t.status)
      ).length,
      activeAgents,
      avgResolutionHours: 11.4,
      slaComplianceRate: 84.5,
      averageRating,
      byStatus: ['Open', 'In Progress', 'Waiting for Customer', 'Resolved', 'Closed', 'Reopened'].map(
        (name) => ({ name, count: countBy('status', name) })
      ),
      byPriority: ['Critical', 'High', 'Medium', 'Low'].map((name) => ({
        name,
        count: countBy('priority', name),
      })),
    };
  },

  getTrends() {
    return [
      { date: 'Dec 15', created: 4, resolved: 3 },
      { date: 'Dec 16', created: 6, resolved: 5 },
      { date: 'Dec 17', created: 5, resolved: 4 },
      { date: 'Dec 18', created: 8, resolved: 6 },
      { date: 'Dec 19', created: 7, resolved: 7 },
      { date: 'Dec 20', created: 5, resolved: 6 },
      { date: 'Dec 21', created: 6, resolved: 5 },
    ];
  },

  getAgentWorkload() {
    return demoState.users
      .filter((u) => u.role === 'agent')
      .map((agent) => {
        const assigned = demoState.tickets
          .filter((t) => t.assignedAgent?._id === agent._id)
          .map(enrichTicket);
        return {
          _id: agent._id,
          name: agent.name,
          email: agent.email,
          department: agent.department,
          isActive: agent.isActive,
          activeTickets: assigned.filter((t) => ACTIVE_STATUSES.includes(t.status)).length,
          resolvedTickets: assigned.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length,
          overdueTickets: assigned.filter((t) => t.isOverdue).length,
          avgResolutionHours: 9.8,
        };
      });
  },
};
