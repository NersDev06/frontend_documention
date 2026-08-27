'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight,
  ChevronDown,
  FolderPlus,
  FileText,
  Plus,
  Tag,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  CornerDownRight,
} from 'lucide-react';
import { FolderItem, DocumentItem, TagItem } from '../../types';
import { IconRenderer } from '../common/IconRenderer';
import { createFolder } from '../../lib/api';

interface Props {
  tree: FolderItem[];
  allFolders: FolderItem[];
  documents: DocumentItem[];
  selectedDocId?: string | null;
  selectedFolderId?: string | null;
  selectedTag?: string | null;
  tags: TagItem[];
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onSelectDoc: (doc: DocumentItem) => void;
  onSelectFolder: (folderId: string | null) => void;
  onSelectTag: (tag: string | null) => void;
  onOpenNewDoc: (folderId?: string) => void;
  onRefresh: () => void;
}

export function SidebarTree({
  tree,
  documents,
  selectedDocId,
  selectedFolderId,
  selectedTag,
  tags,
  isCollapsed = false,
  onToggleCollapse,
  onSelectDoc,
  onSelectFolder,
  onSelectTag,
  onOpenNewDoc,
  onRefresh,
}: Props) {
  const [expandedFolders, setExpandedFolders] = useState<{ [id: string]: boolean }>({
    'f-1': true,
    'f-2': true,
    'f-3': true,
  });

  // Folder creation state
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingParentId, setCreatingParentId] = useState<string | null>(null);
  const [creatingParentName, setCreatingParentName] = useState<string | null>(null);

  const toggleFolder = (folderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedFolders((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  const handleStartCreateFolder = (parentId: string | null = null, parentName: string | null = null, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCreatingParentId(parentId);
    setCreatingParentName(parentName);
    setNewFolderName('');
    setIsCreatingFolder(true);
    if (parentId) {
      setExpandedFolders((prev) => ({ ...prev, [parentId]: true }));
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    try {
      await createFolder({
        name: newFolderName.trim(),
        parentId: creatingParentId,
      });
      setNewFolderName('');
      setIsCreatingFolder(false);
      setCreatingParentId(null);
      setCreatingParentName(null);
      onRefresh();
    } catch {
      //
    }
  };

  if (isCollapsed) {
    return (
      <div className="w-12 shrink-0 flex flex-col items-center py-3 border-r border-theme-border bg-theme-surface/50 backdrop-blur-xl">
        <button
          onClick={onToggleCollapse}
          className="p-2 rounded-xl text-theme-muted hover:text-theme-text ios-glass-btn mb-4"
          title="Развернуть боковое меню"
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const renderFolderItem = (folder: FolderItem, depth = 0) => {
    const isExpanded = !!expandedFolders[folder.id];
    const isSelected = selectedFolderId === folder.id;
    const folderDocs = documents.filter((d) => d.folderId === folder.id);

    return (
      <div key={folder.id} className="space-y-0.5">
        {/* Folder row */}
        <div
          onClick={() => onSelectFolder(folder.id === selectedFolderId ? null : folder.id)}
          className={`group flex items-center justify-between px-2.5 py-1.5 rounded-xl cursor-pointer transition-all ${
            isSelected
              ? 'bg-theme-surfaceHover border border-theme-primary/40 text-theme-primary'
              : 'hover:bg-theme-surface text-theme-text/90'
          }`}
          style={{ paddingLeft: `${Math.max(8, depth * 14 + 8)}px` }}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              onClick={(e) => toggleFolder(folder.id, e)}
              className="p-0.5 text-theme-muted hover:text-theme-text transition-colors"
            >
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>

            <span className={folder.parentId ? 'text-purple-400 shrink-0' : 'text-theme-primary shrink-0'}>
              <IconRenderer name={folder.icon} className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </span>

            <span className="text-xs font-semibold truncate">{folder.name}</span>
          </div>

          {/* Actions on folder */}
          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
            <span className="text-[10px] font-mono text-theme-muted px-1.5 py-0.2 rounded-md bg-white/5 border border-theme-border">
              {folderDocs.length}
            </span>

            {/* Add Subfolder inside this specific folder button */}
            <button
              onClick={(e) => handleStartCreateFolder(folder.id, folder.name, e)}
              className="p-1 rounded-lg text-theme-muted hover:text-purple-400 hover:bg-white/10 opacity-0 group-hover:opacity-100 transition-all"
              title="Создать подпапку внутри этой папки"
            >
              <FolderPlus className="w-3 h-3" />
            </button>

            {/* Add Doc inside this folder */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenNewDoc(folder.id);
              }}
              className="p-1 rounded-lg text-theme-muted hover:text-theme-primary hover:bg-white/10 opacity-0 group-hover:opacity-100 transition-all"
              title="Добавить документ"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Child documents & subfolders */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden space-y-0.5"
            >
              {folder.children && folder.children.map((child) => renderFolderItem(child, depth + 1))}

              {folderDocs.map((doc) => {
                const isDocSelected = selectedDocId === doc.id;
                return (
                  <div
                    key={doc.id}
                    onClick={() => onSelectDoc(doc)}
                    className={`flex items-center justify-between py-1.5 pr-2 rounded-xl cursor-pointer text-xs transition-all ${
                      isDocSelected
                        ? 'bg-theme-primary/15 text-theme-primary font-bold border border-theme-primary/30 shadow-glow-sm'
                        : 'hover:bg-theme-surface/70 text-theme-muted hover:text-theme-text'
                    }`}
                    style={{ paddingLeft: `${(depth + 1) * 14 + 14}px` }}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <FileText className={`w-3.5 h-3.5 shrink-0 ${isDocSelected ? 'text-theme-primary' : 'opacity-60'}`} />
                      <span className="truncate">{doc.title}</span>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <aside className="w-64 lg:w-72 shrink-0 flex flex-col h-[calc(100vh-65px)] border-r border-theme-border bg-theme-surface/50 backdrop-blur-xl p-3 overflow-hidden select-none transition-all">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-theme-border">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-theme-muted">
          <Layers className="w-3.5 h-3.5 text-theme-primary" />
          <span>Папки</span>
        </div>

        <div className="flex items-center gap-1">
          {/* Create Root Folder Button */}
          <button
            onClick={() => handleStartCreateFolder(null, null)}
            className="ios-glass-btn p-1.5 rounded-xl text-theme-muted hover:text-theme-text"
            title="Создать корневую папку"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>

          {onToggleCollapse && (
            <button
              onClick={onToggleCollapse}
              className="ios-glass-btn p-1.5 rounded-xl text-theme-muted hover:text-theme-text hidden md:flex"
              title="Свернуть панель"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Create Folder / Subfolder Form */}
      {isCreatingFolder && (
        <form onSubmit={handleCreateFolder} className="p-2.5 mb-2.5 rounded-2xl ios-glass border border-theme-border space-y-2">
          <div className="flex items-center gap-1 text-[11px] font-bold text-theme-primary">
            {creatingParentName ? (
              <span className="flex items-center gap-1 text-purple-400 truncate">
                <CornerDownRight className="w-3 h-3" /> Внутри: {creatingParentName}
              </span>
            ) : (
              <span>📁 Новая корневая папка</span>
            )}
          </div>
          <input
            type="text"
            placeholder={creatingParentName ? `Название подпапки...` : `Название папки...`}
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            autoFocus
            className="w-full ios-glass-input px-2.5 py-1.5 rounded-xl text-xs"
          />
          <div className="flex items-center justify-end gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setIsCreatingFolder(false);
                setCreatingParentId(null);
                setCreatingParentName(null);
              }}
              className="px-2 py-0.5 rounded-lg text-theme-muted hover:text-theme-text"
            >
              Отмена
            </button>
            <button type="submit" className="ios-glass-primary px-3 py-1 rounded-lg font-bold">
              Создать
            </button>
          </div>
        </form>
      )}

      {/* Tree Scrollable */}
      <div className="flex-1 overflow-y-auto space-y-1 pr-1">
        <div
          onClick={() => onSelectFolder(null)}
          className={`flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer text-xs font-semibold transition-all ${
            !selectedFolderId && !selectedTag
              ? 'bg-theme-surfaceHover text-theme-primary border border-theme-primary/30'
              : 'hover:bg-theme-surface text-theme-text/80'
          }`}
        >
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-theme-primary" />
            <span>Все документы</span>
          </div>
          <span className="text-[10px] font-mono text-theme-muted px-1.5 py-0.2 rounded-md bg-white/5 border border-theme-border">
            {documents.length}
          </span>
        </div>

        {tree.map((folder) => renderFolderItem(folder, 0))}
      </div>

      {/* Tags Cloud */}
      {tags.length > 0 && (
        <div className="pt-2.5 mt-2 border-t border-theme-border">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold text-theme-muted uppercase tracking-wider flex items-center gap-1">
              <Tag className="w-3 h-3 text-theme-primary" /> Теги
            </span>
            {selectedTag && (
              <button
                onClick={() => onSelectTag(null)}
                className="text-[10px] text-theme-primary hover:underline"
              >
                Сбросить
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
            {tags.map((t) => {
              const isTagActive = selectedTag === t.name;
              return (
                <button
                  key={t.name}
                  onClick={() => onSelectTag(isTagActive ? null : t.name)}
                  className={`px-1.5 py-0.5 rounded-lg text-[9px] sm:text-[10px] transition-all flex items-center gap-1 ${
                    isTagActive
                      ? 'bg-theme-primary text-white font-bold shadow-glow-sm'
                      : 'bg-white/5 text-theme-muted hover:text-theme-text border border-theme-border'
                  }`}
                >
                  <span>#{t.name}</span>
                  <span className="opacity-60 text-[8px]">({t.count})</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
