import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, getDocFromServer } from 'firebase/firestore';
import { Toaster, toast } from 'react-hot-toast';
import { auth, db, checkFirebaseConnectivity, handleFirestoreError, OperationType } from './lib/firebase';
import { UserProfile } from './types';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import Profile from './components/Profile';
import AddService from './components/AddService';
import { motion, AnimatePresence } from 'motion/react';

type Screen = 'login' | 'register' | 'dashboard' | 'profile' | 'addService';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState<Screen>('login');
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [checkingConn, setCheckingConn] = useState(true);

  useEffect(() => {
    const runCheck = async () => {
      setCheckingConn(true);
      const connected = await checkFirebaseConnectivity();
      setIsOffline(!connected);
      setCheckingConn(false);
    };
    runCheck();
    
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        try {
          const docRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
            setScreen('dashboard');
          } else {
            setScreen('register');
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
        }
      } else {
        setProfile(null);
        setScreen('login');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const navigate = (newScreen: Screen, params?: any) => {
    if (params?.workerId) {
      setSelectedWorkerId(params.workerId);
    }
    setScreen(newScreen);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-900 font-sans">
      <Toaster position="top-center" />
      
      {isOffline && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 sticky top-0 z-50">
          <div className="max-w-md mx-auto flex items-center justify-between">
            <div className="flex items-center text-amber-800 text-xs font-medium">
              <span className="mr-2">⚠️</span>
              Connection issue. If you use an ad-blocker or VPN, please disable it.
            </div>
            <div className="flex items-center space-x-2 ml-4">
              <button 
                onClick={() => window.location.reload()}
                className="text-[10px] bg-indigo-100 hover:bg-indigo-200 text-indigo-900 px-2 py-1 rounded transition-colors whitespace-nowrap"
              >
                Retry
              </button>
              <button 
                onClick={() => window.open(window.location.href, '_blank')}
                className="text-[10px] bg-amber-200 hover:bg-amber-300 text-amber-900 px-2 py-1 rounded transition-colors whitespace-nowrap"
              >
                New Tab
              </button>
            </div>
          </div>
        </div>
      )}
      
      <main className="max-w-md mx-auto min-h-screen bg-gray-100 shadow-xl relative overflow-hidden">
        <AnimatePresence mode="wait">
          {screen === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="h-full"
            >
              <Login onNavigate={navigate} />
            </motion.div>
          )}

          {screen === 'register' && (
            <motion.div
              key="register"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="h-full"
            >
              <Register onNavigate={navigate} user={user} />
            </motion.div>
          )}

          {screen === 'dashboard' && profile && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="h-full"
            >
              <Dashboard profile={profile} onNavigate={navigate} />
            </motion.div>
          )}

          {screen === 'profile' && profile && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full"
            >
              <Profile 
                workerId={selectedWorkerId || profile.userId} 
                isOwnProfile={selectedWorkerId === profile.userId}
                currentProfile={profile}
                onBack={() => setScreen('dashboard')} 
                onProfileUpdate={(updated) => {
                  if (selectedWorkerId === profile.userId) {
                    setProfile(updated);
                  }
                }}
              />
            </motion.div>
          )}

          {screen === 'addService' && profile && (
            <motion.div
              key="addService"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full"
            >
              <AddService profile={profile} onBack={() => setScreen('dashboard')} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
