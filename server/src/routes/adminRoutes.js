import { Router } from 'express';
import { requireAuth, requireRoles } from '../middleware/code0Guards.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import {
  createAgentBodySchema,
  updateProfileSchema,
  updateUserStatusSchema,
} from '../validators/commonValidator.js';
import * as ctrl from '../controllers/adminController.js';
import { USER_ROLES } from '../constants/enums.js';

export const userRoutes = Router();
userRoutes.get('/', requireAuth, requireRoles(USER_ROLES.ADMIN), ctrl.listUsers);
userRoutes.get(
  '/agents',
  requireAuth,
  requireRoles(USER_ROLES.ADMIN, USER_ROLES.AGENT),
  ctrl.listAgents
);
userRoutes.post(
  '/agents',
  requireAuth,
  requireRoles(USER_ROLES.ADMIN),
  validateBody(createAgentBodySchema),
  ctrl.createAgent
);
userRoutes.patch(
  '/profile',
  requireAuth,
  validateBody(updateProfileSchema),
  ctrl.updateProfile
);
userRoutes.patch(
  '/:id/status',
  requireAuth,
  requireRoles(USER_ROLES.ADMIN),
  validateBody(updateUserStatusSchema),
  ctrl.updateUserStatus
);

export const analyticsRoutes = Router();
analyticsRoutes.get('/dashboard', requireAuth, ctrl.getDashboardAnalytics);
analyticsRoutes.get(
  '/trends',
  requireAuth,
  requireRoles(USER_ROLES.ADMIN, USER_ROLES.AGENT),
  ctrl.getTrends
);
analyticsRoutes.get('/agents', requireAuth, requireRoles(USER_ROLES.ADMIN), ctrl.getAgentAnalytics);

export const reportRoutes = Router();
reportRoutes.get(
  '/tickets/export',
  requireAuth,
  requireRoles(USER_ROLES.ADMIN, USER_ROLES.AGENT),
  ctrl.exportTicketsReport
);
