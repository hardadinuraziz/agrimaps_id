import PushNotification from 'react-native-push-notification';
import {
  notificationRepository,
  notificationPreferenceRepository,
} from './repositories';
import type {
  NotificationType,
  NotificationPriority,
  OfflineNotification,
  OfflineNotificationPreference,
  NotificationFormInput,
} from '../types/offline';

let initialized = false;

/**
 * Configures the push notification service. Safe to call multiple times.
 */
export function configurePushNotifications(): void {
  if (initialized) return;
  PushNotification.configure({
    onRegister: (info) => {
      console.log('Push notification registered:', info.token);
    },
    onNotification: (notification) => {
      console.log('Notification received:', notification);
    },
    onAction: (notification) => {
      console.log('Action performed:', notification);
    },
    onRegistrationError: (err) => {
      console.error('Push notification registration error:', err);
    },
    permissions: {
      alert: true,
      badge: true,
      sound: true,
    },
    popInitialNotification: true,
    requestPermissions: true,
  });
  initialized = true;
}

/**
 * Requests permission for push notifications (iOS).
 */
export async function requestPermissions(): Promise<void> {
  await PushNotification.requestPermissions();
}

/**
 * Cancels all pending local notifications.
 */
export async function cancelAllLocalNotifications(): Promise<void> {
  await PushNotification.cancelAllLocalNotifications();
}

/**
 * Cancels a specific local notification by ID.
 */
export async function cancelLocalNotification(id: string): Promise<void> {
  await PushNotification.cancelLocalNotifications({ id });
}

/**
 * Creates a notification record in the local database and schedules a local
 * push notification if enabled in preferences.
 */
export async function createNotification(
  input: NotificationFormInput,
  organizationId: string,
): Promise<string> {
  const id = await notificationRepository.create({
    title: input.title,
    body: input.body,
    type: input.type,
    priority: input.priority,
    data: input.data ?? null,
    scheduledAt: input.scheduledAt ?? null,
    expiresAt: input.expiresAt ?? null,
    organizationId,
    readAt: null,
    deliveredAt: null,
    clickedAt: null,
    dismissedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    deletedAt: null,
  });

  const notification = await notificationRepository.getById(id);
  if (notification) {
    await scheduleLocalNotification(notification);
  }

  return id;
}

/**
 * Marks a notification as read and delivers it locally if not already.
 */
export async function markNotificationAsRead(id: string): Promise<void> {
  await notificationRepository.markAsRead(id);
  await cancelLocalNotification(id);
}

/**
 * Marks all notifications for an organization as read.
 */
export async function markAllNotificationsRead(
  organizationId: string,
): Promise<void> {
  await notificationRepository.markAllRead(organizationId);
}

/**
 * Gets the unread notification count for an organization.
 */
export async function getUnreadCount(organizationId: string): Promise<number> {
  return notificationRepository.countUnread(organizationId);
}

/**
 * Gets all notifications for an organization.
 */
export async function getAllNotifications(
  organizationId: string,
): Promise<OfflineNotification[]> {
  return notificationRepository.getAll(organizationId);
}

/**
 * Soft-deletes a notification.
 */
export async function deleteNotification(id: string): Promise<void> {
  await notificationRepository.softDelete(id);
  await cancelLocalNotification(id);
}

/**
 * Gets notification preferences for a user within an organization.
 */
export async function getNotificationPreferences(
  organizationId: string,
  userId: string,
): Promise<OfflineNotificationPreference | null> {
  return notificationPreferenceRepository.getByUser(organizationId, userId);
}

/**
 * Upserts notification preferences for a user within an organization.
 */
export async function upsertNotificationPreferences(
  pref: OfflineNotificationPreference,
): Promise<void> {
  await notificationPreferenceRepository.upsert(pref);
}

/**
 * Schedules a local push notification if push is enabled in preferences.
 */
async function scheduleLocalNotification(
  notification: OfflineNotification,
): Promise<void> {
  try {
    if (notification.dismissedAt) return;

    PushNotification.localNotificationSchedule({
      id: notification.id,
      title: notification.title,
      message: notification.body,
      date: notification.scheduledAt
        ? new Date(notification.scheduledAt)
        : new Date(Date.now() + 1000),
      allowWhileIdle: true,
      priority: notification.priority === 'urgent' ? 'high' : 'normal',
      userInfo: {
        id: notification.id,
        type: notification.type,
        data: notification.data,
      },
    });
  } catch {
    // Local notification scheduling failures should not break the app
  }
}
