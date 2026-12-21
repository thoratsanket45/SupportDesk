import { z } from 'zod';

export const createCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(3000, 'Comment must be under 3000 characters'),
  isInternal: z.boolean().optional().default(false),
});

export const createAgentBodySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  department: z.string().trim().max(80).optional().default(''),
  phone: z.string().trim().max(30).optional().default(''),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  department: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
});

export const submitRatingSchema = z.object({
  score: z.number().int().min(1, 'Rating must be between 1 and 5').max(5),
  feedback: z.string().trim().max(1000).optional().default(''),
});
