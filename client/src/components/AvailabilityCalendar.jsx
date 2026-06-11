import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { apiServices } from '../services/apiServices';
import { HiOutlineCalendar, HiOutlinePlus, HiOutlineTrash } from 'react-icons/hi';
import toast from 'react-hot-toast';

const AvailabilityCalendar = () => {
  const queryClient = useQueryClient();
  const { user } = useSelector(state => state.auth);
  const [newSlot, setNewSlot] = useState({ date: '', startTime: '', endTime: '' });

  const { data: availability, isLoading } = useQuery({
    queryKey: ['availability', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const res = await apiServices.api.get(`/availability/me`);
      return res.data.data.slots || [];
    },
    enabled: !!user?.id
  });

  const addSlotMutation = useMutation({
    mutationFn: (data) => {
      const startDate = new Date(`${data.date}T${data.startTime}`);
      const endDate = new Date(`${data.date}T${data.endTime}`);
      return apiServices.api.post('/availability/slots', {
        startDate,
        endDate,
        status: 'available'
      });
    },
    onSuccess: () => {
      toast.success('Availability added!');
      setNewSlot({ date: '', startTime: '', endTime: '' });
      queryClient.invalidateQueries(['availability', user?.id]);
    },
    onError: () => toast.error('Failed to add availability')
  });

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newSlot.date || !newSlot.startTime || !newSlot.endTime) return;
    addSlotMutation.mutate(newSlot);
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-surface-200">
      <div className="flex items-center gap-2 mb-6">
        <HiOutlineCalendar className="w-6 h-6 text-primary-500" />
        <h2 className="text-xl font-bold text-surface-900">Availability Schedule</h2>
      </div>

      <form onSubmit={handleAdd} className="flex flex-wrap gap-4 items-end mb-6 bg-surface-50 p-4 rounded-xl border border-surface-100">
        <div>
          <label className="block text-xs font-medium text-surface-700 mb-1">Date</label>
          <input type="date" required value={newSlot.date} onChange={e => setNewSlot({...newSlot, date: e.target.value})} className="px-3 py-2 border border-surface-200 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-surface-700 mb-1">Start Time</label>
          <input type="time" required value={newSlot.startTime} onChange={e => setNewSlot({...newSlot, startTime: e.target.value})} className="px-3 py-2 border border-surface-200 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-surface-700 mb-1">End Time</label>
          <input type="time" required value={newSlot.endTime} onChange={e => setNewSlot({...newSlot, endTime: e.target.value})} className="px-3 py-2 border border-surface-200 rounded-lg text-sm" />
        </div>
        <button type="submit" disabled={addSlotMutation.isPending} className="px-4 py-2 gradient-primary text-white text-sm font-bold rounded-lg flex items-center gap-1">
          <HiOutlinePlus className="w-4 h-4" /> Add Slot
        </button>
      </form>

      {isLoading ? (
        <p className="text-sm text-surface-500">Loading schedule...</p>
      ) : availability?.length > 0 ? (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {availability.map((slot, idx) => (
            <div key={slot._id || idx} className="flex justify-between items-center p-3 border border-surface-100 rounded-lg hover:bg-surface-50">
              <div>
                <p className="font-semibold text-sm text-surface-900">{new Date(slot.startDate).toLocaleDateString()}</p>
                <p className="text-xs text-surface-500">
                  {new Date(slot.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(slot.endDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              <span className={`px-2 py-1 rounded-md text-xs font-medium ${slot.status === 'busy' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                {slot.status === 'busy' ? 'Booked' : 'Available'}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-surface-500 text-center py-4">No availability slots set.</p>
      )}
    </div>
  );
};

export default AvailabilityCalendar;
