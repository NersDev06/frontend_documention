'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, FileText, Tag, Terminal, ArrowRight, CornerDownLeft } from 'lucide-react';
import { DocumentItem } from '../../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  documents: DocumentItem[];
  onSelectDoc: (doc: DocumentItem) => void;
}

export function SearchModal({ isOpen, onClose, documents, onSelectDoc }: Props) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filtered = documents.filter((doc) => {
    if (!query.trim()) return true;
    const s = query.toLowerCase();
    return (
      doc.title.toLowerCase().includes(s) ||
      doc.theory.toLowerCase().includes(s) ||
      doc.packages?.toLowerCase().includes(s) ||
      doc.tags?.toLowerCase().includes(s) ||
      doc.codePractice.toLowerCase().includes(s)
    );
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1 < filtered.length ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        onSelectDoc(filtered[selectedIndex]);
        onClose();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          className="relative w-full max-w-2xl flex flex-col rounded-3xl ios-glass border border-theme-border shadow-2xl overflow-hidden z-10"
        >
          {/* Search Input Bar */}
          <div className="flex items-center gap-3 px-5 py-4 border-b border-theme-border bg-theme-surface">
            <Search className="w-5 h-5 text-theme-primary shrink-0" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Поиск по темам, пакетам, коду, тегам..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              onKeyDown={handleKeyDown}
              className="flex-1 bg-transparent text-theme-text placeholder:text-theme-muted outline-none text-base font-medium"
            />
            {query && (
              <button onClick={() => setQuery('')} className="p-1 rounded-lg text-theme-muted hover:text-theme-text">
                <X className="w-4 h-4" />
              </button>
            )}
            <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/10 text-[10px] text-theme-muted font-mono border border-theme-border">
              ESC
            </kbd>
          </div>

          {/* Results List */}
          <div className="max-h-[60vh] overflow-y-auto p-3 space-y-1.5">
            {filtered.length === 0 ? (
              <div className="py-12 text-center text-theme-muted">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">Ничего не найдено по запросу &quot;{query}&quot;</p>
              </div>
            ) : (
              filtered.map((doc, idx) => {
                const isSelected = idx === selectedIndex;
                const tagList = doc.tags?.split(',').map((t) => t.trim()).filter(Boolean) || [];

                return (
                  <motion.div
                    key={doc.id}
                    onClick={() => {
                      onSelectDoc(doc);
                      onClose();
                    }}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`p-3.5 rounded-2xl cursor-pointer transition-all flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-theme-surfaceHover border border-theme-primary/40 shadow-glow-sm'
                        : 'hover:bg-theme-surface/60 border border-transparent'
                    }`}
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <FileText className={`w-4 h-4 shrink-0 ${isSelected ? 'text-theme-primary' : 'text-theme-muted'}`} />
                        <h4 className="text-sm font-bold text-theme-text truncate">{doc.title}</h4>
                      </div>

                      {doc.packages && (
                        <p className="text-xs text-theme-muted font-mono truncate flex items-center gap-1.5 pl-6">
                          <Terminal className="w-3 h-3 text-theme-primary shrink-0" />
                          {doc.packages.split('\n')[0]}
                        </p>
                      )}

                      {tagList.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pl-6 pt-0.5">
                          {tagList.slice(0, 4).map((tag, tIdx) => (
                            <span
                              key={tIdx}
                              className="px-2 py-0.5 rounded-md bg-white/5 text-[10px] text-theme-muted border border-theme-border flex items-center gap-1"
                            >
                              <Tag className="w-2.5 h-2.5" />
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {isSelected && (
                      <div className="hidden sm:flex items-center gap-1 text-xs text-theme-primary font-semibold shrink-0 self-center">
                        <span>Открыть</span>
                        <CornerDownLeft className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </motion.div>
                );
              })
            )}
          </div>

          {/* Footer Navigation Hints */}
          <div className="flex items-center justify-between px-5 py-2.5 border-t border-theme-border bg-theme-surface/70 text-[11px] text-theme-muted font-mono">
            <div className="flex items-center gap-3">
              <span>↑↓ навигация</span>
              <span>↵ выбор</span>
              <span>esc закрыть</span>
            </div>
            <span>Найдено: {filtered.length}</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
