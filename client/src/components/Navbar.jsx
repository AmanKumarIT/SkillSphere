import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { logout } from '../features/auth/authSlice';
import { authService } from '../services/apiServices';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { notificationService } from '../services/apiServices';
import { HiOutlineBell, HiOutlineMenu, HiOutlineX, HiOutlineLogout, HiOutlineUser, HiOutlineBriefcase, HiOutlineChatAlt2, HiOutlineHome, HiOutlineSearch } from 'react-icons/hi';
import { disconnectSocket } from '../socket/socket';
import { supabase } from '../services/supabaseClient';
import Notifications from './Notifications';

const Navbar = () => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ['notifications-count'],
    queryFn: () => notificationService.getNotifications({ page: 1, limit: 1 }),
    enabled: isAuthenticated,
    refetchInterval: 30000,
  });

  const unreadCount = notifData?.data?.data?.unreadCount || 0;

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      await authService.logout();
    } catch {}
    disconnectSocket();
    dispatch(logout());
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-50 glass border-b border-white/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">SS</span>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-primary-600 to-primary-400 bg-clip-text text-transparent">
              SkillSphere
            </span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-6">
            <Link to="/gigs" className="text-surface-600 hover:text-primary-600 font-medium transition">
              Find Work
            </Link>
            <Link to="/freelancers" className="text-surface-600 hover:text-primary-600 font-medium transition">
              Find Talent
            </Link>

            {isAuthenticated ? (
              <div className="flex items-center gap-4">
                <Notifications />
                
                <Link to="/chat" className="p-2 text-surface-500 hover:text-primary-600 hover:bg-surface-100 rounded-full transition">
                  <HiOutlineChatAlt2 className="w-6 h-6" />
                </Link>

                <Link to="/dashboard" className="p-2 text-surface-500 hover:text-primary-600 hover:bg-surface-100 rounded-full transition">
                  <HiOutlineHome className="w-6 h-6" />
                </Link>

                {/* Profile dropdown / Avatar */}
                <div className="relative group ml-2">
                  <button className="flex items-center gap-2 focus:outline-none">
                    <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center border-2 border-white shadow-sm overflow-hidden">
                      {user?.avatar ? <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <span className="text-white font-bold text-sm">{user?.name?.charAt(0) || 'U'}</span>}
                    </div>
                  </button>
                  {/* Dropdown Menu */}
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-surface-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top-right">
                    <div className="p-3 border-b border-surface-100">
                      <p className="font-semibold text-surface-900 truncate">{user?.name}</p>
                      <p className="text-xs text-surface-500 capitalize">{user?.role}</p>
                    </div>
                    <div className="p-2">
                      <Link to="/profile" className="flex items-center gap-2 px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 hover:text-primary-600 rounded-lg transition">
                        <HiOutlineUser className="w-4 h-4" /> Profile
                      </Link>
                      {user?.role === 'freelancer' && (
                        <Link to="/my-proposals" className="flex items-center gap-2 px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 hover:text-primary-600 rounded-lg transition">
                          <HiOutlineBriefcase className="w-4 h-4" /> My Proposals
                        </Link>
                      )}
                      {user?.role === 'client' && (
                        <Link to="/client/proposals" className="flex items-center gap-2 px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 hover:text-primary-600 rounded-lg transition">
                          <HiOutlineBriefcase className="w-4 h-4" /> Manage Proposals
                        </Link>
                      )}
                      <button 
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition mt-1"
                      >
                        <HiOutlineLogout className="w-4 h-4" /> Logout
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="text-surface-700 hover:text-primary-600 font-medium">
                  Login
                </Link>
                <Link to="/register" className="gradient-primary text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 transition shadow-lg shadow-primary-500/25">
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden text-surface-700">
            {mobileOpen ? <HiOutlineX className="w-6 h-6" /> : <HiOutlineMenu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden glass border-t border-white/20 p-4 space-y-3">
          <Link to="/gigs" className="block py-2 text-surface-700 font-medium" onClick={() => setMobileOpen(false)}>Gigs</Link>
          <Link to="/freelancers" className="block py-2 text-surface-700 font-medium" onClick={() => setMobileOpen(false)}>Freelancers</Link>
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="block py-2 text-surface-700 font-medium" onClick={() => setMobileOpen(false)}>Dashboard</Link>
              {user?.role === 'freelancer' && <Link to="/my-proposals" className="block py-2 text-surface-700 font-medium" onClick={() => setMobileOpen(false)}>My Proposals</Link>}
              {user?.role === 'client' && <Link to="/client/proposals" className="block py-2 text-surface-700 font-medium" onClick={() => setMobileOpen(false)}>Manage Proposals</Link>}
              <Link to="/chat" className="block py-2 text-surface-700 font-medium" onClick={() => setMobileOpen(false)}>Chat</Link>
              <Link to="/profile" className="block py-2 text-surface-700 font-medium" onClick={() => setMobileOpen(false)}>Profile</Link>
              <button onClick={handleLogout} className="block py-2 text-red-500 font-medium">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="block py-2 text-surface-700 font-medium" onClick={() => setMobileOpen(false)}>Login</Link>
              <Link to="/register" className="block py-2 text-primary-600 font-medium" onClick={() => setMobileOpen(false)}>Sign Up</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
