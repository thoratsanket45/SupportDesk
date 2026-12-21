import { getModel, loadOptionalCode0Module } from '../utils/code0Bridge.js';
import {
  ACTIVE_TICKET_STATUSES,
  TICKET_PRIORITY_LIST,
  TICKET_STATUS_LIST,
  USER_ROLES,
} from '../constants/enums.js';

function buildRoleScope(user) {
  const scope = { isDeleted: false };
  if (user.role === USER_ROLES.CUSTOMER) {
    scope.customer = user._id;
  } else if (user.role === USER_ROLES.AGENT) {
    scope.assignedAgent = user._id;
  }
  return scope;
}

export async function getDashboardAnalytics(user) {
  const [Ticket, User] = await Promise.all([getModel('Ticket'), getModel('User')]);
  const scope = buildRoleScope(user);

  const [statusAgg, priorityAgg, resolutionAgg, ratingAgg, activeAgents] = await Promise.all([
    Ticket.aggregate([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Ticket.aggregate([{ $match: scope }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Ticket.aggregate([
      { $match: { ...scope, resolvedAt: { $ne: null } } },
      {
        $project: {
          hours: { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 3600000] },
        },
      },
      { $group: { _id: null, avgHours: { $avg: '$hours' } } },
    ]),
    Ticket.aggregate([
      { $match: { ...scope, 'satisfactionRating.score': { $ne: null } } },
      { $group: { _id: null, avgScore: { $avg: '$satisfactionRating.score' } } },
    ]),
    user.role === USER_ROLES.ADMIN
      ? User.countDocuments({ role: USER_ROLES.AGENT, isActive: true })
      : Promise.resolve(0),
  ]);

  const statusMap = new Map(statusAgg.map((s) => [s._id, s.count]));
  const priorityMap = new Map(priorityAgg.map((p) => [p._id, p.count]));

  const totalTickets = statusAgg.reduce((sum, s) => sum + s.count, 0);
  const highPriorityTickets = await Ticket.countDocuments({
    ...scope,
    priority: { $in: ['High', 'Critical'] },
    status: { $in: ACTIVE_TICKET_STATUSES },
  });

  // Delegate authoritative SLA compliance & overdue metrics to Code0 Activity 4 when present.
  let slaComplianceRate = 0;
  let overdueTickets = 0;
  const slaService = await loadOptionalCode0Module('services/slaService.js');
  if (slaService?.getSlaComplianceSummary) {
    const slaSummary = await slaService.getSlaComplianceSummary(scope);
    slaComplianceRate = slaSummary.complianceRate ?? 0;
    overdueTickets = slaSummary.overdueActiveCount ?? 0;
  }

  return {
    totalTickets,
    openTickets: (statusMap.get('Open') || 0) + (statusMap.get('Reopened') || 0),
    inProgressTickets: statusMap.get('In Progress') || 0,
    waitingTickets: statusMap.get('Waiting for Customer') || 0,
    resolvedTickets: (statusMap.get('Resolved') || 0) + (statusMap.get('Closed') || 0),
    overdueTickets,
    highPriorityTickets,
    activeAgents,
    avgResolutionHours: resolutionAgg[0]?.avgHours
      ? Number(resolutionAgg[0].avgHours.toFixed(1))
      : 0,
    slaComplianceRate,
    averageRating: ratingAgg[0]?.avgScore ? Number(ratingAgg[0].avgScore.toFixed(1)) : 0,
    byStatus: TICKET_STATUS_LIST.map((name) => ({ name, count: statusMap.get(name) || 0 })),
    byPriority: TICKET_PRIORITY_LIST.map((name) => ({ name, count: priorityMap.get(name) || 0 })),
  };
}

export async function getTicketTrends(user, { days = 14 } = {}) {
  const Ticket = await getModel('Ticket');
  const safeDays = Math.min(90, Math.max(1, Number(days) || 14));
  const since = new Date(Date.now() - safeDays * 24 * 3600 * 1000);
  const scope = buildRoleScope(user);

  const [createdAgg, resolvedAgg] = await Promise.all([
    Ticket.aggregate([
      { $match: { ...scope, createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    Ticket.aggregate([
      { $match: { ...scope, resolvedAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$resolvedAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const createdMap = new Map(createdAgg.map((d) => [d._id, d.count]));
  const resolvedMap = new Map(resolvedAgg.map((d) => [d._id, d.count]));

  const trends = [];
  for (let i = safeDays - 1; i >= 0; i -= 1) {
    const day = new Date(Date.now() - i * 24 * 3600 * 1000);
    const key = day.toISOString().slice(0, 10);
    trends.push({
      date: key,
      created: createdMap.get(key) || 0,
      resolved: resolvedMap.get(key) || 0,
    });
  }

  return trends;
}

export async function getAgentAnalytics() {
  const [User, Ticket] = await Promise.all([getModel('User'), getModel('Ticket')]);
  const agents = await User.find({ role: USER_ROLES.AGENT }).select('-passwordHash').lean();

  const stats = await Ticket.aggregate([
    { $match: { isDeleted: false, assignedAgent: { $ne: null } } },
    {
      $group: {
        _id: '$assignedAgent',
        activeTickets: {
          $sum: { $cond: [{ $in: ['$status', ACTIVE_TICKET_STATUSES] }, 1, 0] },
        },
        resolvedTickets: {
          $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] },
        },
        avgResolutionMs: {
          $avg: {
            $cond: [
              { $ne: ['$resolvedAt', null] },
              { $subtract: ['$resolvedAt', '$createdAt'] },
              null,
            ],
          },
        },
      },
    },
  ]);

  const statsMap = new Map(stats.map((s) => [String(s._id), s]));
  return agents.map((agent) => {
    const entry = statsMap.get(String(agent._id));
    return {
      _id: agent._id,
      name: agent.name,
      email: agent.email,
      department: agent.department,
      isActive: agent.isActive,
      activeTickets: entry?.activeTickets || 0,
      resolvedTickets: entry?.resolvedTickets || 0,
      avgResolutionHours: entry?.avgResolutionMs
        ? Number((entry.avgResolutionMs / 3600000).toFixed(1))
        : 0,
    };
  });
}
