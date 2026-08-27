'use client';

import React from 'react';
import {
  Search,
  FileJson,
  Palette,
  Plus,
  Network,
  FolderTree,
  Menu,
  BookOpen,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface Props {
  onOpenSearch: () => void;
  onOpenImport: () => void;
  onOpenNewDoc: () => void;
  onOpenThemePicker: () => void;
  onToggleMobileMenu: () => void;
}

export function Navbar({
  onOpenSearch,
  onOpenImport,
  onOpenNewDoc,
  onOpenThemePicker,
  onToggleMobileMenu,
}: Props) {
  const { viewMode, setViewMode } = useTheme();

  return (
    <header className="sticky top-0 z-40 w-full px-4 py-3 border-b border-theme-border bg-theme-bg/80 backdrop-blur-2xl backdrop-saturate-150">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Left: Mobile Menu & Brand Logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 rounded-xl text-theme-muted hover:text-theme-text ios-glass-btn"
            aria-label="Открыть меню"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 cursor-pointer select-none">
            <div className="w-9 h-9 rounded-2xl flex items-center justify-center bg-gradient-to-br from-theme-primary to-theme-accent text-white shadow-glow-sm relative group overflow-hidden">
              <BookOpen className="w-5 h-5 relative z-10" />
              <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base tracking-tight text-theme-text">Docu<span className="text-theme-primary">Vibe</span></span>
                <span className="hidden sm:inline-block px-1.5 py-0.2 rounded-md bg-theme-primary/15 text-[10px] font-bold text-theme-primary border border-theme-primary/30 uppercase tracking-widest">
                  Docs
                </span>
              </div>
              <p className="text-[10px] text-theme-muted hidden sm:block">База знаний & Документация</p>
            </div>
          </div>
        </div>

        {/* Center: Search Trigger */}
        <div className="flex-1 max-w-md hidden md:block">
          <button
            onClick={onOpenSearch}
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-2xl ios-glass-input hover:border-theme-primary text-xs text-theme-muted transition-all group"
          >
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-theme-muted group-hover:text-theme-primary transition-colors" />
              <span>Поиск документации, тегов, кода...</span>
            </div>
            <kbd className="px-2 py-0.5 rounded-lg bg-white/10 text-[10px] font-mono border border-theme-border">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {/* Mobile search icon */}
          <button
            onClick={onOpenSearch}
            className="md:hidden p-2 rounded-xl ios-glass-btn text-theme-muted hover:text-theme-text"
            title="Поиск"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* View Mode Toggle: Graph vs Tree */}
          <div className="flex items-center p-1 rounded-2xl bg-theme-surface border border-theme-border">
            <button
              onClick={() => setViewMode('graph')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                viewMode === 'graph'
                  ? 'bg-theme-primary text-white shadow-glow-sm'
                  : 'text-theme-muted hover:text-theme-text'
              }`}
              title="Интерактивный Граф Знаний"
            >
              <Network className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Граф</span>
            </button>

            <button
              onClick={() => setViewMode('tree')}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                viewMode === 'tree'
                  ? 'bg-theme-primary text-white shadow-glow-sm'
                  : 'text-theme-muted hover:text-theme-text'
              }`}
              title="Дерево Папок"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Дерево</span>
            </button>
          </div>

          {/* JSON Import Button */}
          <button
            onClick={onOpenImport}
            className="ios-glass-btn flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold text-theme-primary hover:border-theme-primary"
            title="Импорт из JSON"
          >
            <FileJson className="w-4 h-4 text-theme-primary" />
            <span className="hidden lg:inline">JSON Импорт</span>
          </button>

          {/* New Document Button */}
          <button
            onClick={onOpenNewDoc}
            className="ios-glass-primary flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Создать</span>
          </button>

          {/* Theme Picker Button */}
          <button
            onClick={onOpenThemePicker}
            className="p-2.5 rounded-2xl ios-glass-btn text-theme-text hover:text-theme-primary"
            title="Сменить тему (15 тем)"
          >
            <Palette className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
