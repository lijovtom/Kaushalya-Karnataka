import React, { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { toast } from 'react-hot-toast';
import { Briefcase, UserPlus } from 'lucide-react';

interface LoginProps {
  onNavigate: (screen: 'login' | 'register' | 'dashboard' | 'profile' | 'addService') => void;
}

export default function Login({ onNavigate }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast.success('Welcome back!');
    } catch (error: any) {
      let message = error.message || 'Failed to login';
      if (error.code === 'auth/network-request-failed') {
        message = 'Network error. Please check your internet connection or disable ad-blockers/VPNs. If you are in AI Studio preview, try opening the app in a new tab.';
      }
      toast.error(message);
      console.error('Login Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-12">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-[2rem] bg-indigo-600 text-white mb-6 shadow-2xl shadow-indigo-200 rotate-6 hover:rotate-0 transition-all duration-500 group">
            <Briefcase size={48} strokeWidth={2} className="group-hover:scale-110 transition-transform" />
          </div>
          <h1 className="text-4xl font-black tracking-tight text-gray-900 mb-2">Kaushalya</h1>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-[0.2em]">Skill Showcase Karnataka</p>
          <div className="mt-4 flex justify-center space-x-1">
            <div className="w-8 h-1 bg-indigo-600 rounded-full"></div>
            <div className="w-2 h-1 bg-indigo-200 rounded-full"></div>
            <div className="w-1 h-1 bg-indigo-100 rounded-full"></div>
          </div>
        </div>

        <form onSubmit={handleLogin} className="mt-8 space-y-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email Address</label>
              <input
                id="email"
                type="email"
                required
                className="mt-1 block w-full px-3 py-3 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">Password</label>
              <input
                id="password"
                type="password"
                required
                className="mt-1 block w-full px-3 py-3 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-all uppercase tracking-wider"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="text-center mt-6">
          <button
            onClick={() => onNavigate('register')}
            className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            <UserPlus size={16} className="mr-2" />
            Don't have an account? Register
          </button>
        </div>
      </div>
    </div>
  );
}
