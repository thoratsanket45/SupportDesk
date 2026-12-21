import { getModel } from '../utils/code0Bridge.js';
import { assertValidObjectId } from '../utils/ticketAccess.js';
import { AppError } from '../utils/AppError.js';

/**
 * Reusable in-app notification creator for Antigravity modules and Code0's ticketService.
 */
export async function createNotification({ recipientId, ticketId = null, type, title, message }) {
  if (!recipientId) return null;
  const Notification = await getModel('Notification');
  return Notification.create({
    recipient: recipientId,
    ticket: ticketId,
    type,
    title,
    message,
  });
}

export async function listNotifications(userId, { page = 1, limit = 20, unreadOnly = false } = {}) {
  const Notification = await getModel('Notification');
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));

  const filter = { recipient: userId };
  if (unreadOnly === true || unreadOnly === 'true') {
    filter.isRead = false;
  }

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return {
    items,
    unreadCount,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function markNotificationRead(notificationId, userId) {
  assertValidObjectId(notificationId, 'notification ID');
  const Notification = await getModel('Notification');

  const notification = await Notification.findById(notificationId);
  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  if (String(notification.recipient) !== String(userId)) {
    throw new AppError('You do not have permission to update this notification', 403);
  }

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
  }

  return notification;
}

export async function markAllNotificationsRead(userId) {
  const Notification = await getModel('Notification');
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return { modifiedCount: result.modifiedCount || 0 };
}
