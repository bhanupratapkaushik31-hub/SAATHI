import type { NotificationItem } from '../types';
import { MOCK_NOTIFICATIONS } from '../mock/mockNotifications';

let localNotifications: NotificationItem[] = [...MOCK_NOTIFICATIONS];

export const notificationService = {
  getNotifications(): NotificationItem[] {
    return [...localNotifications];
  },

  getUnreadCount(): number {
    return localNotifications.filter(n => !n.isRead).length;
  },

  markAsRead(id: string): void {
    const found = localNotifications.find(n => n.id === id);
    if (found) {
      found.isRead = true;
    }
  },

  markAllAsRead(): void {
    localNotifications.forEach(n => { n.isRead = true; });
  },

  addNotification(item: Omit<NotificationItem, 'id' | 'timestamp' | 'isRead'>): NotificationItem {
    const newItem: NotificationItem = {
      ...item,
      id: `n-${Date.now()}`,
      timestamp: 'Just now',
      isRead: false
    };
    localNotifications.unshift(newItem);
    return newItem;
  }
};
