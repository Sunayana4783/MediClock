import React from 'react';
import { AlertTriangle, Bell, Package, CheckCircle, CalendarClock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from "@/lib/utils";

const typeConfig = {
  missed_medicine: {
    icon: AlertTriangle,
    color: 'text-red-500',
    bgColor: 'bg-red-50'
  },
  refill_reminder: {
    icon: Package,
    color: 'text-amber-500',
    bgColor: 'bg-amber-50'
  },
  daily_summary: {
    icon: CheckCircle,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-50'
  },
  emergency_alert: {
    icon: AlertTriangle,
    color: 'text-red-600',
    bgColor: 'bg-red-100'
  },
  weekly_reminder: {
    icon: CalendarClock,
    color: 'text-purple-500',
    bgColor: 'bg-purple-50'
  }
};

export default function NotificationItem({ notification, onClick }) {
  const config = typeConfig[notification.type] || typeConfig.daily_summary;
  const Icon = config.icon;
  
  return (
    <div 
      onClick={() => onClick?.(notification)}
      className={cn(
        "p-4 rounded-xl cursor-pointer transition-all hover:shadow-md",
        notification.is_read ? "bg-slate-50" : "bg-white border-l-4 border-l-emerald-500"
      )}
    >
      <div className="flex gap-3">
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", config.bgColor)}>
          <Icon className={cn("w-5 h-5", config.color)} />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className={cn(
            "font-medium text-slate-800 truncate",
            !notification.is_read && "font-semibold"
          )}>
            {notification.title}
          </h4>
          <p className="text-sm text-slate-500 mt-0.5 line-clamp-2">
            {notification.message}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {formatDistanceToNow(new Date(notification.created_date), { addSuffix: true })}
          </p>
        </div>
        {!notification.is_read && (
          <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0 mt-2" />
        )}
      </div>
    </div>
  );
}