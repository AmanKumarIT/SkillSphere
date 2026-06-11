import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageTransition from '../components/PageTransition';
import api from '../services/api';
import toast from 'react-hot-toast';
import {
  HiOutlineCurrencyRupee, HiOutlineClock, HiOutlineCheckCircle,
  HiOutlineXCircle, HiOutlineChatAlt2, HiOutlineUser,
  HiOutlineDocumentText, HiOutlineSwitchHorizontal
} from 'react-icons/hi';

const STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'bg-amber-100 text-amber-700' },
  negotiating: { label: 'Negotiating', color: 'bg-blue-100 text-blue-700' },
  accepted: { label: 'Accepted', color: 'bg-green-100 text-green-700' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700' },
  withdrawn: { label: 'Withdrawn', color: 'bg-surface-100 text-surface-600' },
};

const ClientProposals = () => {
  const { user } = useSelector(state => state.auth);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [counterModal, setCounterModal] = useState(null); // proposal id
  const [counterAmount, setCounterAmount] = useState('');
  const [counterMessage, setCounterMessage] = useState('');

  // Get all client's gigs with proposals
  const { data: gigsData, isLoading } = useQuery({
    queryKey: ['client-gigs-proposals'],
    queryFn: async () => {
      const res = await api.get('/gigs/my-gigs', { params: { limit: 50 } });
      return res.data.data.data;
    },
  });

  const gigs = gigsData || [];

  // Get proposals for each open gig
  const openGigs = gigs.filter(g => ['Open', 'In Progress'].includes(g.status));

  const acceptMutation = useMutation({
    mutationFn: (id) => api.patch(`/proposals/${id}/accept`),
    onSuccess: () => {
      toast.success('Proposal accepted! Gig is now In Progress.');
      queryClient.invalidateQueries({ queryKey: ['client-gigs-proposals'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to accept'),
  });

  const rejectMutation = useMutation({
    mutationFn: (id) => api.patch(`/proposals/${id}/reject`),
    onSuccess: () => {
      toast.success('Proposal rejected.');
      queryClient.invalidateQueries({ queryKey: ['client-gigs-proposals'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to reject'),
  });

  const counterMutation = useMutation({
    mutationFn: ({ id, amount, message }) => api.patch(`/proposals/${id}/counter-offer`, { amount: Number(amount), message }),
    onSuccess: () => {
      toast.success('Counter-offer sent!');
      setCounterModal(null);
      setCounterAmount('');
      setCounterMessage('');
      queryClient.invalidateQueries({ queryKey: ['client-gigs-proposals'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to send counter-offer'),
  });

  const createChatMutation = useMutation({
    mutationFn: ({ freelancerId, gigId }) => api.post('/chat/conversations', { freelancerId, gigId }),
    onSuccess: (res) => navigate('/chat', { state: { activeConvId: res.data.data.conversation._id } }),
  });

  return (
    <PageTransition variant="fade">
      <div className="min-h-screen bg-surface-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-surface-900 mb-2">Manage Proposals</h1>
            <p className="text-surface-600">Review, accept, reject or negotiate proposals for your gigs.</p>
          </div>

          {isLoading ? (
            <div className="space-y-6">
              {[1, 2].map(i => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-surface-200 animate-pulse">
                  <div className="h-6 bg-surface-200 rounded w-1/3 mb-4" />
                  <div className="h-4 bg-surface-100 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : openGigs.length > 0 ? (
            <div className="space-y-8">
              {openGigs.map(gig => (
                <GigProposalSection
                  key={gig._id}
                  gig={gig}
                  onAccept={(id) => acceptMutation.mutate(id)}
                  onReject={(id) => {
                    if (window.confirm('Are you sure you want to reject this proposal?')) {
                      rejectMutation.mutate(id);
                    }
                  }}
                  onCounter={(id) => setCounterModal(id)}
                  onChat={(freelancerId) => createChatMutation.mutate({ freelancerId, gigId: gig._id })}
                  isPending={acceptMutation.isPending || rejectMutation.isPending}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <HiOutlineDocumentText className="w-16 h-16 text-surface-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-surface-800 mb-2">No active gigs</h3>
              <p className="text-surface-500">Post a gig to start receiving proposals from freelancers.</p>
            </div>
          )}
        </div>
      </div>

      {/* Counter-Offer Modal */}
      {counterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-900/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl"
          >
            <h2 className="text-xl font-bold text-surface-900 mb-1">Send Counter-Offer</h2>
            <p className="text-sm text-surface-500 mb-5">Propose a different price to the freelancer.</p>
            <form onSubmit={(e) => {
              e.preventDefault();
              counterMutation.mutate({ id: counterModal, amount: counterAmount, message: counterMessage });
            }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Your Offer (₹)</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={counterAmount}
                  onChange={e => setCounterAmount(e.target.value)}
                  className="w-full px-4 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition"
                  placeholder="Enter amount"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Message (optional)</label>
                <textarea
                  rows={3}
                  value={counterMessage}
                  onChange={e => setCounterMessage(e.target.value)}
                  className="w-full px-4 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition resize-none"
                  placeholder="Explain your offer..."
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setCounterModal(null)} className="px-4 py-2 rounded-xl text-surface-600 hover:bg-surface-100 transition">
                  Cancel
                </button>
                <button type="submit" disabled={counterMutation.isPending} className="px-6 py-2 gradient-primary text-white rounded-xl font-semibold hover:opacity-90 transition">
                  {counterMutation.isPending ? 'Sending...' : 'Send Offer'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </PageTransition>
  );
};

// Sub-component: proposals for a single gig
const GigProposalSection = ({ gig, onAccept, onReject, onCounter, onChat, isPending }) => {
  const { data: proposalsData, isLoading } = useQuery({
    queryKey: ['gig-proposals', gig._id],
    queryFn: async () => {
      const res = await api.get(`/proposals/gig/${gig._id}`);
      return res.data.data.proposals;
    },
  });

  const proposals = proposalsData || [];

  return (
    <div className="bg-white rounded-2xl border border-surface-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-surface-100 bg-surface-50/50">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <Link to={`/gigs/${gig._id}`} className="text-lg font-bold text-surface-900 hover:text-primary-600 transition">
              {gig.title}
            </Link>
            <p className="text-sm text-surface-500 mt-0.5">
              Budget: ₹{gig.budgetMin} – ₹{gig.budgetMax} • {gig.projectType} • {proposals.length} proposal(s)
            </p>
          </div>
          <span className={`px-3 py-1 rounded-xl text-xs font-semibold ${
            gig.status === 'Open' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
          }`}>
            {gig.status}
          </span>
        </div>
      </div>

      <div className="divide-y divide-surface-100">
        {isLoading ? (
          <div className="p-6 text-center text-surface-500">Loading proposals...</div>
        ) : proposals.length > 0 ? (
          proposals.map((p, idx) => {
            const config = STATUS_CONFIG[p.status] || STATUS_CONFIG.pending;
            return (
              <motion.div
                key={p._id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: idx * 0.05 }}
                className="p-6 hover:bg-surface-50/50 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  {/* Freelancer Info */}
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center text-white font-bold flex-shrink-0">
                      {p.freelancerId?.avatar
                        ? <img src={p.freelancerId.avatar} className="w-full h-full rounded-full object-cover" alt="" />
                        : p.freelancerId?.name?.charAt(0) || 'F'}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-surface-900 truncate">{p.freelancerId?.name || 'Freelancer'}</h4>
                      <p className="text-sm text-surface-500">{p.freelancerId?.email}</p>
                    </div>
                  </div>

                  {/* Bid Details */}
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <div className="flex items-center gap-1 text-surface-700">
                      <HiOutlineCurrencyRupee className="w-4 h-4 text-primary-500" />
                      <span className="font-semibold">₹{p.bidAmount}</span>
                    </div>
                    <div className="flex items-center gap-1 text-surface-500">
                      <HiOutlineClock className="w-4 h-4" />
                      <span>{p.estimatedDays} days</span>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${config.color}`}>
                      {config.label}
                    </span>
                  </div>
                </div>

                {/* Cover Letter */}
                <p className="text-sm text-surface-600 mt-3 line-clamp-2">{p.description}</p>

                {/* Negotiation History */}
                {p.negotiationHistory?.length > 0 && (
                  <div className="mt-3 bg-surface-50 rounded-xl p-3 border border-surface-100">
                    <p className="text-xs font-semibold text-surface-500 mb-2 flex items-center gap-1">
                      <HiOutlineSwitchHorizontal className="w-3.5 h-3.5" /> Negotiation History
                    </p>
                    <div className="space-y-1.5">
                      {p.negotiationHistory.map((n, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <span className={`font-semibold ${n.fromRole === 'client' ? 'text-primary-600' : 'text-emerald-600'}`}>
                            {n.fromRole === 'client' ? 'You' : 'Freelancer'}:
                          </span>
                          <span className="text-surface-700">₹{n.amount}</span>
                          {n.message && <span className="text-surface-500 italic">— {n.message}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                {p.status === 'pending' && gig.status === 'Open' && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    <button
                      onClick={() => onAccept(p._id)}
                      disabled={isPending}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-xl hover:bg-green-700 transition"
                    >
                      <HiOutlineCheckCircle className="w-4 h-4" /> Accept
                    </button>
                    <button
                      onClick={() => onReject(p._id)}
                      disabled={isPending}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100 transition"
                    >
                      <HiOutlineXCircle className="w-4 h-4" /> Reject
                    </button>
                    <button
                      onClick={() => onCounter(p._id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100 transition"
                    >
                      <HiOutlineSwitchHorizontal className="w-4 h-4" /> Counter Offer
                    </button>
                    <button
                      onClick={() => onChat(p.freelancerId?._id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-surface-600 bg-surface-100 rounded-xl hover:bg-surface-200 transition"
                    >
                      <HiOutlineChatAlt2 className="w-4 h-4" /> Chat
                    </button>
                  </div>
                )}
                {p.status === 'negotiating' && (
                  <div className="mt-3 text-sm text-blue-600 font-medium">
                    ⏳ Waiting for freelancer to respond to your counter-offer...
                  </div>
                )}
              </motion.div>
            );
          })
        ) : (
          <div className="p-6 text-center text-surface-500 text-sm">No proposals received yet.</div>
        )}
      </div>
    </div>
  );
};

export default ClientProposals;
