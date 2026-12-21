import { getModel } from '../utils/code0Bridge.js';
import { getAuthorizedTicket } from '../utils/ticketAccess.js';
import { recordActivity } from './activityService.js';
import { createNotification } from './notificationService.js';
import { ACTIVITY_TYPES, NOTIFICATION_TYPES, USER_ROLES } from '../constants/enums.js';

export async function getTicketComments(ticketId, user) {
  await getAuthorizedTicket(ticketId, user);
  const Comment = await getModel('Comment');

  const filter = { ticket: ticketId };
  if (user.role === USER_ROLES.CUSTOMER) {
    filter.isInternal = false;
  }

  return Comment.find(filter)
    .populate('author', 'name email role')
    .sort({ createdAt: 1 })
    .lean();
}

export async function createComment(ticketId, user, { body, isInternal = false }) {
  const ticket = await getAuthorizedTicket(ticketId, user);
  const Comment = await getModel('Comment');

  // Customers can never create internal notes.
  const finalIsInternal = user.role === USER_ROLES.CUSTOMER ? false : Boolean(isInternal);

  const comment = await Comment.create({
    ticket: ticket._id,
    author: user._id,
    body,
    isInternal: finalIsInternal,
  });

  await comment.populate('author', 'name email role');

  await recordActivity({
    ticketId: ticket._id,
    actorId: user._id,
    action: finalIsInternal ? ACTIVITY_TYPES.INTERNAL_NOTE_ADDED : ACTIVITY_TYPES.COMMENT_ADDED,
    description: finalIsInternal
      ? `${user.name} added an internal note`
      : `${user.name} posted a reply on ${ticket.ticketNumber}`,
    isInternal: finalIsInternal,
  });

  // Never notify customers about internal notes.
  if (!finalIsInternal) {
    if (user.role === USER_ROLES.CUSTOMER && ticket.assignedAgent) {
      await createNotification({
        recipientId: ticket.assignedAgent,
        ticketId: ticket._id,
        type: NOTIFICATION_TYPES.CUSTOMER_REPLY,
        title: `Customer replied on ${ticket.ticketNumber}`,
        message: `${user.name} added a new message to "${ticket.subject}".`,
      });
    } else if (user.role !== USER_ROLES.CUSTOMER && ticket.customer) {
      await createNotification({
        recipientId: ticket.customer,
        ticketId: ticket._id,
        type: NOTIFICATION_TYPES.AGENT_REPLY,
        title: `Support reply on ${ticket.ticketNumber}`,
        message: `${user.name} responded to "${ticket.subject}".`,
      });
    }
  }

  return comment;
}
