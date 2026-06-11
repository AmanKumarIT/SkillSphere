import axios from 'axios';
import { store } from '../app/store';
import { logout } from '../features/auth/authSlice';

import { supabase } from './supabaseClient';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach JWT
api.interceptors.request.use(
  async (config) => {
    // Get the latest session from Supabase directly
    const { data: { session } } = await supabase.auth.getSession();
    const adminToken = localStorage.getItem('adminToken');
    
    if (config.url?.startsWith('/admin') && adminToken) {
      config.headers.Authorization = `Bearer ${adminToken}`;
    } else if (session?.access_token) {
      config.headers.Authorization = `Bearer ${session.access_token}`;
      // Also update redux store just in case
      store.dispatch({ type: 'auth/setToken', payload: session.access_token });
    } else if (adminToken) {
      config.headers.Authorization = `Bearer ${adminToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      const adminToken = localStorage.getItem('adminToken');
      if (adminToken) {
        localStorage.removeItem('adminToken');
        window.location.href = '/admin/login';
        return Promise.reject(error);
      }

      // Try to refresh token via Supabase
      try {
        const { data: { session }, error: refreshError } = await supabase.auth.refreshSession();
        if (refreshError || !session?.access_token) throw refreshError || new Error('No session');
        
        store.dispatch({ type: 'auth/setToken', payload: session.access_token });
        originalRequest.headers.Authorization = `Bearer ${session.access_token}`;
        return api(originalRequest);
      } catch (e) {
        store.dispatch(logout());
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
