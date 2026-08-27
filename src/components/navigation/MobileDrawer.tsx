'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BookOpen, FileJson, Palette } from 'lucide-react';
import { SidebarTree } from './SidebarTree';
import { FolderItem, DocumentItem, TagItem } from '../../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  tree: FolderItem[];
  allFolders: FolderItem[];
  documents: DocumentItem[];
  selectedDocId?: string | null;
  selectedFolderId?: string | null;
  selectedTag?: string | null;
  tags: TagItem[];
  onSelectDoc: (doc: DocumentItem) => void;
  onSelectFolder: (folderId: string | null) => void;
  onSelectTag: (tag: string | null) => void;
  onOpenNewDoc: (folderId?: string) => void;
  onOpenImport: () => void;
  onOpenThemePicker: () => void;
  onOpenSearch: () => void;
  onRefresh: () => void;
}

export function MobileDrawer({
  isOpen,
  onClose,
  tree,
  allFolders,
  documents,
  selectedDocId,
  selectedFolderId,
  selectedTag,
  tags,
  onSelectDoc,
  onSelectFolder,
  onSelectTag,
  onOpenNewDoc,
  onOpenImport,
  onOpenThemePicker,
  onRefresh,
}: Props) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 md:hidden">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-md"
        />

        {/* Slide-out Drawer */}
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: 0 }}
          exit={{ x: '-100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 250 }}
          className="relative w-4/5 max-w-sm h-full ios-glass border-r border-theme-border flex flex-col z-10"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-theme-border bg-theme-surface">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-gradient-to-br from-theme-primary to-theme-accent text-white shadow-glow-sm">
                <BookOpen className="w-4 h-4" />
              </div>
              <span className="font-extrabold text-sm text-theme-text">Docu<span className="text-theme-primary">Vibe</span></span>
            </div>

            <button onClick={onClose} className="p-1.5 rounded-xl text-theme-muted hover:text-theme-text">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Actions */}
          <div className="p-3 border-b border-theme-border grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                onClose();
                onOpenImport();
              }}
              className="ios-glass-btn flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] font-bold text-theme-primary"
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>JSON Импорт</span>
            </button>

            <button
              onClick={() => {
                onClose();
                onOpenThemePicker();
              }}
              className="ios-glass-btn flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] font-semibold text-theme-text"
            >
              <Palette className="w-3.5 h-3.5 text-theme-primary" />
              <span>15 Тем</span>
            </button>
          </div>

          {/* Tree Component */}
          <div className="flex-1 overflow-hidden">
            <SidebarTree
              tree={tree}
              allFolders={allFolders}
              documents={documents}
              selectedDocId={selectedDocId}
              selectedFolderId={selectedFolderId}
              selectedTag={selectedTag}
              tags={tags}
              onSelectDoc={(doc) => {
                onSelectDoc(doc);
                onClose();
              }}
              onSelectFolder={(fId) => {
                onSelectFolder(fId);
                onClose();
              }}
              onSelectTag={(t) => {
                onSelectTag(t);
                onClose();
              }}
              onOpenNewDoc={(fId) => {
                onOpenNewDoc(fId);
                onClose();
              }}
              onRefresh={onRefresh}
            />
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
