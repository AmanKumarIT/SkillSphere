import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { 
  Users, UserX, CheckCircle, FileCheck, 
  CreditCard, ShieldAlert, TrendingUp, 
  Activity, Star, Briefcase, LogOut, ShieldCheck,
  AlertTriangle, DollarSign
} from 'lucide-react';
import { adminService } from '../services/apiServices';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview'); // overview, users, gigs, payments, fraud

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      navigate('/admin/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    navigate('/admin/login');
  };

  // --- Queries ---
  const { data: analyticsRes, isLoading: analyticsLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => adminService.getAnalytics(),
    enabled: activeTab === 'overview',
  });

  const { data: usersRes, isLoading: usersLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => adminService.getUsers(),
    enabled: activeTab === 'users',
  });

  const { data: gigsRes, isLoading: gigsLoading } = useQuery({
    queryKey: ['admin-gigs'],
    queryFn: () => adminService.getGigs(), 
    enabled: activeTab === 'gigs',
  });

  const { data: paymentsRes, isLoading: paymentsLoading } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: () => adminService.getPayments(),
    enabled: activeTab === 'payments',
  });

  const { data: fraudRes, isLoading: fraudLoading } = useQuery({
    queryKey: ['admin-fraud'],
    queryFn: () => adminService.getFraudAlerts(),
    enabled: activeTab === 'fraud',
  });

  // --- Mutations ---
  const suspendUserMut = useMutation({
    mutationFn: (id) => adminService.suspendUser(id),
    onSuccess: () => {
      toast.success('User suspended');
      queryClient.invalidateQueries(['admin-users']);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to suspend user')
  });

  const reactivateUserMut = useMutation({
    mutationFn: (id) => adminService.reactivateUser(id),
    onSuccess: () => {
      toast.success('User reactivated');
      queryClient.invalidateQueries(['admin-users']);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to reactivate user')
  });

  const verifyFreelancerMut = useMutation({
    mutationFn: (id) => adminService.verifyFreelancer(id),
    onSuccess: () => {
      toast.success('Freelancer verified');
      queryClient.invalidateQueries(['admin-users']);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to verify freelancer')
  });

  const approveGigMut = useMutation({
    mutationFn: (id) => adminService.approveGig(id),
    onSuccess: () => {
      toast.success('Gig approved');
      queryClient.invalidateQueries(['admin-gigs']);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to approve gig')
  });

  // --- Renderers ---
  const renderOverview = () => {
    if (analyticsLoading) return <div className="text-slate-400">Loading analytics...</div>;
    const stats = analyticsRes?.data?.data || {};

    const cards = [
      { name: 'Platform Revenue', value: `$${stats.totalRevenue || 0}`, icon: TrendingUp, trend: 'Total' },
      { name: 'Active Freelancers', value: stats.activeFreelancers || 0, icon: Activity, trend: '30 Days' },
      { name: 'Total Users', value: stats.totalUsers || 0, icon: Users, trend: 'Total' },
      { name: 'Total Gigs', value: stats.totalGigs || 0, icon: Briefcase, trend: 'Platform' },
      { name: 'Job Success Rate', value: `${stats.jobSuccessRate || 0}%`, icon: CheckCircle, trend: 'Platform' },
    ];

    return (
      <div className="space-y-8">
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6"
        >
          {cards.map((stat, idx) => (
            <motion.div 
              key={idx}
              variants={itemVariants}
              className="bg-slate-900/40 backdrop-blur-md border border-slate-800/60 rounded-2xl p-6 relative group overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-slate-800/50 rounded-xl text-slate-300 group-hover:text-primary-400 transition-colors">
                  <stat.icon className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium px-2.5 py-1 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
                  {stat.trend}
                </span>
              </div>
              <h3 className="text-slate-400 text-sm font-medium mb-1">{stat.name}</h3>
              <p className="text-3xl font-bold tracking-tight">{stat.value}</p>
            </motion.div>
          ))}
        </motion.div>
        
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/60 rounded-2xl p-6">
          <h3 className="text-lg font-semibold mb-4">Top Categories</h3>
          <div className="space-y-4">
            {stats.topCategories?.map((cat, i) => (
              <div key={i} className="flex justify-between items-center bg-slate-800/50 p-4 rounded-xl">
                <span className="font-medium">{cat._id}</span>
                <span className="text-primary-400">{cat.count} gigs</span>
              </div>
            ))}
            {!stats.topCategories?.length && <p className="text-slate-500">No categories data.</p>}
          </div>
        </div>
      </div>
    );
  };

  const renderUsers = () => {
    if (usersLoading) return <div className="text-slate-400">Loading users...</div>;
    const users = usersRes?.data?.data?.data || [];

    return (
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/60 rounded-2xl p-6 overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="text-slate-400 border-b border-slate-800">
              <th className="pb-4 px-4 font-medium">Name</th>
              <th className="pb-4 px-4 font-medium">Email</th>
              <th className="pb-4 px-4 font-medium">Role</th>
              <th className="pb-4 px-4 font-medium">Status</th>
              <th className="pb-4 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user._id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                <td className="py-4 px-4">{user.name}</td>
                <td className="py-4 px-4">{user.email}</td>
                <td className="py-4 px-4 capitalize">{user.role}</td>
                <td className="py-4 px-4">
                  <span className={`text-xs px-2 py-1 rounded-full ${user.isVerified ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                    {user.isVerified ? 'Active' : 'Suspended'}
                  </span>
                </td>
                <td className="py-4 px-4 flex justify-end gap-2">
                  {user.role === 'freelancer' && (
                    <button 
                      onClick={() => verifyFreelancerMut.mutate(user._id)}
                      className="px-3 py-1 bg-blue-500/10 text-blue-400 rounded-lg text-sm hover:bg-blue-500/20 flex items-center gap-1"
                    >
                      <CheckCircle className="w-4 h-4" /> Verify
                    </button>
                  )}
                  {user.isVerified ? (
                    <button 
                      onClick={() => suspendUserMut.mutate(user._id)}
                      className="px-3 py-1 bg-red-500/10 text-red-400 rounded-lg text-sm hover:bg-red-500/20 flex items-center gap-1"
                    >
                      <UserX className="w-4 h-4" /> Suspend
                    </button>
                  ) : (
                    <button 
                      onClick={() => reactivateUserMut.mutate(user._id)}
                      className="px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-lg text-sm hover:bg-emerald-500/20 flex items-center gap-1"
                    >
                      <CheckCircle className="w-4 h-4" /> Reactivate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <p className="text-slate-500 text-center py-8">No users found.</p>}
      </div>
    );
  };

  const renderGigs = () => {
    if (gigsLoading) return <div className="text-slate-400">Loading gigs...</div>;
    const gigs = gigsRes?.data?.data?.data || [];

    return (
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/60 rounded-2xl p-6">
        <h3 className="text-lg font-semibold mb-4">Platform Gigs</h3>
        <div className="space-y-4">
          {gigs.map(gig => (
            <div key={gig._id} className="bg-slate-800/50 p-4 rounded-xl flex justify-between items-center">
              <div>
                <h4 className="font-semibold text-slate-200">{gig.title}</h4>
                <p className="text-sm text-slate-400">Budget: ${gig.budget} • Status: <span className="text-emerald-400">{gig.status}</span></p>
              </div>
              {gig.status === 'Draft' ? (
                <button 
                  onClick={() => approveGigMut.mutate(gig._id)}
                  className="px-4 py-2 bg-purple-500/20 text-purple-400 rounded-xl font-medium hover:bg-purple-500/30 flex items-center gap-2"
                >
                  <FileCheck className="w-4 h-4" /> Approve Gig
                </button>
              ) : (
                <span className="px-4 py-2 bg-slate-800 text-slate-400 rounded-xl text-sm border border-slate-700/50">
                  No Action Needed
                </span>
              )}
            </div>
          ))}
          {gigs.length === 0 && <p className="text-slate-500">No gigs found.</p>}
        </div>
      </div>
    );
  };

  const renderPayments = () => {
    if (paymentsLoading) return <div className="text-slate-400">Loading payments...</div>;
    const payments = paymentsRes?.data?.data?.data || [];

    return (
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/60 rounded-2xl p-6 overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="text-slate-400 border-b border-slate-800">
              <th className="pb-4 px-4 font-medium">Gig</th>
              <th className="pb-4 px-4 font-medium">Amount</th>
              <th className="pb-4 px-4 font-medium">Client</th>
              <th className="pb-4 px-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {payments.map(payment => (
              <tr key={payment._id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                <td className="py-4 px-4">{payment.gigId?.title || 'Unknown Gig'}</td>
                <td className="py-4 px-4 font-semibold text-emerald-400">${payment.totalAmount}</td>
                <td className="py-4 px-4">{payment.clientId?.name || 'Unknown'}</td>
                <td className="py-4 px-4 capitalize">
                  <span className={`text-xs px-2 py-1 rounded-full ${payment.escrowStatus === 'held' ? 'bg-amber-500/10 text-amber-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                    {payment.escrowStatus}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {payments.length === 0 && <p className="text-slate-500 text-center py-8">No payments found.</p>}
      </div>
    );
  };

  const renderFraud = () => {
    if (fraudLoading) return <div className="text-slate-400">Loading alerts...</div>;
    const alerts = fraudRes?.data?.data || {};
    const reviews = alerts.flaggedReviews || [];
    const disputes = alerts.openDisputes || [];

    return (
      <div className="space-y-6">
        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/60 rounded-2xl p-6">
          <h3 className="text-lg font-semibold mb-4 text-rose-400 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" /> Open Disputes
          </h3>
          <div className="space-y-4">
            {disputes.map(dispute => (
              <div key={dispute._id} className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl">
                <h4 className="font-semibold text-rose-300">{dispute.gigId?.title}</h4>
                <p className="text-sm text-slate-300 mt-1">{dispute.reason}</p>
                <div className="mt-3 text-xs text-slate-400">
                  Client: {dispute.clientId?.name} | Freelancer: {dispute.freelancerId?.name}
                </div>
              </div>
            ))}
            {disputes.length === 0 && <p className="text-slate-500">No open disputes.</p>}
          </div>
        </div>

        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800/60 rounded-2xl p-6">
          <h3 className="text-lg font-semibold mb-4 text-amber-400 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" /> Flagged Reviews
          </h3>
          <div className="space-y-4">
            {reviews.map(review => (
              <div key={review._id} className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl">
                <p className="text-slate-300 italic">"{review.comment}"</p>
                <div className="mt-3 flex gap-4 text-xs text-slate-400">
                  <span>Rating: <Star className="w-3 h-3 inline text-amber-500" /> {review.rating}</span>
                  <span>By: {review.reviewerId?.name}</span>
                  <span>For: {review.revieweeId?.name}</span>
                </div>
              </div>
            ))}
            {reviews.length === 0 && <p className="text-slate-500">No flagged reviews.</p>}
          </div>
        </div>
      </div>
    );
  };

  const tabs = [
    { id: 'overview', name: 'Overview', icon: Activity },
    { id: 'users', name: 'Users', icon: Users },
    { id: 'gigs', name: 'Gigs Approval', icon: FileCheck },
    { id: 'payments', name: 'Payments', icon: DollarSign },
    { id: 'fraud', name: 'Fraud & Disputes', icon: ShieldAlert },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12 relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <header className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-6">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-4"
          >
            <div className="w-14 h-14 bg-gradient-to-br from-primary-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-primary-500/20">
              <ShieldCheck className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
              <p className="text-primary-400 font-medium">Complete platform control & analytics.</p>
            </div>
          </motion.div>
          
          <motion.button
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            onClick={handleLogout}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/50 rounded-xl text-sm font-medium transition-colors w-fit"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </motion.button>
        </header>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id 
                  ? 'bg-primary-500/20 text-primary-400 border border-primary-500/50' 
                  : 'bg-slate-900/50 text-slate-400 border border-slate-800/50 hover:bg-slate-800'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.name}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'users' && renderUsers()}
          {activeTab === 'gigs' && renderGigs()}
          {activeTab === 'payments' && renderPayments()}
          {activeTab === 'fraud' && renderFraud()}
        </motion.div>

      </div>
    </div>
  );
}
