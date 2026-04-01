import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot, where } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile, FileMetadata, AuditLog, Task } from '../types';
import { 
  Files, 
  Clock, 
  HardDrive, 
  Users, 
  ArrowUpRight,
  Activity,
  CheckCircle2,
  FileText,
  FolderOpen,
  UserPlus,
  Trash2,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import FileIcon from './FileIcon';
import { cn } from '../lib/utils';

interface DashboardProps {
  profile: UserProfile;
  onNavigate?: (view: any) => void;
}

export default function Dashboard({ profile, onNavigate }: DashboardProps) {
  const [stats, setStats] = useState({
    totalFiles: 0,
    totalStorage: 0,
    totalUsers: 0,
    recentFiles: [] as FileMetadata[],
    recentLogs: [] as AuditLog[],
    pendingTasks: [] as Task[]
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Real-time total files and storage
    const unsubscribeFilesCount = onSnapshot(collection(db, 'files'), (snap) => {
      let storage = 0;
      snap.forEach(doc => storage += doc.data().size || 0);
      setStats(prev => ({
        ...prev,
        totalFiles: snap.size,
        totalStorage: storage
      }));
    });

    // Real-time total users
    const unsubscribeUsersCount = onSnapshot(collection(db, 'users'), (snap) => {
      setStats(prev => ({ ...prev, totalUsers: snap.size }));
    });

    // Real-time recent files
    const filesQuery = query(collection(db, 'files'), orderBy('createdAt', 'desc'), limit(5));
    const unsubscribeRecentFiles = onSnapshot(filesQuery, (snap) => {
      const files = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as FileMetadata));
      setStats(prev => ({ ...prev, recentFiles: files }));
    });

    // Real-time recent logs
    const logsQuery = query(collection(db, 'audit_logs'), orderBy('timestamp', 'desc'), limit(8));
    const unsubscribeLogs = onSnapshot(logsQuery, (snap) => {
      const logs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuditLog));
      setStats(prev => ({ ...prev, recentLogs: logs }));
      setIsLoading(false);
    });

    // Real-time pending tasks for current user
    const tasksQuery = query(
      collection(db, 'tasks'), 
      where('assignedToUid', '==', profile.uid),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
    const unsubscribeTasks = onSnapshot(tasksQuery, (snap) => {
      const tasks = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      setStats(prev => ({ ...prev, pendingTasks: tasks }));
    });

    return () => {
      unsubscribeFilesCount();
      unsubscribeUsersCount();
      unsubscribeRecentFiles();
      unsubscribeLogs();
      unsubscribeTasks();
    };
  }, [profile.uid]);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getLogIcon = (action: string) => {
    if (action.includes('FILE')) return FileText;
    if (action.includes('FOLDER')) return FolderOpen;
    if (action.includes('USER')) return UserPlus;
    if (action.includes('DELETE')) return Trash2;
    return Activity;
  };

  const getLogColor = (action: string) => {
    if (action.includes('DELETE')) return 'text-red-500 bg-red-50';
    if (action.includes('UPLOAD') || action.includes('CREATE')) return 'text-emerald-500 bg-emerald-50';
    if (action.includes('UPDATE')) return 'text-blue-500 bg-blue-50';
    return 'text-slate-500 bg-slate-50';
  };

  const cards = [
    { label: 'Total Files', value: stats.totalFiles, icon: Files, color: 'bg-blue-600', shadow: 'shadow-blue-100' },
    { label: 'Storage Used', value: formatSize(stats.totalStorage), icon: HardDrive, color: 'bg-purple-600', shadow: 'shadow-purple-100' },
    { label: 'Active Users', value: stats.totalUsers, icon: Users, color: 'bg-emerald-600', shadow: 'shadow-emerald-100' },
    { label: 'System Status', value: 'Healthy', icon: Activity, color: 'bg-orange-500', shadow: 'shadow-orange-100' },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {profile.displayName}</h1>
          <p className="text-slate-500 text-sm">Here's what's happening in your workspace today.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-slate-400 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
          <RefreshCw className={cn("w-3 h-3", isLoading && "animate-spin")} />
          REAL-TIME UPDATES ENABLED
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-5 hover:shadow-md transition-all"
          >
            <div className={cn(card.color, "p-3.5 rounded-2xl text-white shadow-lg", card.shadow)}>
              <card.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{card.label}</p>
              <p className="text-2xl font-bold text-slate-900">{card.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Files */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
                <Files className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-slate-900">Recent Files</h3>
            </div>
            <button 
              onClick={() => onNavigate?.('files')}
              className="text-blue-600 text-xs font-bold hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
            >
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 divide-y divide-slate-50">
            <AnimatePresence mode="popLayout">
              {stats.recentFiles.length > 0 ? stats.recentFiles.map((file) => (
                <motion.div 
                  key={file.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-4 flex items-center gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                  onClick={() => onNavigate?.('files')}
                >
                  <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center p-2 border border-slate-100">
                    <FileIcon type={file.type} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{file.name}</p>
                    <p className="text-[10px] font-medium text-slate-400 uppercase tracking-tight">
                      {formatSize(file.size)} • {file.createdAt?.toDate ? format(file.createdAt.toDate(), 'MMM d, yyyy') : 'Just now'}
                    </p>
                  </div>
                </motion.div>
              )) : (
                <div className="p-12 text-center">
                  <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mx-auto mb-3">
                    <Files className="w-6 h-6" />
                  </div>
                  <p className="text-sm text-slate-400 italic">No files uploaded yet.</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Pending Tasks */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-slate-900">My Tasks</h3>
            </div>
            <button 
              onClick={() => onNavigate?.('tasks')}
              className="text-emerald-600 text-xs font-bold hover:bg-emerald-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
            >
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 divide-y divide-slate-50">
            <AnimatePresence mode="popLayout">
              {stats.pendingTasks.length > 0 ? stats.pendingTasks.map((task) => (
                <motion.div 
                  key={task.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-4 flex items-start gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                  onClick={() => onNavigate?.('tasks')}
                >
                  <div className="w-8 h-8 mt-0.5 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600 flex-shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{task.title}</p>
                    <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mt-1">
                      {task.createdAt?.toDate ? format(task.createdAt.toDate(), 'MMM d') : 'Just now'}
                    </p>
                  </div>
                </motion.div>
              )) : (
                <div className="p-12 text-center">
                  <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mx-auto mb-3">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <p className="text-sm text-slate-400 italic">No pending tasks.</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center text-slate-600">
                <Activity className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-slate-900">System Activity</h3>
            </div>
            <button 
              onClick={() => onNavigate?.('audit')}
              className="text-slate-600 text-xs font-bold hover:bg-slate-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
            >
              Logs <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 divide-y divide-slate-50">
            <AnimatePresence mode="popLayout">
              {stats.recentLogs.length > 0 ? stats.recentLogs.map((log) => {
                const Icon = getLogIcon(log.action);
                const colorClass = getLogColor(log.action);
                return (
                  <motion.div 
                    key={log.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="p-4 flex items-start gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0", colorClass)}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-900 font-medium truncate">
                        {log.action.replace(/_/g, ' ')}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-1">
                        {log.timestamp?.toDate ? format(log.timestamp.toDate(), 'HH:mm • MMM d') : 'Just now'}
                      </p>
                    </div>
                  </motion.div>
                );
              }) : (
                <div className="p-12 text-center">
                  <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mx-auto mb-3">
                    <Activity className="w-6 h-6" />
                  </div>
                  <p className="text-sm text-slate-400 italic">No recent activity.</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
