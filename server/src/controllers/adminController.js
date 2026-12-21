import { asyncHandler, sendSuccess } from '../utils/response.js';
import * as userService from '../services/userService.js';
import * as analyticsService from '../services/analyticsService.js';
import * as reportService from '../services/reportService.js';

export const listUsers = asyncHandler(async (req, res) => {
  const data = await userService.listUsers(req.query);
  return sendSuccess(res, { message: 'Users retrieved', data });
});

export const listAgents = asyncHandler(async (req, res) => {
  const agents = await userService.listAgents(req.query);
  return sendSuccess(res, { message: 'Agents retrieved', data: { agents } });
});

export const createAgent = asyncHandler(async (req, res) => {
  const user = await userService.createAgentAccount(req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Agent account created', data: { user } });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await userService.updateUserStatus(req.params.id, req.body.isActive, req.user._id);
  return sendSuccess(res, { message: 'User status updated', data: { user } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateOwnProfile(req.user._id, req.body);
  return sendSuccess(res, { message: 'Profile updated', data: { user } });
});

export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getDashboardAnalytics(req.user, req.query);
  return sendSuccess(res, { message: 'Dashboard analytics retrieved', data });
});

export const getTrends = asyncHandler(async (req, res) => {
  const trends = await analyticsService.getTicketTrends(req.user, req.query);
  return sendSuccess(res, { message: 'Ticket trends retrieved', data: { trends } });
});

export const getAgentAnalytics = asyncHandler(async (_req, res) => {
  const agents = await analyticsService.getAgentAnalytics();
  return sendSuccess(res, { message: 'Agent analytics retrieved', data: { agents } });
});

export const exportTicketsReport = asyncHandler(async (req, res) => {
  const csv = await reportService.exportTicketsCsv(req.user, req.query);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="supportdesk-tickets.csv"');
  return res.status(200).send(csv);
});
