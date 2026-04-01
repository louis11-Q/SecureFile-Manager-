import React, { useState } from 'react';
import { X, Tag as TagIcon, Plus, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../firebase';

interface ManageTagsModalProps {
  itemIds: string[];
  itemTypes: ('files' | 'folders')[];
  initialTags: string[];
  onClose: () => void;
}

export default function ManageTagsModal({ itemIds, itemTypes, initialTags, onClose }: ManageTagsModalProps) {
  const [newTag, setNewTag] = useState('');

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTag.trim() && !initialTags.includes(newTag.trim())) {
      try {
        const promises = itemIds.map((id, index) => 
          updateDoc(doc(db, itemTypes[index], id), {
            tags: arrayUnion(newTag.trim())
          })
        );
        await Promise.all(promises);
        setNewTag('');
      } catch (error) {
        console.error('Error adding tag:', error);
      }
    }
  };

  const handleRemoveTag = async (tag: string) => {
    try {
      const promises = itemIds.map((id, index) => 
        updateDoc(doc(db, itemTypes[index], id), {
          tags: arrayRemove(tag)
        })
      );
      await Promise.all(promises);
    } catch (error) {
      console.error('Error removing tag:', error);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <TagIcon className="w-5 h-5 text-blue-600" />
            Manage Tags
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-3">
              Current Tags
            </label>
            <div className="flex flex-wrap gap-2">
              {initialTags.length > 0 ? initialTags.map(tag => (
                <span key={tag} className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2">
                  {tag}
                  <button onClick={() => handleRemoveTag(tag)} className="hover:text-red-500">
                    <XCircle className="w-3.5 h-3.5" />
                  </button>
                </span>
              )) : (
                <p className="text-sm text-slate-400 italic">No tags added yet.</p>
              )}
            </div>
          </div>

          <form onSubmit={handleAddTag} className="space-y-3">
            <label className="block text-xs font-bold text-slate-500 uppercase">
              Add New Tag
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="e.g. Urgent, Project A"
                className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all"
          >
            Done
          </button>
        </div>
      </motion.div>
    </div>
  );
}
