import React, { useState } from 'react';
import { createUserWithEmailAndPassword, User } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { toast } from 'react-hot-toast';
import { UserPlus, ArrowLeft } from 'lucide-react';
import { UserRole, UserProfile } from '../types';

interface RegisterProps {
  onNavigate: (screen: 'login' | 'register' | 'dashboard' | 'profile' | 'addService') => void;
  user: User | null;
}

export default function Register({ onNavigate, user }: RegisterProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('customer');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    let finalUserId = '';
    try {
      if (!user) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        finalUserId = userCredential.user.uid;
      } else {
        finalUserId = user.uid;
      }

      const userProfile: UserProfile = {
        userId: finalUserId,
        name,
        email: user?.email || email,
        phone,
        role,
        bio,
        avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`
      };

      await setDoc(doc(db, 'users', finalUserId), userProfile);
      toast.success('Registration successful!');
    } catch (error: any) {
      if (error.code?.startsWith('auth/') || error.message?.includes('auth')) {
          let message = error.message || 'Failed to register';
          if (error.code === 'auth/network-request-failed') {
            message = 'Network error. Please check your internet connection or disable ad-blockers/VPNs. If you are in AI Studio preview, try opening the app in a new tab.';
          }
          toast.error(message);
          console.error('Register Error:', error);
      } else {
          handleFirestoreError(error, OperationType.CREATE, `users/${finalUserId}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-12">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center relative">
          <button 
            onClick={() => onNavigate('login')}
            className="absolute left-0 top-1 text-gray-500 hover:text-gray-700"
          >
            <ArrowLeft size={24} />
          </button>
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 text-white mb-4 shadow-lg shadow-indigo-200">
            <UserPlus size={32} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Create Account</h1>
          <p className="mt-2 text-sm text-gray-600">Join the skill community</p>
        </div>

        <form onSubmit={handleRegister} className="mt-8 space-y-5">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Full Name</label>
              <input
                type="text"
                required
                className="mt-1 block w-full px-3 py-3 border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none transition-all"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            {!user && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email Address</label>
                  <input
                    type="email"
                    required
                    className="mt-1 block w-full px-3 py-3 border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none transition-all"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Password</label>
                  <input
                    type="password"
                    required
                    className="mt-1 block w-full px-3 py-3 border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none transition-all"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700">Phone Number</label>
              <input
                type="tel"
                className="mt-1 block w-full px-3 py-3 border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none transition-all"
                placeholder="+91 99999 99999"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">I am a...</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setRole('customer')}
                  className={`py-3 px-4 rounded-xl border text-sm font-medium transition-all ${
                    role === 'customer' 
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-600' 
                      : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => setRole('worker')}
                  className={`py-3 px-4 rounded-xl border text-sm font-medium transition-all ${
                    role === 'worker' 
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-600' 
                      : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Worker
                </button>
              </div>
            </div>
            {role === 'worker' && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Service Bio / Description</label>
                <textarea
                  className="mt-1 block w-full px-3 py-3 border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-600 focus:border-transparent outline-none transition-all resize-none"
                  placeholder="Tell customers about your skills and experience..."
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-all uppercase tracking-wider"
          >
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>
      </div>
    </div>
  );
}
