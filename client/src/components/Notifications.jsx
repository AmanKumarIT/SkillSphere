import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { HiOutlineBell, HiOutlineX } from 'react-icons/hi';
import { apiServices } from '../services/apiServices';
import { getSocket } from '../socket/socket';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const Notifications = () => {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const socket = getSocket();
  const navigate = useNavigate();

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await apiServices.getNotifications();
      return res?.data?.data?.notifications || [];
    }
  });

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const markReadMutation = useMutation({
    mutationFn: () => apiServices.markNotificationsRead(),
    onSuccess: () => {
      queryClient.setQueryData(['notifications'], old => 
        old.map(n => ({ ...n, isRead: true }))
      );
    }
  });

  useEffect(() => {
    if (!socket) return;
    const handleNotification = (notif) => {
      queryClient.setQueryData(['notifications'], old => [notif, ...(old || [])]);
    };
    socket.on('notification:receive', handleNotification);
    return () => socket.off('notification:receive', handleNotification);
  }, [socket, queryClient]);

  const handleOpen = () => {
    setIsOpen(!isOpen);
    if (!isOpen && unreadCount > 0) {
      markReadMutation.mutate();
    }
  };

  const handleNotificationClick = (notif) => {
    setIsOpen(false);
    if (notif.referenceType === 'Gig' && notif.referenceId) {
      navigate(`/gigs/${notif.referenceId}`);
    }
  };

  return (
    <div className="relative">
      <button 
        onClick={handleOpen}
        className="p-2 text-surface-500 hover:text-primary-600 hover:bg-surface-100 rounded-full transition relative"
      >
        <HiOutlineBell className="w-6 h-6" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 md:w-96 bg-white rounded-2xl shadow-xl border border-surface-200 z-50 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-surface-100 flex justify-between items-center bg-surface-50">
            <h3 className="font-bold text-surface-900">Notifications</h3>
            <button onClick={() => setIsOpen(false)} className="text-surface-400 hover:text-surface-600">
              <HiOutlineX className="w-5 h-5" />
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-surface-500">
                <HiOutlineBell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No new notifications</p>
              </div>
            ) : (
              notifications.map(notif => (
                <div 
                  key={notif._id} 
                  onClick={() => handleNotificationClick(notif)}
                  className={`p-4 border-b border-surface-50 hover:bg-surface-50 transition cursor-pointer ${!notif.isRead ? 'bg-primary-50/50' : ''}`}
                >
                  <p className="text-sm text-surface-800">{notif.message}</p>
                  <span className="text-xs text-surface-400 mt-1 block">
                    {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Notifications;
