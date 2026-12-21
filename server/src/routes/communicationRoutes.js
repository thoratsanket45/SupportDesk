import { Router } from 'express';
import { requireAuth, requireRoles } from '../middleware/code0Guards.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { createCommentSchema, submitRatingSchema } from '../validators/commonValidator.js';
import * as ctrl from '../controllers/communicationController.js';
import { USER_ROLES } from '../constants/enums.js';

export const ticketSubRoutes = Router();

ticketSubRoutes.get('/:id/comments', requireAuth, ctrl.listComments);
ticketSubRoutes.post(
  '/:id/comments',
  requireAuth,
  validateBody(createCommentSchema),
  ctrl.addComment
);
ticketSubRoutes.get('/:id/activity', requireAuth, ctrl.listTicketActivity);
ticketSubRoutes.post(
  '/:id/rating',
  requireAuth,
  requireRoles(USER_ROLES.CUSTOMER),
  validateBody(submitRatingSchema),
  ctrl.submitRating
);

export const activityRoutes = Router();
activityRoutes.get('/', requireAuth, requireRoles(USER_ROLES.ADMIN), ctrl.listAllActivity);

export const notificationRoutes = Router();
notificationRoutes.get('/', requireAuth, ctrl.listNotifications);
notificationRoutes.patch('/read-all', requireAuth, ctrl.markAllNotificationsRead);
notificationRoutes.patch('/:id/read', requireAuth, ctrl.markNotificationRead);
