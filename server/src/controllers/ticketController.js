import { asyncHandler, sendSuccess } from '../utils/response.js';
import * as ticketService from '../services/ticketService.js';

export const create = asyncHandler(async (req, res) => {
  const ticket = await ticketService.createTicket(req.user, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Ticket created successfully', data: { ticket } });
});

export const list = asyncHandler(async (req, res) => {
  const result = await ticketService.listTickets(req.user, req.ticketQuery);
  return sendSuccess(res, { data: result });
});

export const getById = asyncHandler(async (req, res) => {
  const ticket = await ticketService.getTicket(req.params.id, req.user);
  return sendSuccess(res, { data: { ticket } });
});

export const update = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateTicket(req.params.id, req.user, req.body);
  return sendSuccess(res, { message: 'Ticket updated successfully', data: { ticket } });
});

export const remove = asyncHandler(async (req, res) => {
  const data = await ticketService.softDeleteTicket(req.params.id, req.user);
  return sendSuccess(res, { message: 'Ticket deleted successfully', data });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateTicketStatus(req.params.id, req.user, req.body);
  return sendSuccess(res, { message: 'Ticket status updated successfully', data: { ticket } });
});

export const updatePriority = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateTicketPriority(req.params.id, req.user, req.body.priority);
  return sendSuccess(res, { message: 'Ticket priority updated successfully', data: { ticket } });
});

export const assign = asyncHandler(async (req, res) => {
  const ticket = await ticketService.assignTicket(req.params.id, req.user, req.body.agentId);
  return sendSuccess(res, { message: 'Ticket assignment updated successfully', data: { ticket } });
});
