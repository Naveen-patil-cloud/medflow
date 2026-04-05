import { supabase } from '../lib/supabase';

export const createNotification = async (
  userId: string,
  title: string,
  message: string,
  type: string = 'system',
  link?: string
) => {
  try {
    const { error } = await supabase
      .from('notifications')
      .insert({
        userId,
        title,
        message,
        type,
        read: false,
        createdAt: new Date().toISOString(),
        link: link || null,
      });
    if (error) console.error('Failed to create notification:', error);
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

export const getUserNotifications = async (userId: string) => {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('userId', userId)
    .order('createdAt', { ascending: false });
  return data || [];
};

export const markNotificationRead = async (notificationId: string) => {
  await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', notificationId);
};

export const markAllNotificationsRead = async (userId: string) => {
  await supabase
    .from('notifications')
    .update({ read: true })
    .eq('userId', userId)
    .eq('read', false);
};

export const subscribeToNotifications = (userId: string, callback: (notifications: any[]) => void) => {
  // Initial fetch
  getUserNotifications(userId).then(callback);

  // Realtime subscription
  const channel = supabase.channel(`notifications-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `userId=eq.${userId}` }, () => {
      getUserNotifications(userId).then(callback);
    })
    .subscribe();

  return () => { supabase.removeChannel(channel); };
};
