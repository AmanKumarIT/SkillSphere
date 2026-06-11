import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { apiServices } from '../services/apiServices';
import { HiOutlineShieldCheck, HiOutlineCash, HiOutlineCheckCircle } from 'react-icons/hi';
import toast from 'react-hot-toast';
import { getSocket } from '../socket/socket';

const PaymentWorkspace = ({ gig }) => {
  const { user } = useSelector(state => state.auth);
  const queryClient = useQueryClient();
  const isOwner = user?.id === gig.clientId?._id || user?.id === gig.clientId || user?.email === gig.clientId?.email;

  const { data: payment, isLoading, refetch } = useQuery({
    queryKey: ['payment', gig._id],
    queryFn: async () => {
      try {
        const res = await apiServices.getPaymentByGig(gig._id);
        return res.data.data.payment;
      } catch (error) {
        if (error.response?.status === 404) return null;
        throw error;
      }
    }
  });

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    
    const handleNotification = (notif) => {
      if (['payment_received', 'milestone_approved'].includes(notif.type) && notif.referenceId === payment?._id) {
        refetch();
      }
    };
    
    socket.on('notification:receive', handleNotification);
    return () => socket.off('notification:receive', handleNotification);
  }, [payment?._id, refetch]);

  const verifyPaymentMutation = useMutation({
    mutationFn: (data) => apiServices.verifyPayment(data),
    onSuccess: () => {
      toast.success('Payment successful! Escrow funded.');
      refetch();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Payment verification failed')
  });

  const createOrderMutation = useMutation({
    mutationFn: () => apiServices.createOrder({ gigId: gig._id }),
    onSuccess: (res) => {
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: res.data.data.amount,
        currency: res.data.data.currency,
        name: 'SkillSphere',
        description: `Escrow Funding for ${gig.title}`,
        order_id: res.data.data.orderId,
        handler: function (response) {
          verifyPaymentMutation.mutate({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature
          });
        },
        prefill: {
          name: user.name,
          email: user.email,
        },
        theme: {
          color: '#3b82f6'
        }
      };

      if (!window.Razorpay) {
        toast.error('Razorpay SDK not loaded. Check your internet connection.');
        return;
      }
      
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response){
        toast.error(response.error.description);
      });
      rzp.open();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to create order')
  });

  const releaseMilestoneMutation = useMutation({
    mutationFn: (milestoneId) => apiServices.releaseMilestone(payment._id, { milestoneId }),
    onSuccess: () => {
      toast.success('Milestone payment released!');
      refetch();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to release milestone')
  });

  if (isLoading) return <div className="p-8 text-center animate-pulse bg-white rounded-2xl border border-surface-200">Loading payment details...</div>;

  const isFunded = payment && ['funded', 'partially_released', 'fully_released'].includes(payment.escrowStatus);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center">
          <HiOutlineShieldCheck className="w-6 h-6 text-primary-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-surface-900">Payment Workspace</h2>
          <p className="text-sm text-surface-500">Manage escrow and milestone payments securely.</p>
        </div>
      </div>

      {!isFunded ? (
        <div className="bg-surface-50 border border-surface-200 rounded-xl p-6 text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <HiOutlineCash className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-lg font-bold text-surface-900 mb-2">Escrow Not Funded Yet</h3>
          <p className="text-surface-600 mb-6 max-w-md mx-auto">
            Before work can begin, the total gig amount must be securely held in escrow. This guarantees payment for the freelancer and safety for the client.
          </p>
          <div className="text-3xl font-bold text-surface-900 mb-6">
            ₹{gig.budgetMax}
          </div>
          {isOwner ? (
            <button
              onClick={() => createOrderMutation.mutate()}
              disabled={createOrderMutation.isPending}
              className="px-8 py-3 gradient-primary text-white rounded-xl font-bold shadow-lg shadow-primary-500/25 hover:opacity-90 transition disabled:opacity-70"
            >
              {createOrderMutation.isPending ? 'Processing...' : 'Fund Escrow Now'}
            </button>
          ) : (
            <p className="text-sm font-semibold text-primary-600 bg-primary-50 py-2 px-4 rounded-lg inline-block">
              Waiting for client to fund the escrow...
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-between items-center p-4 bg-green-50 border border-green-200 rounded-xl">
            <div className="flex items-center gap-3">
              <HiOutlineCheckCircle className="w-6 h-6 text-green-600" />
              <div>
                <h4 className="font-bold text-green-900">Escrow Funded</h4>
                <p className="text-sm text-green-700">Funds are secured. Work is in progress.</p>
              </div>
            </div>
            <div className="text-xl font-bold text-green-700">₹{payment.totalAmount}</div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-surface-900 mb-4">Milestones</h3>
            <div className="space-y-3">
              {gig.milestones?.map((m) => {
                const pMilestone = payment?.milestonePayments?.find(pm => pm.milestoneId === m._id);
                const status = pMilestone?.status || 'pending';
                return (
                  <div key={m._id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-surface-200 rounded-xl bg-surface-50 gap-4">
                    <div>
                      <h4 className="font-bold text-surface-900">{m.name}</h4>
                      <p className="text-sm text-surface-500">Due: {new Date(m.dueDate).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-lg font-bold text-surface-900">₹{m.amount}</div>
                      
                      {status === 'released' ? (
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">Released</span>
                      ) : (
                        isOwner ? (
                          <button
                            onClick={() => releaseMilestoneMutation.mutate(m._id)}
                            disabled={releaseMilestoneMutation.isPending}
                            className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-semibold hover:bg-primary-700 transition disabled:opacity-70"
                          >
                            Release Payment
                          </button>
                        ) : (
                          <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-bold">Pending Approval</span>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
              {(!gig.milestones || gig.milestones.length === 0) && (
                 <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-surface-200 rounded-xl bg-surface-50 gap-4">
                    <div>
                      <h4 className="font-bold text-surface-900">Project Completion</h4>
                      <p className="text-sm text-surface-500">Full payment on delivery</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-lg font-bold text-surface-900">₹{gig.budgetMax}</div>
                      
                      {payment.escrowStatus === 'fully_released' ? (
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">Released</span>
                      ) : (
                        isOwner ? (
                          <button
                            onClick={() => releaseMilestoneMutation.mutate('project_complete')}
                            disabled={releaseMilestoneMutation.isPending}
                            className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-semibold hover:bg-primary-700 transition disabled:opacity-70"
                          >
                            Release Payment
                          </button>
                        ) : (
                          <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-bold">Pending Approval</span>
                        )
                      )}
                    </div>
                 </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentWorkspace;
