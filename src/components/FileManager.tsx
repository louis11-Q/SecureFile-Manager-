import React, { useEffect, useState } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  orderBy,
  updateDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UserProfile, FileMetadata, Folder, UserRole } from '../types';
import { 
  File as FileDefault, 
  Folder as FolderLucide, 
  Plus, 
  MoreVertical, 
  Trash2, 
  Download, 
  Search,
  ChevronRight,
  Upload,
  Grid,
  List as ListIcon,
  Filter,
  Share2,
  Eye,
  User as UserIcon,
  Calendar,
  Hash,
  ChevronDown,
  ChevronUp,
  XCircle,
  Tag as TagIcon,
  Globe,
  Lock,
  CheckCircle2,
  Pin,
  PinOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { cn } from '../lib/utils';
import ShareModal from './ShareModal';
import FilePreview from './FilePreview';
import FileIcon from './FileIcon';
import FolderIcon from './FolderIcon';
import CreateFolderModal from './CreateFolderModal';
import ManageTagsModal from './ManageTagsModal';
import { getDoc } from 'firebase/firestore';

interface FileManagerProps {
  profile: UserProfile;
  currentFolderId?: string | null;
  onFolderChange?: (id: string | null) => void;
}

export default function FileManager({ profile, currentFolderId: propFolderId, onFolderChange }: FileManagerProps) {
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [internalFolderId, setInternalFolderId] = useState<string | null>(null);
  
  const currentFolderId = propFolderId !== undefined ? propFolderId : internalFolderId;
  const setCurrentFolderId = (id: string | null) => {
    if (onFolderChange) {
      onFolderChange(id);
    } else {
      setInternalFolderId(id);
    }
  };

  const [currentFolder, setCurrentFolder] = useState<Folder | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isUploading, setIsUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sharingItems, setSharingItems] = useState<{ id: string; type: 'files' | 'folders'; name: string; isPublic?: boolean; access: { uids: string[]; roles: UserRole[] } }[] | null>(null);
  const [previewingFile, setPreviewingFile] = useState<FileMetadata | null>(null);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [taggingItems, setTaggingItems] = useState<{ ids: string[]; types: ('files' | 'folders')[]; tags: string[] } | null>(null);
  const [pendingUpload, setPendingUpload] = useState<File | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'owned' | 'shared'>('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  
  // Advanced Filter States
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [minSize, setMinSize] = useState<string>('');
  const [maxSize, setMaxSize] = useState<string>('');
  const [tagSearch, setTagSearch] = useState<string>('');
  const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
  const [previewFiles, setPreviewFiles] = useState<FileMetadata[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [selectedItems, setSelectedItems] = useState<{ id: string; type: 'file' | 'folder' }[]>([]);

  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    // Real-time folders
    const foldersQuery = query(
      collection(db, 'folders'),
      where('parentId', '==', currentFolderId),
      orderBy('createdAt', 'desc')
    );
    const unsubscribeFolders = onSnapshot(foldersQuery, (snap) => {
      const foldersData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Folder));
      setFolders(foldersData);
    });

    // Real-time files
    const filesQuery = query(
      collection(db, 'files'),
      where('folderId', '==', currentFolderId),
      orderBy('createdAt', 'desc')
    );
    const unsubscribeFiles = onSnapshot(filesQuery, (snap) => {
      const filesData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as FileMetadata));
      setFiles(filesData);
    });

    // Fetch current folder metadata
    if (currentFolderId) {
      getDoc(doc(db, 'folders', currentFolderId)).then(snap => {
        if (snap.exists()) {
          setCurrentFolder({ id: snap.id, ...snap.data() } as Folder);
        }
      });
    } else {
      setCurrentFolder(null);
    }

    return () => {
      unsubscribeFolders();
      unsubscribeFiles();
    };
  }, [currentFolderId]);

  useEffect(() => {
    if (!selectedFolder) {
      setPreviewFiles([]);
      return;
    }

    setLoadingPreview(true);
    const q = query(
      collection(db, 'files'),
      where('folderId', '==', selectedFolder.id),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const filesData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as FileMetadata));
      setPreviewFiles(filesData);
      setLoadingPreview(false);
    }, (error) => {
      console.error("Error fetching preview files:", error);
      setLoadingPreview(false);
    });

    return () => unsubscribe();
  }, [selectedFolder?.id]);

  const toggleSelection = (id: string, type: 'file' | 'folder', e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedItems(prev => {
      const exists = prev.find(item => item.id === id);
      if (exists) {
        return prev.filter(item => item.id !== id);
      } else {
        return [...prev, { id, type }];
      }
    });
  };

  const selectAll = () => {
    const allItems: { id: string; type: 'file' | 'folder' }[] = [
      ...filteredFolders.map(f => ({ id: f.id, type: 'folder' as const })),
      ...filteredFiles.map(f => ({ id: f.id, type: 'file' as const }))
    ];
    setSelectedItems(allItems);
  };

  const clearSelection = () => setSelectedItems([]);

  const bulkDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${selectedItems.length} items?`)) return;
    
    try {
      const promises = selectedItems.map(item => 
        deleteDoc(doc(db, item.type === 'file' ? 'files' : 'folders', item.id))
      );
      await Promise.all(promises);
      
      // Log bulk action
      await addDoc(collection(db, 'audit_logs'), {
        action: 'BULK_DELETE',
        userId: profile.uid,
        timestamp: serverTimestamp(),
        details: { count: selectedItems.length, items: selectedItems }
      });
      
      clearSelection();
    } catch (error) {
      console.error("Bulk delete error:", error);
    }
  };

  const bulkTag = () => {
    if (selectedItems.length === 0) return;
    setTaggingItems({ 
      ids: selectedItems.map(i => i.id), 
      types: selectedItems.map(i => i.type === 'file' ? 'files' : 'folders'), 
      tags: [] 
    });
  };

  const bulkShare = () => {
    if (selectedItems.length === 0) return;
    const itemsToShare = selectedItems.map(item => {
      const data = item.type === 'file' 
        ? files.find(f => f.id === item.id) 
        : folders.find(f => f.id === item.id);
      
      return {
        id: item.id,
        type: item.type === 'file' ? 'files' as const : 'folders' as const,
        name: data?.name || 'Unknown',
        isPublic: (data as any)?.isPublic,
        access: (data as any)?.access || { uids: [], roles: [] }
      };
    });
    setSharingItems(itemsToShare);
  };

  const togglePin = async (folderId: string, isPinned: boolean) => {
    try {
      await updateDoc(doc(db, 'folders', folderId), {
        isPinned: !isPinned
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `folders/${folderId}`);
    }
  };

  const uploadFile = async (file: File) => {
    setIsUploading(true);
    try {
      // In a real app, we'd upload to Firebase Storage
      // Here we simulate it by storing metadata and a placeholder URL
      const fileData: Partial<FileMetadata> = {
        name: file.name,
        type: file.type,
        size: file.size,
        uploaderUid: profile.uid,
        folderId: currentFolderId,
        createdAt: serverTimestamp() as any,
        access: {
          roles: ['admin', 'staff'],
          uids: [profile.uid]
        },
        url: `https://picsum.photos/seed/${Math.random()}/800/600` // Simulated URL
      };

      await addDoc(collection(db, 'files'), fileData);

      // Log action
      await addDoc(collection(db, 'audit_logs'), {
        action: 'FILE_UPLOAD',
        userId: profile.uid,
        timestamp: serverTimestamp(),
        details: { fileName: file.name, size: file.size, folderId: currentFolderId }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'files');
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setPendingUpload(file);
    // Reset input value to allow re-uploading the same file
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) setPendingUpload(file);
  };

  const createFolder = async (name: string, tags: string[], isPublic: boolean) => {
    try {
      const folderData: Partial<Folder> = {
        name,
        parentId: currentFolderId,
        ownerUid: profile.uid,
        createdAt: serverTimestamp() as any,
        access: {
          roles: ['admin', 'staff'],
          uids: [profile.uid]
        },
        tags,
        isPublic
      };
      await addDoc(collection(db, 'folders'), folderData);
      
      // Log action
      await addDoc(collection(db, 'audit_logs'), {
        action: 'FOLDER_CREATE',
        userId: profile.uid,
        timestamp: serverTimestamp(),
        details: { folderName: name }
      });
      setIsCreatingFolder(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'folders');
    }
  };

  const deleteItem = async (id: string, type: 'file' | 'folder') => {
    if (!confirm(`Are you sure you want to delete this ${type}?`)) return;

    try {
      await deleteDoc(doc(db, type === 'file' ? 'files' : 'folders', id));
      
      // Log action
      await addDoc(collection(db, 'audit_logs'), {
        action: `${type.toUpperCase()}_DELETE`,
        userId: profile.uid,
        timestamp: serverTimestamp(),
        details: { itemId: id }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${type}s/${id}`);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const filteredFiles = files.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = 
      filterType === 'all' || 
      (filterType === 'owned' && f.uploaderUid === profile.uid) ||
      (filterType === 'shared' && f.uploaderUid !== profile.uid);
    
    // Advanced Filters
    const fileDate = f.createdAt?.toDate ? f.createdAt.toDate() : new Date();
    const matchesStartDate = !startDate || isAfter(fileDate, startOfDay(new Date(startDate)));
    const matchesEndDate = !endDate || isBefore(fileDate, endOfDay(new Date(endDate)));
    
    const matchesMinSize = !minSize || f.size >= parseInt(minSize) * 1024; // KB to Bytes
    const matchesMaxSize = !maxSize || f.size <= parseInt(maxSize) * 1024;
    
    const matchesTags = !tagSearch || (f.tags?.some(t => t.toLowerCase().includes(tagSearch.toLowerCase())) ?? false);

    return matchesSearch && matchesFilter && matchesStartDate && matchesEndDate && matchesMinSize && matchesMaxSize && matchesTags;
  });

  const filteredFolders = folders.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = 
      filterType === 'all' || 
      (filterType === 'owned' && f.ownerUid === profile.uid) ||
      (filterType === 'shared' && f.ownerUid !== profile.uid);
    
    // Advanced Filters
    const folderDate = f.createdAt?.toDate ? f.createdAt.toDate() : new Date();
    const matchesStartDate = !startDate || isAfter(folderDate, startOfDay(new Date(startDate)));
    const matchesEndDate = !endDate || isBefore(folderDate, endOfDay(new Date(endDate)));
    
    // Folders don't have size in this model, so we skip size check for folders
    const matchesTags = !tagSearch || (f.tags?.some(t => t.toLowerCase().includes(tagSearch.toLowerCase())) ?? false);

    return matchesSearch && matchesFilter && matchesStartDate && matchesEndDate && matchesTags;
  });

  const clearFilters = () => {
    setSearchQuery('');
    setFilterType('all');
    setStartDate('');
    setEndDate('');
    setMinSize('');
    setMaxSize('');
    setTagSearch('');
  };

  return (
    <div 
      className="space-y-6 relative min-h-[400px]"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <AnimatePresence>
        {isDragging && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-blue-600/10 border-2 border-dashed border-blue-600 rounded-2xl flex items-center justify-center backdrop-blur-[2px]"
          >
            <div className="bg-white p-8 rounded-2xl shadow-2xl text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Upload className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Drop to Upload</h3>
              <p className="text-slate-500">Release your files to start uploading to this folder.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <button 
            onClick={() => setCurrentFolderId(null)}
            className={cn("hover:text-blue-600 transition-colors", !currentFolderId && "text-blue-600 font-bold")}
          >
            Root
          </button>
          {currentFolder && (
            <>
              <ChevronRight className="w-4 h-4" />
              <button 
                onClick={() => setCurrentFolderId(currentFolder.parentId)}
                className="hover:text-blue-600 transition-colors"
              >
                ..
              </button>
              <ChevronRight className="w-4 h-4" />
              <span className="text-slate-900 font-bold">{currentFolder.name}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-white border border-slate-200 rounded-lg p-1">
            <button 
              onClick={() => setViewMode('grid')}
              className={cn("p-1.5 rounded-md transition-all", viewMode === 'grid' ? "bg-slate-100 text-blue-600" : "text-slate-400")}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={cn("p-1.5 rounded-md transition-all", viewMode === 'list' ? "bg-slate-100 text-blue-600" : "text-slate-400")}
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
          
          <button 
            onClick={() => setIsCreatingFolder(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-all"
          >
            <Plus className="w-4 h-4" />
            New Folder
          </button>

          <label className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all cursor-pointer shadow-lg shadow-blue-100">
            <Upload className="w-4 h-4" />
            Upload
            <input type="file" className="hidden" onChange={handleUpload} disabled={isUploading} />
          </label>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="space-y-4">
        <div className="flex items-center gap-4 relative">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder={filterType === 'all' ? "Search in this folder..." : `Search ${filterType} items...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={cn(
                "flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 transition-all",
                (startDate || endDate || minSize || maxSize || tagSearch) && "border-blue-500 text-blue-600 bg-blue-50"
              )}
            >
              <Filter className="w-4 h-4" />
              Advanced
              {showAdvancedFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button 
                onClick={() => setShowFilterMenu(!showFilterMenu)}
                className={cn(
                  "p-2 bg-white border border-slate-200 rounded-xl text-slate-500 hover:bg-slate-50 transition-all",
                  filterType !== 'all' && "border-blue-500 text-blue-600 bg-blue-50"
                )}
              >
                <UserIcon className="w-5 h-5" />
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
                      {[
                        { id: 'all', label: 'All Items', icon: Grid },
                        { id: 'owned', label: 'Owned by me', icon: UserIcon },
                        { id: 'shared', label: 'Shared with me', icon: Share2 }
                      ].map((item) => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setFilterType(item.id as any);
                            setShowFilterMenu(false);
                          }}
                          className={cn(
                            "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                            filterType === item.id ? "bg-blue-50 text-blue-600 font-bold" : "text-slate-600 hover:bg-slate-50"
                          )}
                        >
                          <item.icon className="w-4 h-4" />
                          {item.label}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {showAdvancedFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                    <Calendar className="w-3 h-3" /> Date Range
                  </label>
                  <div className="flex items-center gap-2">
                    <input 
                      type="date" 
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <span className="text-slate-400">to</span>
                    <input 
                      type="date" 
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                    <Hash className="w-3 h-3" /> Size Range (KB)
                  </label>
                  <div className="flex items-center gap-2">
                    <input 
                      type="number" 
                      placeholder="Min"
                      value={minSize}
                      onChange={(e) => setMinSize(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <span className="text-slate-400">-</span>
                    <input 
                      type="number" 
                      placeholder="Max"
                      value={maxSize}
                      onChange={(e) => setMaxSize(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                    <TagIcon className="w-3 h-3" /> Tags
                  </label>
                  <div className="relative">
                    <input 
                      type="text" 
                      placeholder="Search by tags..."
                      value={tagSearch}
                      onChange={(e) => setTagSearch(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div className="md:col-span-3 flex justify-end">
                  <button 
                    onClick={clearFilters}
                    className="flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-600 transition-colors"
                  >
                    <XCircle className="w-4 h-4" />
                    Clear All Filters
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* File/Folder Grid */}
      <div className="flex gap-6">
        <div className={cn("flex-1 transition-all duration-300", selectedFolder && "mr-80")}>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              <AnimatePresence>
                {filteredFolders.map((folder) => (
                  <motion.div
                    key={folder.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    onClick={() => setSelectedFolder(selectedFolder?.id === folder.id ? null : folder)}
                    onDoubleClick={() => {
                      setCurrentFolderId(folder.id);
                      setSelectedFolder(null);
                    }}
                    className={cn(
                      "group relative bg-white p-4 rounded-2xl border transition-all cursor-pointer text-center",
                      selectedFolder?.id === folder.id ? "border-blue-500 ring-2 ring-blue-500/20 shadow-lg" : "border-slate-100 hover:border-blue-200 hover:shadow-md",
                      selectedItems.some(i => i.id === folder.id) && "ring-2 ring-blue-500 border-blue-500 bg-blue-50/30"
                    )}
                  >
                    <div 
                      className="absolute top-2 left-2 z-10"
                      onClick={(e) => toggleSelection(folder.id, 'folder', e)}
                    >
                      <div className={cn(
                        "w-5 h-5 rounded-md border-2 transition-all flex items-center justify-center",
                        selectedItems.some(i => i.id === folder.id) 
                          ? "bg-blue-600 border-blue-600 text-white" 
                          : "bg-white border-slate-200 opacity-0 group-hover:opacity-100"
                      )}>
                        {selectedItems.some(i => i.id === folder.id) && <CheckCircle2 className="w-3 h-3" />}
                      </div>
                    </div>

                    <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center text-amber-500 mx-auto mb-3 group-hover:scale-110 transition-transform relative">
                  <FolderIcon folder={folder} showBadges={false} />
                  {folder.ownerUid !== profile.uid && (
                    <div className="absolute -top-1 -right-1 bg-blue-500 text-white rounded-full p-0.5 shadow-sm" title="Shared with me">
                      <Share2 className="w-2.5 h-2.5" />
                    </div>
                  )}
                </div>
                <p className="text-sm font-medium text-slate-900 truncate">{folder.name}</p>
                {folder.tags && folder.tags.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1 mt-1">
                    {folder.tags.slice(0, 2).map(tag => (
                      <span key={tag} className="text-[8px] bg-amber-100 text-amber-700 px-1 py-0.5 rounded-full font-bold">
                        {tag}
                      </span>
                    ))}
                    {folder.tags.length > 2 && <span className="text-[8px] text-slate-400">+{folder.tags.length - 2}</span>}
                  </div>
                )}
                <button 
                  onClick={(e) => { e.stopPropagation(); togglePin(folder.id, !!folder.isPinned); }}
                  className={cn(
                    "absolute top-2 right-10 p-1.5 transition-all",
                    folder.isPinned ? "text-blue-600 opacity-100" : "text-slate-400 hover:text-blue-500 opacity-0 group-hover:opacity-100"
                  )}
                  title={folder.isPinned ? "Unpin folder" : "Pin folder"}
                >
                  {folder.isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); deleteItem(folder.id, 'folder'); }}
                  className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); setTaggingItems({ ids: [folder.id], types: ['folders'], tags: folder.tags || [] }); }}
                  className="absolute top-2 left-2 p-1.5 text-slate-400 hover:text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <TagIcon className="w-4 h-4" />
                </button>
              </motion.div>
            ))}

            {filteredFiles.map((file) => (
              <motion.div
                key={file.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className={cn(
                  "group relative bg-white p-4 rounded-2xl border border-slate-100 hover:border-blue-200 hover:shadow-md transition-all text-center",
                  selectedItems.some(i => i.id === file.id) && "ring-2 ring-blue-500 border-blue-500 bg-blue-50/30"
                )}
              >
                <div 
                  className="absolute top-2 left-2 z-10"
                  onClick={(e) => toggleSelection(file.id, 'file', e)}
                >
                  <div className={cn(
                    "w-5 h-5 rounded-md border-2 transition-all flex items-center justify-center",
                    selectedItems.some(i => i.id === file.id) 
                      ? "bg-blue-600 border-blue-600 text-white" 
                      : "bg-white border-slate-200 opacity-0 group-hover:opacity-100"
                  )}>
                    {selectedItems.some(i => i.id === file.id) && <CheckCircle2 className="w-3 h-3" />}
                  </div>
                </div>

                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform p-2.5 relative">
                  <FileIcon type={file.type} />
                  {file.uploaderUid !== profile.uid && (
                    <div className="absolute -top-1 -right-1 bg-blue-500 text-white rounded-full p-0.5 shadow-sm" title="Shared with me">
                      <Share2 className="w-2.5 h-2.5" />
                    </div>
                  )}
                </div>
                <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                <p className="text-xs text-slate-400 mt-1">{formatSize(file.size)}</p>
                {file.tags && file.tags.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1 mt-1">
                    {file.tags.slice(0, 2).map(tag => (
                      <span key={tag} className="text-[8px] bg-blue-100 text-blue-700 px-1 py-0.5 rounded-full font-bold">
                        {tag}
                      </span>
                    ))}
                    {file.tags.length > 2 && <span className="text-[8px] text-slate-400">+{file.tags.length - 2}</span>}
                  </div>
                )}
                
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => setPreviewingFile(file)}
                    className="p-1.5 text-slate-400 hover:text-blue-500"
                    title="Preview"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => setSharingItems([{ 
                      id: file.id, 
                      type: 'files', 
                      name: file.name, 
                      isPublic: file.isPublic, 
                      access: file.access 
                    }])}
                    className="p-1.5 text-slate-400 hover:text-blue-500"
                    title="Share"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <a 
                    href={file.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-1.5 text-slate-400 hover:text-blue-500"
                    title="Download"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                  <button 
                    onClick={() => setTaggingItems({ ids: [file.id], types: ['files'], tags: file.tags || [] })}
                    className="p-1.5 text-slate-400 hover:text-blue-500"
                    title="Manage Tags"
                  >
                    <TagIcon className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => deleteItem(file.id, 'file')}
                    className="p-1.5 text-slate-400 hover:text-red-500"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {filteredFiles.length === 0 && filteredFolders.length === 0 && (
            <div className="col-span-full py-20 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Upload className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900">No items found</h3>
              <p className="text-slate-500">Upload a file or create a folder to get started.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-4 w-10">
                  <button 
                    onClick={selectedItems.length > 0 ? clearSelection : selectAll}
                    className="w-5 h-5 rounded-md border-2 border-slate-200 flex items-center justify-center hover:border-blue-500 transition-colors"
                  >
                    {selectedItems.length > 0 && <div className="w-2 h-2 bg-blue-600 rounded-sm" />}
                  </button>
                </th>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Size</th>
                <th className="px-6 py-4">Created</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredFolders.map(folder => (
                <tr 
                  key={folder.id} 
                  onClick={() => setSelectedFolder(selectedFolder?.id === folder.id ? null : folder)}
                  onDoubleClick={() => {
                    setCurrentFolderId(folder.id);
                    setSelectedFolder(null);
                  }}
                  className={cn(
                    "transition-colors cursor-pointer group",
                    selectedFolder?.id === folder.id || selectedItems.some(i => i.id === folder.id) ? "bg-blue-50" : "hover:bg-slate-50"
                  )}
                >
                  <td className="px-6 py-4">
                    <button 
                      onClick={(e) => toggleSelection(folder.id, 'folder', e)}
                      className={cn(
                        "w-5 h-5 rounded-md border-2 transition-all flex items-center justify-center",
                        selectedItems.some(i => i.id === folder.id) 
                          ? "bg-blue-600 border-blue-600 text-white" 
                          : "bg-white border-slate-200"
                      )}
                    >
                      {selectedItems.some(i => i.id === folder.id) && <CheckCircle2 className="w-3 h-3" />}
                    </button>
                  </td>
                  <td className="px-6 py-4 flex items-center gap-3">
                    <div className="relative w-5 h-5">
                      <FolderIcon folder={folder} showBadges={false} />
                      {folder.ownerUid !== profile.uid && (
                        <div className="absolute -top-1 -right-1 bg-blue-500 text-white rounded-full p-0.5 shadow-sm">
                          <Share2 className="w-2 h-2" />
                        </div>
                      )}
                    </div>
                    <span className="text-sm font-medium text-slate-900">{folder.name}</span>
                    <div className="flex gap-1 ml-2">
                      {folder.tags?.map(tag => (
                        <span key={tag} className="text-[8px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-bold">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">--</td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {folder.createdAt?.toDate ? format(folder.createdAt.toDate(), 'MMM d, yyyy') : 'Just now'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setTaggingItems({ ids: [folder.id], types: ['folders'], tags: folder.tags || [] }); }}
                        className="p-1.5 text-slate-400 hover:text-blue-500"
                        title="Manage Tags"
                      >
                        <TagIcon className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); deleteItem(folder.id, 'folder'); }}
                        className="p-1.5 text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); togglePin(folder.id, !!folder.isPinned); }}
                        className={cn(
                          "p-1.5 transition-all",
                          folder.isPinned ? "text-blue-600" : "text-slate-400 hover:text-blue-500"
                        )}
                        title={folder.isPinned ? "Unpin folder" : "Pin folder"}
                      >
                        {folder.isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredFiles.map(file => (
                <tr 
                  key={file.id} 
                  className={cn(
                    "hover:bg-slate-50 transition-colors group",
                    selectedItems.some(i => i.id === file.id) && "bg-blue-50"
                  )}
                >
                  <td className="px-6 py-4">
                    <button 
                      onClick={(e) => toggleSelection(file.id, 'file', e)}
                      className={cn(
                        "w-5 h-5 rounded-md border-2 transition-all flex items-center justify-center",
                        selectedItems.some(i => i.id === file.id) 
                          ? "bg-blue-600 border-blue-600 text-white" 
                          : "bg-white border-slate-200"
                      )}
                    >
                      {selectedItems.some(i => i.id === file.id) && <CheckCircle2 className="w-3 h-3" />}
                    </button>
                  </td>
                  <td className="px-6 py-4 flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center p-1.5 relative">
                      <FileIcon type={file.type} />
                      {file.uploaderUid !== profile.uid && (
                        <div className="absolute -top-1 -right-1 bg-blue-500 text-white rounded-full p-0.5 shadow-sm">
                          <Share2 className="w-2 h-2" />
                        </div>
                      )}
                    </div>
                    <span className="text-sm font-medium text-slate-900">{file.name}</span>
                    <div className="flex gap-1 ml-2">
                      {file.tags?.map(tag => (
                        <span key={tag} className="text-[8px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-bold">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">{formatSize(file.size)}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {file.createdAt?.toDate ? format(file.createdAt.toDate(), 'MMM d, yyyy') : 'Just now'}
                  </td>
                  <td className="px-6 py-4 flex items-center gap-2">
                    <button 
                      onClick={() => setTaggingItems({ ids: [file.id], types: ['files'], tags: file.tags || [] })}
                      className="p-1.5 text-slate-400 hover:text-blue-500"
                      title="Manage Tags"
                    >
                      <TagIcon className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => setPreviewingFile(file)}
                      className="p-1.5 text-slate-400 hover:text-blue-500"
                      title="Preview"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => setSharingItems([{ 
                        id: file.id, 
                        type: 'files', 
                        name: file.name, 
                        isPublic: file.isPublic, 
                        access: file.access 
                      }])}
                      className="p-1.5 text-slate-400 hover:text-blue-500"
                      title="Share"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <a href={file.url} target="_blank" rel="noopener noreferrer" className="p-1.5 text-slate-400 hover:text-blue-500" title="Download">
                      <Download className="w-4 h-4" />
                    </a>
                    <button onClick={() => deleteItem(file.id, 'file')} className="p-1.5 text-slate-400 hover:text-red-500" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

    {/* Quick View Panel */}
    <AnimatePresence>
        {selectedFolder && (
          <motion.div
            initial={{ x: 320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 320, opacity: 0 }}
            className="fixed top-0 right-0 h-full w-80 bg-white shadow-2xl border-l border-slate-100 z-[60] flex flex-col"
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-10 h-10 flex-shrink-0">
                  <FolderIcon folder={selectedFolder} showBadges={false} />
                </div>
                <div className="overflow-hidden">
                  <h3 className="font-bold text-slate-900 truncate">{selectedFolder.name}</h3>
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Quick Preview</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedFolder(null)}
                className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                <span>Contents</span>
                <span>{previewFiles.length} files</span>
              </div>

              {loadingPreview ? (
                <div className="py-20 flex flex-col items-center gap-4">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full"
                  />
                  <p className="text-xs text-slate-500 font-medium">Loading contents...</p>
                </div>
              ) : previewFiles.length > 0 ? (
                <div className="space-y-2">
                  {previewFiles.map(file => (
                    <div 
                      key={file.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-slate-50 hover:border-blue-100 hover:bg-blue-50/30 transition-all group cursor-pointer"
                      onClick={() => setPreviewingFile(file)}
                    >
                      <div className="w-8 h-8 bg-white rounded-lg shadow-sm flex items-center justify-center p-1.5 flex-shrink-0">
                        <FileIcon type={file.type} />
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                        <p className="text-[10px] text-slate-400">{formatSize(file.size)}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 transition-colors" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-20 text-center">
                  <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                    <FolderLucide className="w-6 h-6 text-slate-300" />
                  </div>
                  <p className="text-sm font-medium text-slate-900">Folder is empty</p>
                  <p className="text-xs text-slate-500 mt-1">No files found in this folder.</p>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50">
              <button 
                onClick={() => {
                  setCurrentFolderId(selectedFolder.id);
                  setSelectedFolder(null);
                }}
                className="w-full py-3 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2"
              >
                Open Folder
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>

      {sharingItems && (
        <ShareModal 
          items={sharingItems} 
          profile={profile} 
          onClose={() => setSharingItems(null)} 
        />
      )}

      {previewingFile && (
        <FilePreview 
          file={previewingFile} 
          profile={profile}
          onClose={() => setPreviewingFile(null)} 
        />
      )}

      {isCreatingFolder && (
        <CreateFolderModal 
          onClose={() => setIsCreatingFolder(false)}
          onCreate={createFolder}
        />
      )}

      {taggingItems && (
        <ManageTagsModal 
          itemIds={taggingItems.ids}
          itemTypes={taggingItems.types}
          initialTags={taggingItems.tags}
          onClose={() => setTaggingItems(null)}
        />
      )}

      {/* Upload Confirmation Modal */}
      <AnimatePresence>
        {pendingUpload && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPendingUpload(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                      <Upload className="w-5 h-5" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">Confirm Upload</h2>
                  </div>
                  <button 
                    onClick={() => setPendingUpload(null)}
                    className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center p-2.5 border border-slate-100">
                      <FileIcon type={pendingUpload.type} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{pendingUpload.name}</p>
                      <p className="text-xs text-slate-500">{formatSize(pendingUpload.size)}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    Uploading to: <span className="text-slate-900 font-bold">{currentFolder?.name || 'Root'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    Permissions: <span className="text-slate-900 font-bold">Admin & Staff</span>
                  </div>
                </div>

                <div className="mt-8 flex gap-3">
                  <button 
                    onClick={() => setPendingUpload(null)}
                    className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => {
                      uploadFile(pendingUpload);
                      setPendingUpload(null);
                    }}
                    className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Start Upload
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bulk Action Toolbar */}
      <AnimatePresence>
        {selectedItems.length > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-4 rounded-2xl shadow-2xl z-[70] flex items-center gap-8 border border-slate-800"
          >
            <div className="flex items-center gap-3 pr-8 border-r border-slate-800">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-sm">
                {selectedItems.length}
              </div>
              <span className="text-sm font-medium">Items selected</span>
            </div>

            <div className="flex items-center gap-4">
              <button 
                onClick={bulkTag}
                className="flex items-center gap-2 px-3 py-2 hover:bg-slate-800 rounded-xl transition-colors text-sm font-medium"
              >
                <TagIcon className="w-4 h-4 text-blue-400" />
                Tag
              </button>
              <button 
                onClick={bulkShare}
                className="flex items-center gap-2 px-3 py-2 hover:bg-slate-800 rounded-xl transition-colors text-sm font-medium"
              >
                <Share2 className="w-4 h-4 text-blue-400" />
                Share
              </button>
              <button 
                onClick={bulkDelete}
                className="flex items-center gap-2 px-3 py-2 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-xl transition-colors text-sm font-medium"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>

            <button 
              onClick={clearSelection}
              className="ml-4 p-2 hover:bg-slate-800 rounded-lg text-slate-400 transition-colors"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
