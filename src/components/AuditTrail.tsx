import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile, AuditLog } from '../types';
import { 
  Activity, 
  User as UserIcon, 
  Calendar, 
  Info,
  Search,
  Filter,
  Download,
  ChevronDown,
  XCircle,
  FileText,
  Folder,
  ShieldAlert,
  UserPlus,
  Trash2,
  RefreshCw,
  Tag
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface AuditTrailProps {
  profile: UserProfile;
}

export default function AuditTrail({ profile }: AuditTrailProps) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [users, setUsers] = useState<Record<string, UserProfile>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAction, setFilterAction] = useState<string>('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [logLimit, setLogLimit] = useState(50);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch users for mapping
    const unsubscribeUsers = onSnapshot(collection(db, 'users'), (snap) => {
      const usersMap: Record<string, UserProfile> = {};
      snap.docs.forEach(doc => {
        const data = doc.data() as UserProfile;
        usersMap[data.uid] = data;
      });
      setUsers(usersMap);
    });

    return () => unsubscribeUsers();
  }, []);

  useEffect(() => {
    setLoading(true);
    const logsQuery = query(
      collection(db, 'audit_logs'), 
      orderBy('timestamp', 'desc'), 
      limit(logLimit)
    );
    
    const unsubscribe = onSnapshot(logsQuery, (snap) => {
      const logsData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuditLog));
      setLogs(logsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [logLimit]);

  const filteredLogs = logs.filter(log => {
    const user = users[log.userId];
    const userName = user?.displayName || '';
    const userEmail = user?.email || '';
    
    const matchesSearch = 
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.userId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      userEmail.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesAction = filterAction === 'all' || log.action.includes(filterAction);

    return matchesSearch && matchesAction;
  });

  const getActionIcon = (action: string) => {
    if (action.includes('FILE')) return <FileText className="w-4 h-4" />;
    if (action.includes('FOLDER')) return <Folder className="w-4 h-4" />;
    if (action.includes('USER')) return <UserPlus className="w-4 h-4" />;
    if (action.includes('ROLE')) return <ShieldAlert className="w-4 h-4" />;
    if (action.includes('DELETE')) return <Trash2 className="w-4 h-4" />;
    if (action.includes('UPDATE')) return <RefreshCw className="w-4 h-4" />;
    if (action.includes('TAG')) return <Tag className="w-4 h-4" />;
    return <Activity className="w-4 h-4" />;
  };

  const getActionColor = (action: string) => {
    if (action.includes('DELETE')) return 'text-red-600 bg-red-50 border-red-100';
    if (action.includes('UPLOAD') || action.includes('CREATE')) return 'text-emerald-600 bg-emerald-50 border-emerald-100';
    if (action.includes('UPDATE')) return 'text-blue-600 bg-blue-50 border-blue-100';
    if (action.includes('SHARE')) return 'text-purple-600 bg-purple-50 border-purple-100';
    return 'text-slate-600 bg-slate-50 border-slate-100';
  };

  const exportToCSV = () => {
    const headers = ['Timestamp', 'Action', 'User Name', 'User Email', 'User ID', 'Details'];
    const rows = filteredLogs.map(log => {
      const user = users[log.userId];
      return [
        log.timestamp?.toDate ? format(log.timestamp.toDate(), 'yyyy-MM-dd HH:mm:ss') : 'N/A',
        log.action,
        user?.displayName || 'Unknown',
        user?.email || 'N/A',
        log.userId,
        JSON.stringify(log.details).replace(/"/g, '""')
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `audit_trail_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderDetails = (details: Record<string, any>) => {
    return (
      <div className="flex flex-wrap gap-2">
        {Object.entries(details).map(([key, value]) => (
          <div key={key} className="flex items-center gap-1.5 bg-slate-100 px-2 py-0.5 rounded text-[10px] font-medium text-slate-600">
            <span className="text-slate-400 capitalize">{key}:</span>
            <span className="truncate max-w-[100px]">{String(value)}</span>
          </div>
        ))}
      </div>
    );
  };

  const actionTypes = [
    { id: 'all', label: 'All Actions' },
    { id: 'FILE', label: 'File Actions' },
    { id: 'FOLDER', label: 'Folder Actions' },
    { id: 'USER', label: 'User Actions' },
    { id: 'DELETE', label: 'Deletions' },
    { id: 'UPDATE', label: 'Updates' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search by action, user, or email..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <button 
              onClick={() => setShowFilterMenu(!showFilterMenu)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-all",
                filterAction !== 'all' && "border-blue-500 text-blue-600 bg-blue-50"
              )}
            >
              <Filter className="w-4 h-4" />
              {actionTypes.find(t => t.id === filterAction)?.label || 'Filter'}
              <ChevronDown className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {showFilterMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowFilterMenu(false)} />
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 z-20 p-1"
                  >
                    {actionTypes.map((type) => (
                      <button
                        key={type.id}
                        onClick={() => {
                          setFilterAction(type.id);
                          setShowFilterMenu(false);
                        }}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                          filterAction === type.id ? "bg-blue-50 text-blue-600 font-bold" : "text-slate-600 hover:bg-slate-50"
                        )}
                      >
                        {type.label}
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <button 
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-all"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-4">Action</th>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log) => {
                const user = users[log.userId];
                return (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border",
                          getActionColor(log.action)
                        )}>
                          {getActionIcon(log.action)}
                          {log.action.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-xs flex-shrink-0">
                          {user?.displayName?.[0] || '?'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {user?.displayName || 'Unknown User'}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate font-mono">
                            {user?.email || log.userId}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm text-slate-700 font-medium">
                          {log.timestamp?.toDate ? format(log.timestamp.toDate(), 'MMM d, yyyy') : 'Just now'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {log.timestamp?.toDate ? format(log.timestamp.toDate(), 'HH:mm:ss') : ''}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {renderDetails(log.details)}
                    </td>
                  </tr>
                );
              })}
              
              {!loading && filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-20 text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Activity className="w-8 h-8 text-slate-200" />
                    </div>
                    <h3 className="text-lg font-medium text-slate-900">No logs found</h3>
                    <p className="text-slate-500">Try adjusting your search or filters.</p>
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td colSpan={4} className="px-6 py-20 text-center">
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full mx-auto"
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {logs.length >= logLimit && (
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-center">
            <button 
              onClick={() => setLogLimit(prev => prev + 50)}
              className="px-6 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-all"
            >
              Load More Logs
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
