import { getAuthorizedTicket } from '../utils/ticketAccess.js';
import { recordActivity } from './activityService.js';
import { AppError } from '../utils/AppError.js';
import { ACTIVITY_TYPES, TICKET_STATUSES, USER_ROLES } from '../constants/enums.js';

export async function submitTicketRating(ticketId, user, { score, feedback = '' }) {
  if (user.role !== USER_ROLES.CUSTOMER) {
    throw new AppError('Only customers can submit satisfaction ratings', 403);
  }

  const ticket = await getAuthorizedTicket(ticketId, user);

  if (![TICKET_STATUSES.RESOLVED, TICKET_STATUSES.CLOSED].includes(ticket.status)) {
    throw new AppError('Ratings can only be submitted for resolved or closed tickets', 400);
  }

  if (ticket.satisfactionRating?.score) {
    throw new AppError('A satisfaction rating has already been submitted for this ticket', 409);
  }

  ticket.satisfactionRating = {
    score,
    feedback,
    ratedAt: new Date(),
  };

  await ticket.save();

  await recordActivity({
    ticketId: ticket._id,
    actorId: user._id,
    action: ACTIVITY_TYPES.TICKET_RATED,
    description: `${user.name} submitted a ${score}/5 satisfaction rating`,
    metadata: { score },
    isInternal: false,
  });

  return ticket;
}
