'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Palette, Check, Sparkles } from 'lucide-react';
import { THEMES } from '../../lib/themes';
import { useTheme } from '../../context/ThemeContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export function ThemePickerModal({ isOpen, onClose }: Props) {
  const { theme: currentTheme, setTheme } = useTheme();

  if (!isOpen) return null;

  const themesList = Object.values(THEMES);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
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
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl ios-glass border border-theme-border shadow-2xl overflow-hidden z-10"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-theme-border bg-theme-surface">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl flex items-center justify-center bg-gradient-to-br from-theme-primary to-theme-accent text-white shadow-glow-sm">
                <Palette className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-theme-text flex items-center gap-2">
                  Палитра Тем Оформления
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-theme-primary/20 text-theme-primary">
                    15 Тем
                  </span>
                </h2>
                <p className="text-xs text-theme-muted">
                  Выберите стиль — изменения мгновенно сохраняются в базе данных
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-theme-muted hover:text-theme-text hover:bg-theme-surfaceHover transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Grid of themes */}
          <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {themesList.map((t) => {
              const isActive = currentTheme === t.id;
              return (
                <motion.button
                  key={t.id}
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setTheme(t.id)}
                  className={`relative p-4 rounded-2xl text-left border transition-all flex flex-col justify-between overflow-hidden group ${
                    isActive
                      ? 'border-theme-primary ring-2 ring-theme-primary/40 shadow-glow'
                      : 'border-white/10 hover:border-white/20'
                  }`}
                  style={{
                    backgroundColor: t.previewBg,
                  }}
                >
                  {/* Glossy top specular reflection */}
                  <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />

                  {/* Header info */}
                  <div className="relative z-10 flex items-start justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-sm font-bold text-white group-hover:text-theme-primary transition-colors">
                        {t.name}
                      </h3>
                      <p className="text-[11px] text-neutral-400 line-clamp-2 mt-0.5">{t.description}</p>
                    </div>
                    {isActive && (
                      <span className="w-6 h-6 rounded-full flex items-center justify-center bg-theme-primary text-white shrink-0 shadow-glow-sm">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  {/* Palette color preview bubbles */}
                  <div className="relative z-10 flex items-center gap-2 mt-2 pt-3 border-t border-white/10">
                    <span
                      className="w-4 h-4 rounded-full border border-white/20 shadow-sm"
                      style={{ backgroundColor: t.previewAccent }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-white/20 shadow-sm"
                      style={{ backgroundColor: t.previewSurface }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-white/20 shadow-sm"
                      style={{ backgroundColor: t.previewBg }}
                    />
                    <span className="text-[10px] text-neutral-400 font-mono ml-auto uppercase">
                      {t.category}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-6 py-3 border-t border-theme-border bg-theme-surface text-xs text-theme-muted">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-theme-primary" /> По умолчанию: Crimson Charcoal
            </span>
            <button onClick={onClose} className="ios-glass-btn px-4 py-1.5 rounded-xl font-medium text-xs">
              Закрыть
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
