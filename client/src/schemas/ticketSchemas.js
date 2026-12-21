import { z } from 'zod';
import { TICKET_CATEGORIES, TICKET_PRIORITIES } from '../constants/ticketConstants';

export const createTicketSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(5, 'Subject must be at least 5 characters')
    .max(200, 'Subject must be under 200 characters'),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description must be under 5000 characters'),
  category: z.enum(TICKET_CATEGORIES, {
    errorMap: () => ({ message: 'Select a valid category' }),
  }),
  priority: z.enum(TICKET_PRIORITIES, {
    errorMap: () => ({ message: 'Select a valid priority' }),
  }),
});

export const commentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty')
    .max(3000, 'Message must be under 3000 characters'),
  isInternal: z.boolean().optional().default(false),
});

export const ratingSchema = z.object({
  score: z.number().int().min(1, 'Select a rating from 1 to 5').max(5),
  feedback: z.string().trim().max(1000, 'Feedback must be under 1000 characters').optional(),
});
