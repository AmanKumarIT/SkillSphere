import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import toast from 'react-hot-toast';
import { HiOutlineMail, HiOutlineArrowLeft, HiOutlineCheckCircle } from 'react-icons/hi';
import PageTransition from '../components/PageTransition';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return toast.error('Please enter your email.');

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;

      setEmailSent(true);
      toast.success('Password reset link sent!');
    } catch (error) {
      toast.error(error.message || 'Failed to send reset link.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-accent-50 px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-6">
              <div className="w-10 h-10 gradient-primary rounded-xl flex items-center justify-center">
                <span className="text-white font-bold">SS</span>
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-primary-400 bg-clip-text text-transparent">SkillSphere</span>
            </Link>
            <h1 className="text-2xl font-bold text-surface-900">Reset Your Password</h1>
            <p className="text-surface-600 mt-1">Enter your email and we'll send you a reset link.</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl border border-surface-100 p-8">
            {emailSent ? (
              <div className="text-center py-6">
                <div className="w-16 h-16 gradient-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <HiOutlineCheckCircle className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-xl font-bold text-surface-900 mb-2">Check Your Email</h2>
                <p className="text-surface-600 mb-6">
                  We've sent a password reset link to <span className="font-semibold text-primary-600">{email}</span>. 
                  Please check your inbox and click the link to reset your password.
                </p>
                <p className="text-sm text-surface-500 mb-6">Didn't receive the email? Check your spam folder or try again.</p>
                <button
                  onClick={() => setEmailSent(false)}
                  className="text-primary-600 font-semibold hover:text-primary-700 transition"
                >
                  Try a different email
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Email Address</label>
                  <div className="relative">
                    <HiOutlineMail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full gradient-primary text-white py-2.5 rounded-xl font-semibold hover:opacity-90 transition shadow-lg shadow-primary-500/25 disabled:opacity-50"
                >
                  {isSubmitting ? 'Sending...' : 'Send Reset Link'}
                </button>
              </form>
            )}
          </div>

          <p className="text-center mt-6 text-surface-600">
            <Link to="/login" className="text-primary-600 font-semibold hover:text-primary-700 inline-flex items-center gap-1">
              <HiOutlineArrowLeft className="w-4 h-4" /> Back to Login
            </Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
};

export default ForgotPassword;
