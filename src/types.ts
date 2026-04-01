import { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'staff' | 'client';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: Timestamp;
}

export interface FileMetadata {
  id: string;
  name: string;
  type: string;
  size: number;
  uploaderUid: string;
  folderId: string | null;
  createdAt: Timestamp;
  access: {
    roles: UserRole[];
    uids: string[];
  };
  isPublic?: boolean;
  url: string;
  tags?: string[];
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  ownerUid: string;
  createdAt: Timestamp;
  access: {
    roles: UserRole[];
    uids: string[];
  };
  isPublic?: boolean;
  tags?: string[];
  isPinned?: boolean;
}

export interface AuditLog {
  id: string;
  action: string;
  userId: string;
  timestamp: Timestamp;
  details: Record<string, any>;
}

export interface Task {
  id: string;
  fileId: string;
  title: string;
  description: string;
  status: 'pending' | 'completed';
  assignedToUid: string;
  createdByUid: string;
  createdAt: Timestamp;
  dueDate?: Timestamp;
}
