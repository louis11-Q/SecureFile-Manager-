import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  orderBy,
  getDocs
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Task, UserProfile, FileMetadata } from '../types';
import { 
  CheckCircle2, 
  Circle, 
  Plus, 
  Trash2, 
  Calendar, 
  User as UserIcon,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

interface TaskListProps {
  file: FileMetadata;
  profile: UserProfile;
}

export default function TaskList({ file, profile }: TaskListProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    assignedToUid: profile.uid,
    dueDate: ''
  });

  useEffect(() => {
    const tasksQuery = query(
      collection(db, 'tasks'),
      where('fileId', '==', file.id),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(tasksQuery, (snap) => {
      const tasksData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      setTasks(tasksData);
    });

    const fetchUsers = async () => {
      const snap = await getDocs(collection(db, 'users'));
      const users = snap.docs.map(doc => doc.data() as UserProfile);
      setAllUsers(users);
    };
    fetchUsers();

    return () => unsubscribe();
  }, [file.id]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title) return;

    try {
      const taskData: Partial<Task> = {
        fileId: file.id,
        title: newTask.title,
        description: newTask.description,
        status: 'pending',
        assignedToUid: newTask.assignedToUid,
        createdByUid: profile.uid,
        createdAt: serverTimestamp() as any,
        dueDate: newTask.dueDate ? serverTimestamp() as any : undefined // Simplified for now
      };

      await addDoc(collection(db, 'tasks'), taskData);
      setNewTask({ title: '', description: '', assignedToUid: profile.uid, dueDate: '' });
      setIsAdding(false);

      // Log action
      await addDoc(collection(db, 'audit_logs'), {
        action: 'TASK_CREATE',
        userId: profile.uid,
        timestamp: serverTimestamp(),
        details: { fileId: file.id, taskTitle: newTask.title }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tasks');
    }
  };

  const toggleTaskStatus = async (task: Task) => {
    try {
      const newStatus = task.status === 'pending' ? 'completed' : 'pending';
      await updateDoc(doc(db, 'tasks', task.id), {
        status: newStatus
      });

      // Log action
      await addDoc(collection(db, 'audit_logs'), {
        action: 'TASK_STATUS_UPDATE',
        userId: profile.uid,
        timestamp: serverTimestamp(),
        details: { taskId: task.id, status: newStatus }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
    }
  };

  const deleteTask = async (taskId: string) => {
    if (!confirm('Delete this task?')) return;
    try {
      await deleteDoc(doc(db, 'tasks', taskId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-blue-600" />
          Tasks & Assignments
        </h4>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.form 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            onSubmit={handleAddTask}
            className="bg-slate-50 p-4 rounded-xl mb-4 space-y-3 overflow-hidden border border-slate-200"
          >
            <input 
              type="text" 
              placeholder="Task title..." 
              value={newTask.title}
              onChange={e => setNewTask(prev => ({ ...prev, title: e.target.value }))}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
            <textarea 
              placeholder="Description (optional)..." 
              value={newTask.description}
              onChange={e => setNewTask(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none h-20"
            />
            <div className="flex gap-2">
              <select 
                value={newTask.assignedToUid}
                onChange={e => setNewTask(prev => ({ ...prev, assignedToUid: e.target.value }))}
                className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none"
              >
                {allUsers.map(u => (
                  <option key={u.uid} value={u.uid}>{u.displayName} ({u.role})</option>
                ))}
              </select>
              <button 
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700"
              >
                Add
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="flex-1 space-y-3 overflow-y-auto pr-2">
        {tasks.length > 0 ? tasks.map(task => {
          const assignee = allUsers.find(u => u.uid === task.assignedToUid);
          const isCompleted = task.status === 'completed';

          return (
            <motion.div 
              key={task.id}
              layout
              className={cn(
                "p-3 rounded-xl border transition-all group",
                isCompleted ? "bg-slate-50 border-slate-100 opacity-60" : "bg-white border-slate-200 shadow-sm"
              )}
            >
              <div className="flex items-start gap-3">
                <button 
                  onClick={() => toggleTaskStatus(task)}
                  className={cn(
                    "mt-0.5 transition-colors",
                    isCompleted ? "text-emerald-500" : "text-slate-300 hover:text-blue-500"
                  )}
                >
                  {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <h5 className={cn("text-sm font-bold text-slate-900 truncate", isCompleted && "line-through")}>
                    {task.title}
                  </h5>
                  {task.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{task.description}</p>
                  )}
                  <div className="flex items-center gap-3 mt-2">
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                      <UserIcon className="w-3 h-3" />
                      {assignee?.displayName || 'Unknown'}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                      <Clock className="w-3 h-3" />
                      {task.createdAt?.toDate ? format(task.createdAt.toDate(), 'MMM d') : 'Just now'}
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => deleteTask(task.id)}
                  className="p-1.5 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          );
        }) : (
          <div className="text-center py-8">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6 text-slate-300" />
            </div>
            <p className="text-xs text-slate-400 italic">No tasks assigned to this file.</p>
          </div>
        )}
      </div>
    </div>
  );
}
