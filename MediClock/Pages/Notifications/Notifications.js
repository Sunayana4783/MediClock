import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft, Bell, CheckCheck, Trash2 } from 'lucide-react';
import { toast } from "sonner";

import NotificationItem from '@/components/notifications/NotificationItem';

export default function Notifications() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('all');
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    };
    loadUser();
  }, []);
  
  // Fetch notifications - only for current user
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['all-notifications', user?.email],
    queryFn: () => base44.entities.Notification.filter({ user_id: user?.email }, '-created_date', 50),
    enabled: !!user?.email
  });
  
  // Filter notifications
  const filteredNotifications = filter === 'all' 
    ? notifications 
    : filter === 'unread' 
      ? notifications.filter(n => !n.is_read)
      : notifications.filter(n => n.type === filter);
  
  // Mark as read
  const markAsRead = async (notification) => {
    if (!notification.is_read) {
      await base44.entities.Notification.update(notification.id, { is_read: true });
      queryClient.invalidateQueries({ queryKey: ['all-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  };
  
  // Mark all as read
  const markAllAsRead = async () => {
    const unread = notifications.filter(n => !n.is_read);
    for (const n of unread) {
      await base44.entities.Notification.update(n.id, { is_read: true });
    }
    queryClient.invalidateQueries({ queryKey: ['all-notifications'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    toast.success('All notifications marked as read');
  };
  
  // Clear all
  const clearAll = async () => {
    for (const n of notifications) {
      await base44.entities.Notification.delete(n.id);
    }
    queryClient.invalidateQueries({ queryKey: ['all-notifications'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    toast.success('All notifications cleared');
  };
  
  const unreadCount = notifications.filter(n => !n.is_read).length;
  
  return (
    <div className="min-h-screen bg-slate-50 pb-8">
      {/* Header */}
      <div className="bg-white border-b border-slate-100 sticky top-0 z-30">
        <div className="px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to={createPageUrl('Home')}>
              <Button variant="ghost" size="icon" className="rounded-xl">
                <ChevronLeft className="w-6 h-6 text-slate-700" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-slate-800">Notifications</h1>
              {unreadCount > 0 && (
                <p className="text-sm text-slate-500">{unreadCount} unread</p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={markAllAsRead}
                className="rounded-xl"
              >
                <CheckCheck className="w-5 h-5 text-emerald-500" />
              </Button>
            )}
            {notifications.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={clearAll}
                className="rounded-xl"
              >
                <Trash2 className="w-5 h-5 text-red-500" />
              </Button>
            )}
          </div>
        </div>
        
        {/* Filter Tabs */}
        <div className="px-4 pb-4">
          <Tabs value={filter} onValueChange={setFilter}>
            <TabsList className="w-full h-12 bg-slate-100 rounded-xl p-1">
              <TabsTrigger value="all" className="flex-1 rounded-lg">All</TabsTrigger>
              <TabsTrigger value="unread" className="flex-1 rounded-lg">Unread</TabsTrigger>
              <TabsTrigger value="missed_medicine" className="flex-1 rounded-lg">Missed</TabsTrigger>
              <TabsTrigger value="refill_reminder" className="flex-1 rounded-lg">Refill</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>
      
      {/* Notifications List */}
      <div className="p-4 space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-xl p-4 animate-pulse">
                <div className="flex gap-3">
                  <div className="w-10 h-10 bg-slate-200 rounded-xl" />
                  <div className="flex-1">
                    <div className="h-4 bg-slate-200 rounded w-32 mb-2" />
                    <div className="h-3 bg-slate-100 rounded w-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Bell className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-lg font-medium text-slate-600 mb-1">No notifications</h3>
            <p className="text-slate-400">
              {filter === 'all' ? "You're all caught up!" : `No ${filter.replace('_', ' ')} notifications`}
            </p>
          </div>
        ) : (
          filteredNotifications.map(notification => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onClick={markAsRead}
            />
          ))
        )}
      </div>
    </div>
  );
}