declare module 'react-native-push-notification' {
  interface PushNotificationConfig {
    onRegister?: (info: { token: string; os: string }) => void;
    onNotification?: (notification: any) => void;
    onAction?: (notification: any) => void;
    onRegistrationError?: (err: any) => void;
    permissions?: {
      alert?: boolean;
      badge?: boolean;
      sound?: boolean;
    };
    popInitialNotification?: boolean;
    requestPermissions?: boolean;
  }

  interface LocalNotification {
    id?: string | number;
    title?: string;
    message?: string;
    date?: Date;
    allowWhileIdle?: boolean;
    priority?: 'high' | 'normal';
    userInfo?: Record<string, unknown>;
  }

  export function configure(config: PushNotificationConfig): void;
  export function requestPermissions(): Promise<void>;
  export function cancelAllLocalNotifications(): void;
  export function cancelLocalNotifications(details: { id: string | number }): void;
  export function localNotification(options: LocalNotification): void;
  export function localNotificationSchedule(options: LocalNotification): void;

  export const permissions: {
    DEFAULT: string;
    ALERT: string;
    BADGE: string;
    SOUND: string;
  };

  export const ACCESSIBLE: {
    WHEN_UNLOCKED: string;
    AFTER_FIRST_UNLOCK: string;
    ALWAYS: string;
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: string;
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: string;
    ALWAYS_THIS_DEVICE_ONLY: string;
    WHEN_PASSCODE_SET_THIS_DEVICE_ONLY: string;
  };

  const _default: {
    configure: typeof configure;
    requestPermissions: typeof requestPermissions;
    cancelAllLocalNotifications: typeof cancelAllLocalNotifications;
    cancelLocalNotifications: typeof cancelLocalNotifications;
    localNotification: typeof localNotification;
    localNotificationSchedule: typeof localNotificationSchedule;
  };

  export default _default;
}
