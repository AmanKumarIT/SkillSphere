import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useSocket } from './hooks/useSocket';
import { AnimatePresence } from 'framer-motion';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Gigs from './pages/Gigs';
import GigDetails from './pages/GigDetails';
import Freelancers from './pages/Freelancers';
import PublicProfile from './pages/PublicProfile';
import Chat from './pages/Chat';
import ProfileEditor from './pages/ProfileEditor';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import MyProposals from './pages/MyProposals';
import ClientProposals from './pages/ClientProposals';

const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/gigs" element={<Gigs />} />
        <Route path="/gigs/:id" element={<GigDetails />} />
        <Route path="/freelancers" element={<Freelancers />} />
        <Route path="/freelancers/:id" element={<PublicProfile />} />
        <Route path="/profile/:id" element={<PublicProfile />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-proposals"
          element={
            <ProtectedRoute allowedRoles={['freelancer']}>
              <MyProposals />
            </ProtectedRoute>
          }
        />
        <Route
          path="/client/proposals"
          element={
            <ProtectedRoute allowedRoles={['client']}>
              <ClientProposals />
            </ProtectedRoute>
          }
        />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <Chat />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfileEditor />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />

        {/* Fallback route */}
        <Route path="*" element={<div className="text-center py-20 text-surface-600">Page not found. (Stubs for full app)</div>} />
      </Routes>
    </AnimatePresence>
  );
};

function App() {
  // Initialize socket connection
  useSocket();

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-surface-50">
        <Navbar />

        <main>
          <AnimatedRoutes />
        </main>

        <Toaster position="top-right" toastOptions={{
          style: {
            background: '#334155',
            color: '#fff',
            borderRadius: '12px',
          },
        }} />
      </div>
    </BrowserRouter>
  );
}

export default App;
