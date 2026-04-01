import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy 
} from 'firebase/firestore';
import { db } from '../firebase';
import { Folder } from '../types';
import { 
  X, 
  Folder as FolderIcon, 
  ChevronRight, 
  Search,
  ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface MoveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMove: (targetFolderId: string | null) => void;
  itemsCount: number;
  currentFolderId: string | null;
  movingFolderIds: string[];
}

export default function MoveModal({ 
  isOpen, 
  onClose, 
  onMove, 
  itemsCount,
  currentFolderId,
  movingFolderIds
}: MoveModalProps) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [navigationStack, setNavigationStack] = useState<{ id: string | null; name: string }[]>([
    { id: null, name: 'Root' }
  ]);
  const [searchQuery, setSearchQuery] = useState('');

  const activeFolder = navigationStack[navigationStack.length - 1];

  useEffect(() => {
    if (!isOpen) return;

    const q = query(
      collection(db, 'folders'),
      where('parentId', '==', activeFolder.id),
      orderBy('name', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const foldersData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Folder));
      setFolders(foldersData);
    });

    return () => unsubscribe();
  }, [isOpen, activeFolder.id]);

  const navigateTo = (folder: Folder) => {
    setNavigationStack(prev => [...prev, { id: folder.id, name: folder.name }]);
  };

  const navigateBack = () => {
    if (navigationStack.length > 1) {
      setNavigationStack(prev => prev.slice(0, -1));
    }
  };

  const filteredFolders = folders.filter(f => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
    !movingFolderIds.includes(f.id)
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[80vh]"
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Move {itemsCount} {itemsCount === 1 ? 'item' : 'items'}</h2>
            <p className="text-sm text-slate-500">Select destination folder</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search folders..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-1">
            {navigationStack.map((item, index) => (
              <React.Fragment key={item.id || 'root'}>
                {index > 0 && <ChevronRight className="w-3 h-3 text-slate-300 flex-shrink-0" />}
                <button
                  onClick={() => setNavigationStack(navigationStack.slice(0, index + 1))}
                  className={cn(
                    "text-xs font-medium whitespace-nowrap px-2 py-1 rounded-md transition-colors",
                    index === navigationStack.length - 1 
                      ? "bg-blue-50 text-blue-600" 
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  {item.name}
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 min-h-[300px]">
          {navigationStack.length > 1 && (
            <button
              onClick={navigateBack}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-500 hover:bg-slate-50 transition-all text-sm font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to {navigationStack[navigationStack.length - 2].name}
            </button>
          )}

          {filteredFolders.length > 0 ? (
            <div className="space-y-1">
              {filteredFolders.map(folder => (
                <button
                  key={folder.id}
                  onClick={() => navigateTo(folder)}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl hover:bg-slate-50 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center text-amber-500">
                      <FolderIcon className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-slate-900">{folder.name}</p>
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Folder</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-400 transition-colors" />
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <FolderIcon className="w-12 h-12 mb-3 opacity-20" />
              <p className="text-sm italic">No subfolders here</p>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-slate-500 font-medium">Destination:</p>
            <p className="text-sm font-bold text-slate-900 truncate">{activeFolder.name}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => onMove(activeFolder.id)}
              disabled={activeFolder.id === currentFolderId}
              className={cn(
                "px-6 py-2 rounded-xl text-sm font-bold transition-all shadow-lg",
                activeFolder.id === currentFolderId
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                  : "bg-blue-600 text-white hover:bg-blue-700 shadow-blue-100"
              )}
            >
              Move Here
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
