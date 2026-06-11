import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import PageTransition from '../components/PageTransition';
import api from '../services/api';
import toast from 'react-hot-toast';
import {
  HiOutlineDocumentText, HiOutlineClock, HiOutlineCurrencyRupee,
  HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineExclamationCircle,
  HiOutlineChatAlt2, HiOutlineEye, HiOutlineArrowRight
} from 'react-icons/hi';

const STATUS_TABS = ['all', 'pending', 'negotiating', 'accepted', 'rejected', 'withdrawn'];

const STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: HiOutlineClock, dotColor: 'bg-amber-400' },
  negotiating: { label: 'Negotiating', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: HiOutlineExclamationCircle, dotColor: 'bg-blue-400' },
  accepted: { label: 'Accepted', color: 'bg-green-100 text-green-700 border-green-200', icon: HiOutlineCheckCircle, dotColor: 'bg-green-400' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700 border-red-200', icon: HiOutlineXCircle, dotColor: 'bg-red-400' },
  withdrawn: { label: 'Withdrawn', color: 'bg-surface-100 text-surface-600 border-surface-200', icon: HiOutlineDocumentText, dotColor: 'bg-surface-400' },
};

const PIPELINE_STEPS = ['Submitted', 'Under Review', 'Negotiation', 'Decision'];

const getPipelineStep = (status) => {
  switch (status) {
    case 'pending': return 1;
    case 'negotiating': return 2;
    case 'accepted': return 3;
    case 'rejected': return 3;
    case 'withdrawn': return 0;
    default: return 0;
  }
};

