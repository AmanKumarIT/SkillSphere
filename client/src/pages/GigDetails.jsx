import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { apiServices } from '../services/apiServices';
import PageTransition from '../components/PageTransition';
import { HiOutlineClock, HiOutlineCurrencyRupee, HiOutlineLocationMarker, HiOutlineDocumentDownload, HiOutlineStar } from 'react-icons/hi';
import toast from 'react-hot-toast';
import { getSocket } from '../socket/socket';
import { useEffect } from 'react';
import PaymentWorkspace from '../components/PaymentWorkspace';

const GigDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useSelector(state => state.auth);
  
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [proposalData, setProposalData] = useState({ bidAmount: '', estimatedDays: '', description: '' });
  const [counterModal, setCounterModal] = useState(null);
  const [counterAmount, setCounterAmount] = useState('');
  const [counterMessage, setCounterMessage] = useState('');

  // Queries
  const { data: gig, isLoading } = useQuery({
    queryKey: ['gig', id],
    queryFn: async () => {
      const res = await apiServices.getGig(id);
      return res.data.data.gig;
    }
  });

  const { data: matchScores } = useQuery({
    queryKey: ['matchScores', id],
    queryFn: async () => {
      const res = await apiServices.getMatchScores(id);
      return res.data.data.scores;
    },
    enabled: !!gig && user?.role === 'client' && gig.clientId._id === user.id
  });

  const { data: proposals } = useQuery({
    queryKey: ['proposals', id],
    queryFn: async () => {
      const res = await apiServices.getGigProposals(id);
      return res.data.data.proposals;
    },
    enabled: !!gig && user?.role === 'client' && gig.clientId._id === user.id
  });

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    
    const handleNotification = (notif) => {
      if (notif.type === 'proposal_submitted' && notif.referenceId === id) {
        queryClient.invalidateQueries(['proposals', id]);
      }
    };
    
    socket.on('notification:receive', handleNotification);
    return () => socket.off('notification:receive', handleNotification);
  }, [id, queryClient]);

  // Mutations
  const applyMutation = useMutation({
    mutationFn: (data) => apiServices.submitProposal({ ...data, gigId: id }),
    onSuccess: () => {
      toast.success('Proposal submitted successfully!');
      setShowApplyModal(false);
    },
    onError: (error) => {
      const data = error.response?.data;
      if (data?.errors && data.errors.length > 0) {
        toast.error(data.errors[0].message);
      } else {
        toast.error(data?.message || 'Failed to apply');
      }
    }
  });

  const acceptProposalMutation = useMutation({
    mutationFn: (proposalId) => apiServices.api.patch(`/proposals/${proposalId}/accept`),
    onSuccess: () => {
      toast.success('Proposal accepted! Gig is now In Progress.');
      queryClient.invalidateQueries(['gig', id]);
      queryClient.invalidateQueries(['proposals', id]);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to accept')
  });

  const rejectProposalMutation = useMutation({
    mutationFn: (proposalId) => apiServices.api.patch(`/proposals/${proposalId}/reject`),
    onSuccess: () => {
      toast.success('Proposal rejected.');
      queryClient.invalidateQueries(['proposals', id]);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to reject')
  });

  const counterOfferMutation = useMutation({
    mutationFn: ({ proposalId, amount, message }) => apiServices.api.patch(`/proposals/${proposalId}/counter-offer`, { amount: Number(amount), message }),
    onSuccess: () => {
      toast.success('Counter-offer sent!');
      setCounterModal(null);
      setCounterAmount('');
      setCounterMessage('');
      queryClient.invalidateQueries(['proposals', id]);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to send counter-offer')
  });

  const createChatMutation = useMutation({
    mutationFn: (freelancerId) => apiServices.api.post('/chat/conversations', { gigId: id, freelancerId }),
    onSuccess: (res) => navigate('/chat', { state: { activeConvId: res.data.data.conversation._id } })
  });

  if (isLoading) return <div className="min-h-screen pt-24 text-center">Loading...</div>;
  if (!gig) return <div className="min-h-screen pt-24 text-center">Gig not found</div>;

  const isOwner = user?.id === gig.clientId._id || user?.email === gig.clientId.email;

  return (
    <PageTransition variant="fade">
      <div className="min-h-screen bg-surface-50 pt-8 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-8">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h1 className="text-3xl font-bold text-surface-900 mb-2">{gig.title}</h1>
                    <div className="flex items-center gap-2 text-surface-500">
                      <span className="px-3 py-1 bg-primary-50 text-primary-700 rounded-full text-xs font-semibold">{gig.projectType}</span>
                      <span>•</span>
                      <span>Posted {new Date(gig.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  {gig.status === 'Open' ? (
                    <span className="px-4 py-1.5 bg-green-100 text-green-700 rounded-xl font-bold">Open</span>
                  ) : (
                    <span className="px-4 py-1.5 bg-surface-100 text-surface-700 rounded-xl font-bold">{gig.status}</span>
                  )}
                </div>

                <div className="prose prose-surface max-w-none mb-8 whitespace-pre-wrap">
                  {gig.description}
                </div>

                <h3 className="font-bold text-surface-900 mb-3">Required Skills</h3>
                <div className="flex flex-wrap gap-2 mb-8">
                  {gig.requiredSkills.map(skill => (
                    <span key={skill} className="px-4 py-1.5 bg-surface-100 text-surface-700 rounded-xl text-sm font-medium">
                      {skill}
                    </span>
                  ))}
                </div>

                {gig.attachments?.length > 0 && (
                  <>
                    <h3 className="font-bold text-surface-900 mb-3">Attachments</h3>
                    <div className="flex flex-wrap gap-3">
                      {gig.attachments.map((url, idx) => (
                        <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2 bg-surface-50 border border-surface-200 rounded-xl hover:bg-surface-100 transition text-surface-700 text-sm">
                          <HiOutlineDocumentDownload className="w-5 h-5" /> Attachment {idx + 1}
                        </a>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* In Progress: Payment Workspace */}
              {gig.status === 'In Progress' && (
                 <PaymentWorkspace gig={gig} />
              )}

              {/* Client View: Proposals & Matches (Only when Open) */}
              {isOwner && gig.status === 'Open' && (
                <>
                  <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-8">
                    <h2 className="text-xl font-bold text-surface-900 mb-4">AI Recommended Freelancers</h2>
                    <div className="space-y-4">
                      {matchScores?.length > 0 ? matchScores.map(score => (
                        <div key={score._id} className="flex items-center justify-between p-4 border border-surface-100 rounded-xl hover:shadow-md transition">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center font-bold text-primary-700">
                              {score.freelancerId.avatar ? <img src={score.freelancerId.avatar} className="w-full h-full rounded-full" /> : score.freelancerId.name.charAt(0)}
                            </div>
                            <div>
                              <h4 className="font-bold text-surface-900">{score.freelancerId.name}</h4>
                              <p className="text-sm text-surface-500">Match Score: <span className="font-bold text-primary-600">{score.totalScore}%</span></p>
                            </div>
                          </div>
                          <button onClick={() => createChatMutation.mutate(score.freelancerId._id)} className="px-4 py-2 bg-surface-100 hover:bg-surface-200 text-surface-700 font-medium rounded-lg text-sm transition">
                            Message
                          </button>
                        </div>
                      )) : <p className="text-surface-500 text-sm">No recommendations yet.</p>}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-8">
                    <h2 className="text-xl font-bold text-surface-900 mb-4">Received Proposals</h2>
                    <div className="space-y-4">
                      {proposals?.length > 0 ? proposals.map(p => (
                        <div key={p._id} className="p-4 border border-surface-100 rounded-xl">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white font-bold text-sm">
                                {p.freelancerId?.avatar ? <img src={p.freelancerId.avatar} className="w-full h-full rounded-full object-cover" alt="" /> : p.freelancerId?.name?.charAt(0) || 'F'}
                              </div>
                              <div>
                                <h4 className="font-bold">{p.freelancerId?.name}</h4>
                                <p className="text-xs text-surface-500">Bid: ₹{p.bidAmount} • {p.estimatedDays} Days</p>
                              </div>
                            </div>
                            <span className={`text-sm font-medium px-2 py-1 rounded-md ${
                              p.status === 'accepted' ? 'bg-green-100 text-green-700' :
                              p.status === 'rejected' ? 'bg-red-100 text-red-700' :
                              p.status === 'negotiating' ? 'bg-blue-100 text-blue-700' :
                              p.status === 'withdrawn' ? 'bg-surface-100 text-surface-600' :
                              'bg-amber-100 text-amber-700'
                            }`}>{p.status.charAt(0).toUpperCase() + p.status.slice(1)}</span>
                          </div>
                          <p className="text-sm text-surface-600 mb-3">{p.description}</p>
                          {/* Negotiation History */}
                          {p.negotiationHistory?.length > 0 && (
                            <div className="bg-surface-50 rounded-lg p-3 mb-3 border border-surface-100">
                              <p className="text-xs font-semibold text-surface-500 mb-1">Negotiation History</p>
                              {p.negotiationHistory.map((n, i) => (
                                <div key={i} className="text-xs text-surface-600 flex gap-1">
                                  <span className="font-semibold">{n.fromRole === 'client' ? 'You' : 'Freelancer'}:</span>
                                  <span>₹{n.amount}</span>
                                  {n.message && <span className="italic text-surface-400">— {n.message}</span>}
                                </div>
                              ))}
                            </div>
                          )}
                          {p.status === 'pending' && (
                            <div className="flex gap-2">
                              <button onClick={() => acceptProposalMutation.mutate(p._id)} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition">Accept</button>
                              <button onClick={() => rejectProposalMutation.mutate(p._id)} className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100 transition">Reject</button>
                              <button onClick={() => setCounterModal(p._id)} className="px-4 py-2 bg-blue-50 text-blue-600 border border-blue-200 rounded-lg text-sm font-medium hover:bg-blue-100 transition">Counter Offer</button>
                              <button onClick={() => createChatMutation.mutate(p.freelancerId._id)} className="px-4 py-2 border border-surface-200 text-surface-700 rounded-lg text-sm font-medium hover:bg-surface-50 transition">Chat</button>
                            </div>
                          )}
                          {p.status === 'negotiating' && (
                            <p className="text-sm text-blue-600 font-medium">⏳ Waiting for freelancer response...</p>
                          )}
                        </div>
                      )) : <p className="text-surface-500 text-sm">No proposals received yet.</p>}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-6">
                <h3 className="font-bold text-surface-900 mb-4">Gig Details</h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-surface-700">
                    <HiOutlineCurrencyRupee className="w-6 h-6 text-primary-500" />
                    <div>
                      <p className="text-xs text-surface-500">Budget</p>
                      <p className="font-semibold">₹{gig.budgetMin} - ₹{gig.budgetMax}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-surface-700">
                    <HiOutlineClock className="w-6 h-6 text-primary-500" />
                    <div>
                      <p className="text-xs text-surface-500">Duration</p>
                      <p className="font-semibold">{gig.duration} Days</p>
                    </div>
                  </div>
                </div>

                {!isOwner && gig.status === 'Open' && user?.role === 'freelancer' && (
                  <button 
                    onClick={() => setShowApplyModal(true)}
                    className="w-full mt-6 gradient-primary text-white py-3 rounded-xl font-bold hover:opacity-90 transition shadow-lg shadow-primary-500/25"
                  >
                    Apply Now
                  </button>
                )}
                {!isAuthenticated && (
                  <button onClick={() => navigate('/login')} className="w-full mt-6 bg-surface-100 text-surface-700 py-3 rounded-xl font-bold hover:bg-surface-200 transition">
                    Login to Apply
                  </button>
                )}
              </div>

              {gig.milestones?.length > 0 && (
                <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-6">
                  <h3 className="font-bold text-surface-900 mb-4">Milestones</h3>
                  <div className="space-y-3">
                    {gig.milestones.map((m, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 bg-surface-50 rounded-xl">
                        <div>
                          <p className="font-semibold text-sm text-surface-900">{m.name}</p>
                          <p className="text-xs text-surface-500">{new Date(m.dueDate).toLocaleDateString()}</p>
                        </div>
                        <span className="font-bold text-primary-600">₹{m.amount}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-6">
                <h3 className="font-bold text-surface-900 mb-4">About the Client</h3>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center font-bold text-white">
                    {gig.clientId.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-surface-900">{gig.clientId.name}</h4>
                    <div className="flex items-center text-yellow-500 text-sm">
                      <HiOutlineStar className="w-4 h-4 fill-current" />
                      <HiOutlineStar className="w-4 h-4 fill-current" />
                      <HiOutlineStar className="w-4 h-4 fill-current" />
                      <HiOutlineStar className="w-4 h-4 fill-current" />
                      <HiOutlineStar className="w-4 h-4" />
                    </div>
                  </div>
                </div>
                {user?.role === 'freelancer' && (
                   <button onClick={() => createChatMutation.mutate(user.id)} className="w-full py-2 border border-surface-200 rounded-xl font-medium text-surface-700 hover:bg-surface-50 transition">
                     Message Client
                   </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Apply Modal */}
        {showApplyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-900/40 backdrop-blur-sm">
            <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl">
              <h2 className="text-2xl font-bold mb-4">Submit Proposal</h2>
              <form onSubmit={(e) => { 
                e.preventDefault(); 
                applyMutation.mutate({
                  ...proposalData,
                  bidAmount: Number(proposalData.bidAmount),
                  estimatedDays: Number(proposalData.estimatedDays)
                }); 
              }} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Bid Amount (₹)</label>
                  <input required type="number" value={proposalData.bidAmount} onChange={e => setProposalData({...proposalData, bidAmount: e.target.value})} className="w-full px-4 py-2 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Estimated Days</label>
                  <input required type="number" value={proposalData.estimatedDays} onChange={e => setProposalData({...proposalData, estimatedDays: e.target.value})} className="w-full px-4 py-2 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Cover Letter (min. 100 characters)</label>
                  <textarea required minLength={100} maxLength={2000} rows={4} value={proposalData.description} onChange={e => setProposalData({...proposalData, description: e.target.value})} className="w-full px-4 py-2 border rounded-xl resize-none" placeholder="Explain why you are a great fit for this gig..." />
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t">
                  <button type="button" onClick={() => setShowApplyModal(false)} className="px-4 py-2 rounded-xl text-surface-600 hover:bg-surface-100">Cancel</button>
                  <button type="submit" disabled={applyMutation.isPending} className="px-6 py-2 gradient-primary text-white rounded-xl font-bold">{applyMutation.isPending ? 'Submitting...' : 'Submit'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Counter-Offer Modal */}
        {counterModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-900/40 backdrop-blur-sm">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl">
              <h2 className="text-xl font-bold text-surface-900 mb-1">Send Counter-Offer</h2>
              <p className="text-sm text-surface-500 mb-5">Propose a different price to the freelancer.</p>
              <form onSubmit={(e) => {
                e.preventDefault();
                counterOfferMutation.mutate({ proposalId: counterModal, amount: counterAmount, message: counterMessage });
              }} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Your Offer (₹)</label>
                  <input required type="number" min="1" value={counterAmount} onChange={e => setCounterAmount(e.target.value)} className="w-full px-4 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition" placeholder="Enter amount" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Message (optional)</label>
                  <textarea rows={3} value={counterMessage} onChange={e => setCounterMessage(e.target.value)} className="w-full px-4 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition resize-none" placeholder="Explain your offer..." />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setCounterModal(null)} className="px-4 py-2 rounded-xl text-surface-600 hover:bg-surface-100 transition">Cancel</button>
                  <button type="submit" disabled={counterOfferMutation.isPending} className="px-6 py-2 gradient-primary text-white rounded-xl font-semibold hover:opacity-90 transition">{counterOfferMutation.isPending ? 'Sending...' : 'Send Offer'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
};

export default GigDetails;
