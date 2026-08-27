'use client';

import React from 'react';
import { Network, FolderTree, BookOpen, Search, FileJson, Palette } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface Props {
  activeTab: 'graph' | 'tree' | 'doc';
  setActiveTab: (tab: 'graph' | 'tree' | 'doc') => void;
  onOpenSearch: () => void;
  onOpenImport: () => void;
  onOpenThemePicker: () => void;
  hasSelectedDoc: boolean;
}

export function MobileTabBar({
  activeTab,
  setActiveTab,
  onOpenSearch,
  onOpenImport,
  onOpenThemePicker,
  hasSelectedDoc,
}: Props) {
  const { setViewMode } = useTheme();

  return (
    <nav className="md:hidden fixed bottom-3 left-3 right-3 z-40 ios-glass rounded-2xl border border-theme-border shadow-2xl p-1.5 flex items-center justify-around backdrop-blur-2xl">
      {/* Graph Tab */}
      <button
        onClick={() => {
          setActiveTab('graph');
          setViewMode('graph');
        }}
        className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[10px] font-medium transition-all ${
          activeTab === 'graph'
            ? 'text-theme-primary font-bold bg-theme-primary/15 shadow-sm'
            : 'text-theme-muted hover:text-theme-text'
        }`}
      >
        <Network className="w-4 h-4 mb-0.5" />
        <span>Граф</span>
      </button>

      {/* Tree / Folders Tab */}
      <button
        onClick={() => {
          setActiveTab('tree');
          setViewMode('tree');
        }}
        className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[10px] font-medium transition-all ${
          activeTab === 'tree'
            ? 'text-theme-primary font-bold bg-theme-primary/15 shadow-sm'
            : 'text-theme-muted hover:text-theme-text'
        }`}
      >
        <FolderTree className="w-4 h-4 mb-0.5" />
        <span>Папки</span>
      </button>

      {/* Document Reader Tab */}
      <button
        onClick={() => setActiveTab('doc')}
        className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[10px] font-medium transition-all relative ${
          activeTab === 'doc'
            ? 'text-theme-primary font-bold bg-theme-primary/15 shadow-sm'
            : 'text-theme-muted hover:text-theme-text'
        }`}
      >
        <BookOpen className="w-4 h-4 mb-0.5" />
        <span>Статья</span>
        {hasSelectedDoc && (
          <span className="absolute top-1 right-2 w-1.5 h-1.5 rounded-full bg-theme-primary" />
        )}
      </button>

      {/* Search */}
      <button
        onClick={onOpenSearch}
        className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[10px] text-theme-muted hover:text-theme-text transition-all"
      >
        <Search className="w-4 h-4 mb-0.5" />
        <span>Поиск</span>
      </button>

      {/* JSON Import */}
      <button
        onClick={onOpenImport}
        className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[10px] text-theme-primary font-bold transition-all"
      >
        <FileJson className="w-4 h-4 mb-0.5" />
        <span>JSON</span>
      </button>

      {/* Themes */}
      <button
        onClick={onOpenThemePicker}
        className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-[10px] text-theme-muted hover:text-theme-text transition-all"
      >
        <Palette className="w-4 h-4 mb-0.5" />
        <span>Темы</span>
      </button>
    </nav>
  );
}
