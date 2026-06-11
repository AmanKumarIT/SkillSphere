import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/apiServices';
import { supabase } from '../services/supabaseClient';
import toast from 'react-hot-toast';
import { HiOutlineUser, HiOutlineMail, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeOff } from 'react-icons/hi';
import PageTransition from '../components/PageTransition';

const Register = () => {
  const { register, handleSubmit, formState: { errors, isSubmitting }, watch } = useForm({
    defaultValues: { role: 'freelancer' }
  });
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const onSubmit = async (data) => {
    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            name: data.name,
            role: data.role,
          }
        }
      });
      
      if (error) throw error;

      toast.success('Registration successful! Please check your email to verify your account.', { duration: 5000 });
      navigate('/login');
    } catch (error) {
      toast.error(error.message || 'Registration failed');
    }
  };

  const handleGoogleSignup = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google' });
      if (error) throw error;
    } catch (error) {
      toast.error(error.message || 'Google signup failed');
    }
  };

  return (
    <PageTransition>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-bl from-accent-50 via-white to-primary-50 px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-6">
              <div className="w-10 h-10 gradient-primary rounded-xl flex items-center justify-center">
                <span className="text-white font-bold">SS</span>
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-primary-600 to-primary-400 bg-clip-text text-transparent">SkillSphere</span>
            </Link>
            <h1 className="text-2xl font-bold text-surface-900">Create an account</h1>
            <p className="text-surface-600 mt-1">Join the ultimate freelance marketplace</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl border border-surface-100 p-8">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {/* Role Selection */}
              <div className="flex gap-4 p-1 bg-surface-100 rounded-xl">
                <label className="flex-1 cursor-pointer">
                  <input type="radio" value="client" {...register('role')} className="peer sr-only" />
                  <div className="text-center py-2 rounded-lg text-sm font-medium transition peer-checked:bg-white peer-checked:text-primary-600 peer-checked:shadow-sm text-surface-600">
                    I'm a Client
                  </div>
                </label>
                <label className="flex-1 cursor-pointer">
                  <input type="radio" value="freelancer" {...register('role')} className="peer sr-only" />
                  <div className="text-center py-2 rounded-lg text-sm font-medium transition peer-checked:bg-white peer-checked:text-primary-600 peer-checked:shadow-sm text-surface-600">
                    I'm a Freelancer
                  </div>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Full Name</label>
                <div className="relative">
                  <HiOutlineUser className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                  <input
                    type="text"
                    {...register('name', { required: 'Name is required' })}
                    className="w-full pl-10 pr-4 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition"
                    placeholder="John Doe"
                  />
                </div>
                {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Email</label>
                <div className="relative">
                  <HiOutlineMail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                  <input
                    type="email"
                    {...register('email', { required: 'Email is required' })}
                    className="w-full pl-10 pr-4 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition"
                    placeholder="you@example.com"
                  />
                </div>
                {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Password</label>
                <div className="relative">
                  <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...register('password', {
                      required: 'Password is required',
                      minLength: { value: 8, message: 'Must be at least 8 characters' },
                      pattern: { value: /(?=.*[A-Z])(?=.*[0-9])/, message: 'Must contain uppercase and number' }
                    })}
                    className="w-full pl-10 pr-12 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition"
                    placeholder="••••••••"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600">
                    {showPassword ? <HiOutlineEyeOff className="w-5 h-5" /> : <HiOutlineEye className="w-5 h-5" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-sm text-red-500">{errors.password.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full gradient-primary text-white py-2.5 rounded-xl font-semibold hover:opacity-90 transition shadow-lg shadow-primary-500/25 disabled:opacity-50 mt-4"
              >
                {isSubmitting ? 'Creating account...' : 'Create Account'}
              </button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-surface-200" /></div>
                <div className="relative flex justify-center text-sm"><span className="px-3 bg-white text-surface-500">or</span></div>
              </div>

              <button
                onClick={handleGoogleSignup}
                type="button"
                className="w-full flex items-center justify-center gap-3 border border-surface-200 py-2.5 rounded-xl font-medium text-surface-700 hover:bg-surface-50 transition"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Sign up with Google
              </button>
            </form>
          </div>

          <p className="text-center mt-6 text-surface-600">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 font-semibold hover:text-primary-700">Sign in</Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
};

export default Register;
