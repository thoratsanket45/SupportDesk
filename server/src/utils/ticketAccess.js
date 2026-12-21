import mongoose from 'mongoose';
import { getModel } from './code0Bridge.js';
import { AppError } from './AppError.js';
import { USER_ROLES } from '../constants/enums.js';

export function assertValidObjectId(id, label = 'ID') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} format`, 400);
  }
}

export async function getAuthorizedTicket(ticketId, user) {
  assertValidObjectId(ticketId, 'ticket ID');
  const Ticket = await getModel('Ticket');

  const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
  if (!ticket) {
    throw new AppError('Ticket not found', 404);
  }

  const userId = String(user._id);
  if (user.role === USER_ROLES.CUSTOMER && String(ticket.customer) !== userId) {
    throw new AppError('You do not have permission to access this ticket', 403);
  }

  if (user.role === USER_ROLES.AGENT && String(ticket.assignedAgent) !== userId) {
    throw new AppError('You can only access tickets assigned to you', 403);
  }

  return ticket;
}
