import mongoose from 'mongoose';
import { z } from 'zod';
import { TICKET_CATEGORIES, TICKET_PRIORITY_LIST, TICKET_STATUS_LIST } from '../constants/enums.js';
import { AppError } from '../utils/AppError.js';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Valid MongoDB ID is required');

export const createTicketSchema = z.object({
  subject: z.string().trim().min(5).max(200),
  description: z.string().trim().min(10).max(5000),
  category: z.enum(TICKET_CATEGORIES),
  priority: z.enum(TICKET_PRIORITY_LIST).optional().default('Medium'),
}).strict();

export const updateTicketSchema = z.object({
  subject: z.string().trim().min(5).max(200).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  category: z.enum(TICKET_CATEGORIES).optional(),
  resolutionSummary: z.string().trim().max(2000).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'Provide at least one ticket field to update',
});

export const updateStatusSchema = z.object({
  status: z.enum(TICKET_STATUS_LIST),
  resolutionSummary: z.string().trim().max(2000).optional(),
}).strict();

export const updatePrioritySchema = z.object({
  priority: z.enum(TICKET_PRIORITY_LIST),
}).strict();

export const assignTicketSchema = z.object({
  agentId: objectIdSchema.nullable(),
}).strict();

const dateSchema = z.coerce.date();
export const listTicketsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(200).optional(),
  status: z.enum(TICKET_STATUS_LIST).optional(),
  priority: z.enum(TICKET_PRIORITY_LIST).optional(),
  category: z.enum(TICKET_CATEGORIES).optional(),
  assignedAgent: objectIdSchema.optional(),
  fromDate: dateSchema.optional(),
  toDate: dateSchema.optional(),
  overdue: z.enum(['true', 'false']).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'slaDeadline', 'priority']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).strict().refine((query) => !query.fromDate || !query.toDate || query.fromDate <= query.toDate, {
  message: 'fromDate must be on or before toDate',
  path: ['fromDate'],
});

export function isValidTicketObjectId(value) {
  return mongoose.Types.ObjectId.isValid(value) && /^[a-f\d]{24}$/i.test(String(value));
}

export function validateTicketQuery(req, _res, next) {
  const result = listTicketsQuerySchema.safeParse(req.query);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return next(new AppError('Validation failed', 400, errors));
  }
  req.ticketQuery = result.data;
  return next();
}
