import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { gigService, proposalService, paymentService, analyticsService, adminService } from '../services/apiServices';
import api from '../services/api';
import { HiOutlineBriefcase, HiOutlineDocumentText, HiOutlineCash, HiOutlineChartBar, HiOutlineUsers, HiOutlinePlus } from 'react-icons/hi';
import { CardSkeleton } from '../components/LoadingSkeleton';
import CreateGigModal from '../components/CreateGigModal';

const StatCard = ({ title, value, icon: Icon, colorClass, loading }) => (
  <div className="bg-white rounded-2xl p-6 shadow-sm border border-surface-100 flex items-center gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClass}`}>
      <Icon className="w-6 h-6 text-white" />
    </div>
    <div>
      <p className="text-sm font-medium text-surface-500">{title}</p>
      {loading ? (
        <div className="h-7 w-16 bg-surface-200 rounded mt-1 animate-pulse" />
      ) : (
        <h4 className="text-2xl font-bold text-surface-900">{value}</h4>
      )}
    </div>
  </div>
);

const Dashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const [showCreateGig, setShowCreateGig] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const createChatMutation = useMutation({
    mutationFn: (data) => api.post('/chat/conversations', data),
    onSuccess: () => navigate('/chat')
  });

  const deleteGigMutation = useMutation({
    mutationFn: (id) => api.delete(`/gigs/${id}`),
    onSuccess: () => {
      toast.success('Gig deleted successfully!');
      queryClient.invalidateQueries({ queryKey: ['c-gigs'] });
      queryClient.invalidateQueries({ queryKey: ['gigs'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete gig')
  });

  // Freelancer Data
  const { data: fAnalytics, isLoading: fLoading } = useQuery({
    queryKey: ['f-analytics'],
    queryFn: () => analyticsService.getFreelancerAnalytics(),
    enabled: user?.role === 'freelancer',
  });

  const { data: fProposals, isLoading: pLoading } = useQuery({
    queryKey: ['f-proposals'],
    queryFn: () => proposalService.getMyProposals({ limit: 5 }),
    enabled: user?.role === 'freelancer',
  });

  // Client Data
  const { data: cGigs, isLoading: gLoading } = useQuery({
    queryKey: ['c-gigs'],
    queryFn: () => gigService.getMyGigs({ limit: 5 }),
    enabled: user?.role === 'client',
  });

  const { data: cPayments, isLoading: payLoading } = useQuery({
    queryKey: ['c-payments'],
    queryFn: () => paymentService.getMyTransactions({ limit: 5 }),
    enabled: user?.role === 'client',
  });

  // Admin Data
  const { data: aAnalytics, isLoading: aLoading } = useQuery({
    queryKey: ['a-analytics'],
    queryFn: () => adminService.getAnalytics(),
    enabled: user?.role === 'admin',
  });

  const renderFreelancerDashboard = () => {
    const stats = fAnalytics?.data?.data || {};
    const proposals = fProposals?.data?.data?.data || [];

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Total Earnings" value={`₹${stats.earnings?.total || 0}`} icon={HiOutlineCash} colorClass="gradient-primary" loading={fLoading} />
          <StatCard title="Active Proposals" value={stats.applications?.total || 0} icon={HiOutlineDocumentText} colorClass="gradient-accent" loading={fLoading} />
          <StatCard title="Profile Views" value={stats.profileViews || 0} icon={HiOutlineChartBar} colorClass="bg-purple-500" loading={fLoading} />
          <StatCard title="Avg Rating" value={stats.rating?.average || 0} icon={HiOutlineBriefcase} colorClass="bg-amber-500" loading={fLoading} />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-surface-100 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-surface-900">Recent Proposals</h3>
            <Link to="/proposals" className="text-sm font-medium text-primary-600 hover:text-primary-700">View All</Link>
          </div>
          {pLoading ? (
            <div className="space-y-4"><CardSkeleton /><CardSkeleton /></div>
          ) : proposals.length > 0 ? (
            <div className="divide-y divide-surface-100">
              {proposals.map((p) => (
                <div key={p._id} className="py-4 flex justify-between items-center">
                  <div>
                    <p className="font-medium text-surface-900">{p.gigId?.title}</p>
                    <p className="text-sm text-surface-500">Bid: ₹{p.bidAmount}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      p.status === 'accepted' ? 'bg-green-100 text-green-700' :
                      p.status === 'rejected' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                    </span>
                    {p.gigId?.clientId && (
                      <button 
                        onClick={() => createChatMutation.mutate({ gigId: p.gigId._id, freelancerId: user.id })}
                        className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                      >
                        Message Client
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-surface-500 text-center py-4">No recent proposals.</p>
          )}
        </div>
      </div>
    );
  };

  const renderClientDashboard = () => {
    const gigs = cGigs?.data?.data?.data || [];
    const transactions = cPayments?.data?.data?.data || [];

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-surface-900">Overview</h2>
          <button 
            onClick={() => setShowCreateGig(true)}
            className="flex items-center gap-2 px-5 py-2 gradient-primary text-white font-semibold rounded-xl hover:opacity-90 transition shadow-sm"
          >
            <HiOutlinePlus className="w-5 h-5" /> Post New Gig
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard title="Total Gigs" value={cGigs?.data?.data?.total || 0} icon={HiOutlineBriefcase} colorClass="gradient-primary" loading={gLoading} />
          <StatCard title="Total Spent" value={`₹${transactions.reduce((acc, t) => acc + (t.escrowStatus === 'fully_released' ? t.totalAmount : 0), 0)}`} icon={HiOutlineCash} colorClass="gradient-accent" loading={payLoading} />
          <StatCard title="Active Projects" value={gigs.filter(g => g.status === 'In Progress').length} icon={HiOutlineChartBar} colorClass="bg-purple-500" loading={gLoading} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-sm border border-surface-100 p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-surface-900">Recent Gigs</h3>
              <Link to="/my-gigs" className="text-sm font-medium text-primary-600 hover:text-primary-700">View All</Link>
            </div>
            {gLoading ? (
              <div className="space-y-4"><CardSkeleton /></div>
            ) : gigs.length > 0 ? (
              <div className="divide-y divide-surface-100">
                {gigs.map((g) => (
                  <div key={g._id} className="py-4 flex justify-between items-center">
                    <div>
                      <p className="font-medium text-surface-900">{g.title}</p>
                      <p className="text-sm text-surface-500">Budget: ₹{g.budgetMax}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="px-3 py-1 bg-primary-50 text-primary-700 rounded-full text-xs font-medium">
                        {g.status}
                      </span>
                      {g.status === 'Open' && (
                        <button 
                          onClick={() => {
                            if(window.confirm('Are you sure you want to delete this gig?')) {
                              deleteGigMutation.mutate(g._id);
                            }
                          }}
                          className="text-xs text-red-500 hover:text-red-700 font-medium"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-surface-500 text-center py-4">No recent gigs.</p>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-surface-100 p-6">
            <h3 className="text-lg font-bold text-surface-900 mb-4">Recent Transactions</h3>
            {payLoading ? (
              <div className="space-y-4"><CardSkeleton /></div>
            ) : transactions.length > 0 ? (
              <div className="divide-y divide-surface-100">
                {transactions.map((t) => (
                  <div key={t._id} className="py-4 flex justify-between items-center">
                    <div>
                      <p className="font-medium text-surface-900">{t.gigId?.title}</p>
                      <p className="text-sm text-surface-500">{new Date(t.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-surface-900">₹{t.totalAmount}</p>
                      <p className="text-xs text-surface-500">{t.escrowStatus.replace('_', ' ')}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-surface-500 text-center py-4">No recent transactions.</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderAdminDashboard = () => {
    const stats = aAnalytics?.data?.data || {};

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Total Users" value={stats.totalUsers || 0} icon={HiOutlineUsers} colorClass="gradient-primary" loading={aLoading} />
          <StatCard title="Total Gigs" value={stats.totalGigs || 0} icon={HiOutlineBriefcase} colorClass="bg-purple-500" loading={aLoading} />
          <StatCard title="Total Revenue" value={`₹${stats.totalRevenue || 0}`} icon={HiOutlineCash} colorClass="gradient-accent" loading={aLoading} />
          <StatCard title="Success Rate" value={`${stats.jobSuccessRate || 0}%`} icon={HiOutlineChartBar} colorClass="bg-amber-500" loading={aLoading} />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-surface-100 p-6">
          <h3 className="text-lg font-bold text-surface-900 mb-4">Admin Controls</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link to="/admin/users" className="p-4 border border-surface-200 rounded-xl hover:border-primary-500 hover:shadow-md transition text-center">
              <HiOutlineUsers className="w-8 h-8 text-primary-500 mx-auto mb-2" />
              <p className="font-medium text-surface-700">Manage Users</p>
            </Link>
            <Link to="/admin/gigs" className="p-4 border border-surface-200 rounded-xl hover:border-primary-500 hover:shadow-md transition text-center">
              <HiOutlineBriefcase className="w-8 h-8 text-primary-500 mx-auto mb-2" />
              <p className="font-medium text-surface-700">Manage Gigs</p>
            </Link>
            <Link to="/admin/disputes" className="p-4 border border-surface-200 rounded-xl hover:border-red-500 hover:shadow-md transition text-center">
              <HiOutlineDocumentText className="w-8 h-8 text-red-500 mx-auto mb-2" />
              <p className="font-medium text-surface-700">Disputes</p>
            </Link>
            <Link to="/admin/analytics" className="p-4 border border-surface-200 rounded-xl hover:border-primary-500 hover:shadow-md transition text-center">
              <HiOutlineChartBar className="w-8 h-8 text-primary-500 mx-auto mb-2" />
              <p className="font-medium text-surface-700">Full Analytics</p>
            </Link>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-surface-900">Dashboard</h1>
        <p className="text-surface-600">Welcome back, {user?.name}</p>
      </div>

      {user?.role === 'freelancer' && renderFreelancerDashboard()}
      {user?.role === 'client' && renderClientDashboard()}
      {user?.role === 'admin' && renderAdminDashboard()}

      {user?.role === 'client' && (
        <CreateGigModal 
          isOpen={showCreateGig} 
          onClose={() => setShowCreateGig(false)} 
          onSuccess={() => {
            queryClient.invalidateQueries(['c-gigs']);
            queryClient.invalidateQueries(['gigs']);
          }}
        />
      )}
    </div>
  );
};

export default Dashboard;
