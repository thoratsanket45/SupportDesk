import { getModel } from '../utils/code0Bridge.js';
import { ACTIVE_TICKET_STATUSES, TICKET_STATUSES } from '../constants/enums.js';
import {
  computeSlaDeadline,
  getRemainingSlaMs,
  isTicketOverdue,
  wasResolvedWithinSla,
} from '../utils/slaCalculator.js';

const COMPLETED_STATUSES = [TICKET_STATUSES.RESOLVED, TICKET_STATUSES.CLOSED];

export function calculateSlaDeadline(priority, fromDate = new Date()) {
  return computeSlaDeadline(priority, fromDate);
}

export function enrichTicketWithSla(ticketDoc, now = new Date()) {
  const ticket = typeof ticketDoc?.toObject === 'function' ? ticketDoc.toObject() : { ...ticketDoc };
  return {
    ...ticket,
    isOverdue: isTicketOverdue(ticket, now),
    slaRemainingMs: getRemainingSlaMs(ticket, now),
    withinSla: wasResolvedWithinSla(ticket),
  };
}

export async function getSlaComplianceSummary(matchFilter = {}) {
  const Ticket = await getModel('Ticket');
  const now = new Date();
  const [summary = {}] = await Ticket.aggregate([
    { $match: { ...matchFilter, isDeleted: false } },
    {
      $group: {
        _id: null,
        totalEvaluated: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $in: ['$status', COMPLETED_STATUSES] },
                  { $ne: ['$resolvedAt', null] },
                  { $ne: ['$slaDeadline', null] },
                ],
              },
              1,
              0,
            ],
          },
        },
        withinSlaCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $in: ['$status', COMPLETED_STATUSES] },
                  { $ne: ['$resolvedAt', null] },
                  { $ne: ['$slaDeadline', null] },
                  { $lte: ['$resolvedAt', '$slaDeadline'] },
                ],
              },
              1,
              0,
            ],
          },
        },
        breachedCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $in: ['$status', COMPLETED_STATUSES] },
                  { $ne: ['$resolvedAt', null] },
                  { $ne: ['$slaDeadline', null] },
                  { $gt: ['$resolvedAt', '$slaDeadline'] },
                ],
              },
              1,
              0,
            ],
          },
        },
        overdueActiveCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $in: ['$status', ACTIVE_TICKET_STATUSES] },
                  { $ne: ['$slaDeadline', null] },
                  { $lt: ['$slaDeadline', now] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const totalEvaluated = summary.totalEvaluated || 0;
  const withinSlaCount = summary.withinSlaCount || 0;
  return {
    totalEvaluated,
    withinSlaCount,
    breachedCount: summary.breachedCount || 0,
    overdueActiveCount: summary.overdueActiveCount || 0,
    complianceRate: totalEvaluated
      ? Math.round((withinSlaCount / totalEvaluated) * 1000) / 10
      : 0,
  };
}