const MyProposals = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [page, setPage] = useState(1);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useSelector(state => state.auth);

  const { data, isLoading } = useQuery({
    queryKey: ['my-proposals', activeTab, page],
    queryFn: async () => {
      const params = { page, limit: 10 };
      if (activeTab !== 'all') params.status = activeTab;
      const res = await api.get('/proposals/my-proposals', { params });
      return res.data.data;
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: (id) => api.patch(`/proposals/${id}/withdraw`),
    onSuccess: () => {
      toast.success('Proposal withdrawn.');
      queryClient.invalidateQueries({ queryKey: ['my-proposals'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to withdraw'),
  });

  const respondCounterMutation = useMutation({
    mutationFn: ({ id, action }) => api.patch(`/proposals/${id}/respond-counter`, { action }),
    onSuccess: (_, { action }) => {
      toast.success(action === 'accept' ? 'Counter-offer accepted!' : 'Counter-offer rejected.');
      queryClient.invalidateQueries({ queryKey: ['my-proposals'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to respond'),
  });

  const proposals = data?.data || [];
  const totalPages = data?.pages || 1;

  return (
    <PageTransition variant="fade">
      <div className="min-h-screen bg-surface-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-surface-900 mb-2">My Proposals</h1>
            <p className="text-surface-600">Track the progress of your submitted applications.</p>
          </div>

          {/* Status Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-6 hide-scrollbar">
            {STATUS_TABS.map(tab => (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setPage(1); }}
                className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-medium transition border ${
                  activeTab === tab
                    ? 'gradient-primary text-white border-transparent shadow-md'
                    : 'bg-white text-surface-600 border-surface-200 hover:border-primary-300'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Proposals List */}
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-surface-200 animate-pulse">
                  <div className="h-5 bg-surface-200 rounded w-1/3 mb-3" />
                  <div className="h-4 bg-surface-100 rounded w-1/2 mb-2" />
                  <div className="h-4 bg-surface-100 rounded w-1/4" />
                </div>
              ))}
            </div>
          ) : proposals.length > 0 ? (
            <div className="space-y-4">
              {proposals.map((p, index) => {
                const config = STATUS_CONFIG[p.status] || STATUS_CONFIG.pending;
                const StatusIcon = config.icon;
                const pipelineStep = getPipelineStep(p.status);
                const lastCounter = p.negotiationHistory?.length > 0
                  ? p.negotiationHistory[p.negotiationHistory.length - 1]
                  : null;

                return (
                  <motion.div
                    key={p._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05, duration: 0.25 }}
                    className="bg-white rounded-2xl border border-surface-200 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden"
                  >
                    <div className="p-6">
                      {/* Top Row */}
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                        <div className="flex-1 min-w-0">
                          <Link to={`/gigs/${p.gigId?._id}`} className="text-lg font-bold text-surface-900 hover:text-primary-600 transition truncate block">
                            {p.gigId?.title || 'Untitled Gig'}
                          </Link>
                          <p className="text-sm text-surface-500 mt-0.5">
                            by {p.gigId?.clientId?.name || 'Unknown Client'} • Submitted {new Date(p.submittedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap ${config.color}`}>
                          <StatusIcon className="w-3.5 h-3.5" />
                          {config.label}
                        </span>
                      </div>

                      {/* Pipeline Progress */}
                      <div className="flex items-center gap-1 mb-5">
                        {PIPELINE_STEPS.map((step, idx) => (
                          <div key={step} className="flex items-center flex-1">
                            <div className="flex flex-col items-center flex-1">
                              <div className={`w-3 h-3 rounded-full border-2 transition-all ${
                                idx < pipelineStep ? 'border-primary-500 bg-primary-500' :
                                idx === pipelineStep ? 'border-primary-500 bg-white ring-4 ring-primary-100' :
                                'border-surface-300 bg-white'
                              }`} />
                              <span className={`text-[10px] mt-1 font-medium ${
                                idx <= pipelineStep ? 'text-primary-600' : 'text-surface-400'
                              }`}>{step}</span>
                            </div>
                            {idx < PIPELINE_STEPS.length - 1 && (
                              <div className={`flex-1 h-0.5 -mt-4 ${idx < pipelineStep ? 'bg-primary-500' : 'bg-surface-200'}`} />
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Details Row */}
                      <div className="flex flex-wrap gap-4 text-sm text-surface-600 mb-4">
                        <div className="flex items-center gap-1.5">
                          <HiOutlineCurrencyRupee className="w-4 h-4 text-primary-500" />
                          <span>Bid: <span className="font-semibold text-surface-900">₹{p.bidAmount}</span></span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <HiOutlineClock className="w-4 h-4 text-surface-400" />
                          <span>{p.estimatedDays} days est.</span>
                        </div>
                        {p.gigId?.budgetMin != null && (
                          <div className="text-xs text-surface-500 bg-surface-50 px-2 py-1 rounded-lg">
                            Budget: ₹{p.gigId.budgetMin} – ₹{p.gigId.budgetMax}
                          </div>
                        )}
                      </div>

                      {/* Counter-offer notice */}
                      {p.status === 'negotiating' && lastCounter && lastCounter.fromRole === 'client' && (
                        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
                          <p className="text-sm font-semibold text-blue-800 mb-1">Counter-Offer from Client</p>
                          <p className="text-sm text-blue-700">
                            Proposed amount: <span className="font-bold">₹{lastCounter.amount}</span>
                          </p>
                          {lastCounter.message && (
                            <p className="text-sm text-blue-600 mt-1 italic">"{lastCounter.message}"</p>
                          )}
                          <div className="flex gap-2 mt-3">
                            <button
                              onClick={() => respondCounterMutation.mutate({ id: p._id, action: 'accept' })}
                              disabled={respondCounterMutation.isPending}
                              className="px-4 py-1.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition"
                            >
                              Accept Offer
                            </button>
                            <button
                              onClick={() => respondCounterMutation.mutate({ id: p._id, action: 'reject' })}
                              disabled={respondCounterMutation.isPending}
                              className="px-4 py-1.5 bg-white text-red-600 text-sm font-medium border border-red-200 rounded-lg hover:bg-red-50 transition"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-wrap gap-2 pt-4 border-t border-surface-100">
                        <Link
                          to={`/gigs/${p.gigId?._id}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-primary-600 bg-primary-50 rounded-xl hover:bg-primary-100 transition"
                        >
                          <HiOutlineEye className="w-4 h-4" /> View Gig
                        </Link>
                        {p.status === 'pending' && (
                          <button
                            onClick={() => {
                              if (window.confirm('Are you sure you want to withdraw this proposal?')) {
                                withdrawMutation.mutate(p._id);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-xl hover:bg-red-100 transition"
                          >
                            <HiOutlineXCircle className="w-4 h-4" /> Withdraw
                          </button>
                        )}
                        {p.status === 'accepted' && (
                          <Link
                            to="/chat"
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white gradient-primary rounded-xl hover:opacity-90 transition"
                          >
                            <HiOutlineChatAlt2 className="w-4 h-4" /> Message Client
                          </Link>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20">
              <HiOutlineDocumentText className="w-16 h-16 text-surface-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-surface-800 mb-2">No proposals found</h3>
              <p className="text-surface-500 mb-6">
                {activeTab === 'all' ? "You haven't submitted any proposals yet." : `No ${activeTab} proposals.`}
              </p>
              <Link to="/gigs" className="inline-flex items-center gap-2 px-6 py-3 gradient-primary text-white font-semibold rounded-xl hover:opacity-90 transition shadow-lg shadow-primary-500/25">
                Browse Gigs <HiOutlineArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-10 h-10 rounded-xl text-sm font-medium transition ${
                    page === p ? 'gradient-primary text-white shadow-md' : 'bg-white text-surface-600 border border-surface-200 hover:border-primary-300'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
};

export default MyProposals;
