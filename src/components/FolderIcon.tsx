import React from 'react';
import { 
  Folder, 
  FolderLock, 
  FolderSync, 
  FolderUp,
  Globe,
  Users,
  Lock
} from 'lucide-react';
import { cn } from '../lib/utils';
import { Folder as FolderType } from '../types';

interface FolderIconProps {
  folder: FolderType;
  className?: string;
  showBadges?: boolean;
}

export default function FolderIcon({ folder, className, showBadges = true }: FolderIconProps) {
  const isPublic = folder.isPublic;
  const isShared = (folder.access?.uids?.length > 1) || (folder.access?.roles?.length > 0);
  
  const baseClass = cn("w-full h-full", className);

  if (isPublic) {
    return (
      <div className="relative w-full h-full">
        <FolderUp className={cn(baseClass, "text-emerald-500 fill-emerald-50")} />
        {showBadges && (
          <div className="absolute -top-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow-sm">
            <Globe className="w-2.5 h-2.5" />
          </div>
        )}
      </div>
    );
  }

  if (isShared) {
    return (
      <div className="relative w-full h-full">
        <FolderSync className={cn(baseClass, "text-blue-500 fill-blue-50")} />
        {showBadges && (
          <div className="absolute -top-1 -right-1 bg-blue-500 text-white rounded-full p-0.5 shadow-sm">
            <Users className="w-2.5 h-2.5" />
          </div>
        )}
      </div>
    );
  }

  // Private (Default)
  return (
    <div className="relative w-full h-full">
      <Folder className={cn(baseClass, "text-amber-500 fill-amber-50")} />
      {showBadges && (
        <div className="absolute -top-1 -right-1 bg-slate-400 text-white rounded-full p-0.5 shadow-sm">
          <Lock className="w-2.5 h-2.5" />
        </div>
      )}
    </div>
  );
}
