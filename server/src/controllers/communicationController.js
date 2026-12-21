import { asyncHandler, sendSuccess } from '../utils/response.js';
import * as commentService from '../services/commentService.js';
import * as activityService from '../services/activityService.js';
import * as notificationService from '../services/notificationService.js';
import * as ratingService from '../services/ratingService.js';

export const listComments = asyncHandler(async (req, res) => {
  const comments = await commentService.getTicketComments(req.params.id, req.user);
  return sendSuccess(res, { message: 'Comments retrieved', data: { comments } });
});

export const addComment = asyncHandler(async (req, res) => {
  const comment = await commentService.createComment(req.params.id, req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: comment.isInternal ? 'Internal note added' : 'Comment posted',
    data: { comment },
  });
});

export const listTicketActivity = asyncHandler(async (req, res) => {
  const activities = await activityService.getTicketActivities(req.params.id, req.user);
  return sendSuccess(res, { message: 'Activity history retrieved', data: { activities } });
});

export const listAllActivity = asyncHandler(async (req, res) => {
  const data = await activityService.listAllActivities(req.query);
  return sendSuccess(res, { message: 'Activity logs retrieved', data });
});

export const listNotifications = asyncHandler(async (req, res) => {
  const data = await notificationService.listNotifications(req.user._id, req.query);
  return sendSuccess(res, { message: 'Notifications retrieved', data });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationRead(req.params.id, req.user._id);
  return sendSuccess(res, { message: 'Notification marked as read', data: { notification } });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const data = await notificationService.markAllNotificationsRead(req.user._id);
  return sendSuccess(res, { message: 'All notifications marked as read', data });
});

export const submitRating = asyncHandler(async (req, res) => {
  const ticket = await ratingService.submitTicketRating(req.params.id, req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Satisfaction rating submitted',
    data: { ticket },
  });
});
