import { getModel } from '../utils/code0Bridge.js';
import { ACTIVE_TICKET_STATUSES, USER_ROLES } from '../constants/enums.js';
import { AppError } from '../utils/AppError.js';

const MAX_CLAIM_ATTEMPTS = 12;

function compareAgents(left, right, counts) {
  const workloadDifference = (counts.get(String(left._id)) || 0) - (counts.get(String(right._id)) || 0);
  if (workloadDifference !== 0) return workloadDifference;

  const leftTime = left.lastAssignedAt ? new Date(left.lastAssignedAt).getTime() : Number.NEGATIVE_INFINITY;
  const rightTime = right.lastAssignedAt ? new Date(right.lastAssignedAt).getTime() : Number.NEGATIVE_INFINITY;
  if (leftTime !== rightTime) return leftTime - rightTime;
  return String(left._id).localeCompare(String(right._id));
}

async function loadCandidates(User, Ticket) {
  const agents = await User.find({ role: USER_ROLES.AGENT, isActive: true })
    .select('_id name email role department isActive lastAssignedAt')
    .lean();
  if (agents.length === 0) return { agents, counts: new Map() };

  const workload = await Ticket.aggregate([
    {
      $match: {
        assignedAgent: { $in: agents.map((agent) => agent._id) },
        status: { $in: ACTIVE_TICKET_STATUSES },
        isDeleted: false,
      },
    },
    { $group: { _id: '$assignedAgent', count: { $sum: 1 } } },
  ]);
  return {
    agents,
    counts: new Map(workload.map((entry) => [String(entry._id), entry.count])),
  };
}

/**
 * Chooses the least-loaded active agent, then atomically claims its fairness timestamp.
 * The workload snapshot and the later Ticket.create are not transactional: concurrent
 * ticket creates may briefly use stale counts and create temporary load skew.
 */
export async function selectAgentForTicket() {
  const [User, Ticket] = await Promise.all([getModel('User'), getModel('Ticket')]);

  for (let attempt = 0; attempt < MAX_CLAIM_ATTEMPTS; attempt += 1) {
    const { agents, counts } = await loadCandidates(User, Ticket);
    if (agents.length === 0) return null;
    agents.sort((left, right) => compareAgents(left, right, counts));

    const selected = agents[0];
    const previousAssignedAt = selected.lastAssignedAt || null;
    const minimumNextTime = previousAssignedAt
      ? new Date(previousAssignedAt).getTime() + 1
      : Date.now();
    const claimedAt = new Date(Math.max(Date.now(), minimumNextTime));
    const claimFilter = {
      _id: selected._id,
      role: USER_ROLES.AGENT,
      isActive: true,
      lastAssignedAt: previousAssignedAt,
    };

    const claimedAgent = await User.findOneAndUpdate(
      claimFilter,
      { $set: { lastAssignedAt: claimedAt } },
      { new: true, runValidators: true },
    );
    if (claimedAgent) return claimedAgent;
  }

  throw new AppError('Agent assignment is busy; retry ticket creation', 503);
}
