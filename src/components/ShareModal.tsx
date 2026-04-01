import React, { useState, useEffect } from 'react';
import { 
  X, 
  Share2, 
  Link as LinkIcon, 
  UserPlus, 
  Globe, 
  Lock,
  Copy,
  Check,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  doc, 
  updateDoc, 
  collection, 
  getDocs, 
  addDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { FileMetadata, UserProfile, UserRole } from '../types';
import { cn } from '../lib/utils';

interface ShareModalProps {
  items: { id: string; type: 'files' | 'folders'; name: string; isPublic?: boolean; access: { uids: string[]; roles: UserRole[] } }[];
  profile: UserProfile;
  onClose: () => void;
}

export default function ShareModal({ items, profile, onClose }: ShareModalProps) {
  const isBulk = items.length > 1;
  const firstItem = items[0];

  const [isPublic, setIsPublic] = useState(firstItem.isPublic || false);
  const [sharedUids, setSharedUids] = useState<string[]>(firstItem.access.uids || []);
  const [sharedRoles, setSharedRoles] = useState<UserRole[]>(firstItem.access.roles || []);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      const snap = await getDocs(collection(db, 'users'));
      const users = snap.docs.map(doc => doc.data() as UserProfile);
      setAllUsers(users.filter(u => u.uid !== profile.uid));
    };
    fetchUsers();
  }, [profile.uid]);

  const handleTogglePublic = async () => {
    setLoading(true);
    try {
      const newIsPublic = !isPublic;
      const promises = items.map(item => 
        updateDoc(doc(db, item.type, item.id), { isPublic: newIsPublic })
      );
      await Promise.all(promises);
      setIsPublic(newIsPublic);
      
      await addDoc(collection(db, 'audit_logs'), {
        action: isBulk ? 'BULK_SHARE_TOGGLE_PUBLIC' : 'ITEM_SHARE_TOGGLE_PUBLIC',
        userId: profile.uid,
        timestamp: serverTimestamp(),
        details: { count: items.length, isPublic: newIsPublic }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'items');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (uid: string) => {
    if (sharedUids.includes(uid)) return;
    const newUids = [...sharedUids, uid];
    setLoading(true);
    try {
      const promises = items.map(item => 
        updateDoc(doc(db, item.type, item.id), { 'access.uids': newUids })
      );
      await Promise.all(promises);
      setSharedUids(newUids);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'items');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveUser = async (uid: string) => {
    const newUids = sharedUids.filter(id => id !== uid);
    setLoading(true);
    try {
      const promises = items.map(item => 
        updateDoc(doc(db, item.type, item.id), { 'access.uids': newUids })
      );
      await Promise.all(promises);
      setSharedUids(newUids);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'items');
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
    const shareUrl = `${window.location.origin}/share/${firstItem.id}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredUsers = allUsers.filter(u => 
    u.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">{isBulk ? `Share ${items.length} items` : 'Share Item'}</h3>
              <p className="text-xs text-slate-500 truncate max-w-[200px]">{isBulk ? 'Bulk sharing settings' : firstItem.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Public Access */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">General Access</h4>
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
              <div className="flex items-center gap-3">
                {isPublic ? (
                  <Globe className="w-5 h-5 text-emerald-500" />
                ) : (
                  <Lock className="w-5 h-5 text-slate-400" />
                )}
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {isPublic ? 'Anyone with the link' : 'Restricted'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {isPublic ? 'Anyone on the internet can view' : 'Only people added can access'}
                  </p>
                </div>
              </div>
              <button 
                onClick={handleTogglePublic}
                disabled={loading}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
                  isPublic 
                    ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200" 
                    : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                )}
              >
                {isPublic ? 'Make Private' : 'Make Public'}
              </button>
            </div>
            
            {isPublic && !isBulk && (
              <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg border border-blue-100">
                <LinkIcon className="w-4 h-4 text-blue-600 ml-2" />
                <input 
                  type="text" 
                  readOnly 
                  value={`${window.location.origin}/share/${firstItem.id}`}
                  className="flex-1 bg-transparent border-none text-xs text-blue-700 focus:ring-0"
                />
                <button 
                  onClick={copyLink}
                  className="p-2 hover:bg-blue-100 rounded-md text-blue-600 transition-colors"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}
          </div>

          {/* User Access */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">People with access</h4>
            <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
              {sharedUids.map(uid => {
                const user = allUsers.find(u => u.uid === uid);
                return (
                  <div key={uid} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
                        {user?.displayName?.[0] || 'U'}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{user?.displayName || 'Unknown User'}</p>
                        <p className="text-xs text-slate-500">{user?.email}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleRemoveUser(uid)}
                      className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
              {sharedUids.length === 0 && (
                <p className="text-xs text-slate-400 italic text-center py-4">No specific users added yet.</p>
              )}
            </div>

            <div className="relative">
              <UserPlus className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Add people by name or email..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 transition-all"
              />
              
              {searchQuery && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-10 max-h-[150px] overflow-y-auto">
                  {filteredUsers.map(user => (
                    <button
                      key={user.uid}
                      onClick={() => { handleAddUser(user.uid); setSearchQuery(''); }}
                      className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 transition-colors text-left"
                    >
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
                        {user.displayName[0]}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{user.displayName}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button 
            onClick={onClose}
            className="px-6 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all"
          >
            Done
          </button>
        </div>
      </motion.div>
    </div>
  );
}
