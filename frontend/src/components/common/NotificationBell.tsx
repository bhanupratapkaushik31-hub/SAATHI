import React, { useState } from 'react';
import { Bell, Check, X, ShieldCheck, Clock } from 'lucide-react';
import { notificationService } from '../../services/notificationService';
import type { NotificationItem } from '../../types';

interface NotificationBellProps {
  onSelectCase?: (caseNumber: string) => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({ onSelectCase }) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [filter, setFilter] = useState<'ALL' | 'CRITICAL' | 'INTERVENTIONS'>('ALL');
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    notificationService.getNotifications()
  );

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleMarkAsRead = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    notificationService.markAsRead(id);
    setNotifications(notificationService.getNotifications());
  };

  const handleMarkAllRead = () => {
    notificationService.markAllAsRead();
    setNotifications(notificationService.getNotifications());
  };

  const filtered = notifications.filter(n => {
    if (filter === 'CRITICAL') return n.priority === 'CRITICAL';
    if (filter === 'INTERVENTIONS') return n.category === 'INTERVENTION';
    return true;
  });

  return (
    <div className="relative">
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open notifications"
        className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          
          {/* Top Bar */}
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-slate-900">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                  {unreadCount} unread
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[11px] text-teal-700 hover:text-teal-900 font-semibold"
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-1.5 text-[11px]">
            {(['ALL', 'CRITICAL', 'INTERVENTIONS'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2 py-0.5 rounded-md font-medium capitalize transition-colors ${
                  filter === f
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {f.toLowerCase()}
              </button>
            ))}
          </div>

          {/* List */}
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No notifications in this category.
              </div>
            ) : (
              filtered.map(item => (
                <div
                  key={item.id}
                  onClick={() => {
                    if (item.caseNumber && onSelectCase) {
                      onSelectCase(item.caseNumber);
                    }
                    notificationService.markAsRead(item.id);
                    setNotifications(notificationService.getNotifications());
                    setIsOpen(false);
                  }}
                  className={`p-3.5 hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 ${
                    !item.isRead ? 'bg-teal-50/30' : ''
                  }`}
                >
                  <div className="mt-0.5 flex-shrink-0">
                    {item.priority === 'CRITICAL' ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-600 block animate-ping" />
                    ) : item.category === 'INTERVENTION' ? (
                      <Clock className="w-4 h-4 text-purple-600" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-teal-600" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {item.title}
                      </span>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                      {item.message}
                    </p>
                    {item.caseNumber && (
                      <span className="inline-block mt-1 text-[10px] font-mono font-semibold text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                        {item.caseNumber}
                      </span>
                    )}
                  </div>

                  {!item.isRead && (
                    <button
                      onClick={(e) => handleMarkAsRead(item.id, e)}
                      title="Mark as read"
                      className="text-slate-400 hover:text-teal-700 p-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

        </div>
      )}
    </div>
  );
};
