/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  serverTimestamp,
  collection,
  addDoc,
  query,
  where,
  onSnapshot
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { UserProfile, Folder } from './types';
import { 
  Layout, 
  Files, 
  Shield, 
  LogOut, 
  Activity, 
  User as UserIcon,
  Search,
  Bell,
  Menu,
  Pin,
  Folder as FolderIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// Components
import Dashboard from './components/Dashboard';
import FileManager from './components/FileManager';
import AuditTrail from './components/AuditTrail';
import UserManagement from './components/UserManagement';
import LandingPage from './components/LandingPage';
import Auth from './components/Auth';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'files' | 'audit' | 'users'>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [view, setView] = useState<'landing' | 'auth'>('landing');
  const [pinnedFolders, setPinnedFolders] = useState<Folder[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setPinnedFolders([]);
      return;
    }

    const q = query(
      collection(db, 'folders'),
      where('isPinned', '==', true),
      where('ownerUid', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const folders = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Folder));
      setPinnedFolders(folders);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        // Fetch or create profile
        const profileRef = doc(db, 'users', firebaseUser.uid);
        try {
          const profileSnap = await getDoc(profileRef);
          if (profileSnap.exists()) {
            setProfile(profileSnap.data() as UserProfile);
          } else {
            // Create default profile
            const isDefaultAdmin = firebaseUser.email === 'obenglouis741@gmail.com';
            const newProfile: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || 'User',
              role: isDefaultAdmin ? 'admin' : 'client',
              createdAt: serverTimestamp() as any,
            };
            await setDoc(profileRef, newProfile);
            setProfile(newProfile);
            
            // Log registration
            await addDoc(collection(db, 'audit_logs'), {
              action: 'USER_REGISTERED',
              userId: firebaseUser.uid,
              timestamp: serverTimestamp(),
              details: { email: firebaseUser.email }
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <AnimatePresence mode="wait">
        {view === 'landing' ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <LandingPage onGetStarted={() => setView('auth')} />
          </motion.div>
        ) : (
          <motion.div
            key="auth"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Auth onBack={() => setView('landing')} />
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Layout },
    { id: 'files', label: 'My Files', icon: Files },
    { id: 'audit', label: 'Audit Trail', icon: Activity, roles: ['admin', 'staff'] },
    { id: 'users', label: 'User Management', icon: UserIcon, roles: ['admin'] },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside 
        className={cn(
          "bg-white border-r border-slate-200 transition-all duration-300 flex flex-col",
          isSidebarOpen ? "w-64" : "w-20"
        )}
      >
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <Shield className="w-6 h-6 text-white" />
          </div>
          {isSidebarOpen && (
            <span className="font-bold text-slate-900 text-lg truncate">SecureFile</span>
          )}
        </div>

        {isSidebarOpen && pinnedFolders.length > 0 && (
          <div className="px-6 mt-6 mb-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
              <Pin className="w-3 h-3" />
              Pinned Folders
            </div>
            <div className="space-y-1">
              {pinnedFolders.map(folder => (
                <button
                  key={folder.id}
                  onClick={() => {
                    setActiveTab('files');
                    setCurrentFolderId(folder.id);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-all group"
                >
                  <FolderIcon className="w-4 h-4 text-amber-400" />
                  <span className="text-sm truncate">{folder.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {navItems.map((item) => {
            if (item.roles && profile && !item.roles.includes(profile.role)) return null;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
                  activeTab === item.id 
                    ? "bg-blue-50 text-blue-600 font-medium" 
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {isSidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-4 border-t border-slate-100">
          <div className={cn(
            "flex items-center gap-3 p-3 rounded-xl bg-slate-50",
            !isSidebarOpen && "justify-center"
          )}>
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
              {profile?.displayName?.[0] || 'U'}
            </div>
            {isSidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{profile?.displayName}</p>
                <p className="text-xs text-slate-500 capitalize">{profile?.role}</p>
              </div>
            )}
            {isSidebarOpen && (
              <button 
                onClick={handleLogout}
                className="text-slate-400 hover:text-red-500 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-semibold text-slate-900 capitalize">{activeTab}</h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative hidden md:block">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search files..." 
                className="pl-10 pr-4 py-2 bg-slate-100 border-transparent focus:bg-white focus:border-blue-500 rounded-lg text-sm transition-all w-64"
              />
            </div>
            <button className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'dashboard' && <Dashboard profile={profile!} onNavigate={setActiveTab} />}
              {activeTab === 'files' && (
                <FileManager 
                  profile={profile!} 
                  currentFolderId={currentFolderId}
                  onFolderChange={setCurrentFolderId}
                />
              )}
              {activeTab === 'audit' && <AuditTrail profile={profile!} />}
              {activeTab === 'users' && <UserManagement profile={profile!} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
