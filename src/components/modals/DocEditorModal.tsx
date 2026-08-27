'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Save,
  FileCode,
  Terminal,
  BookOpen,
  AlertCircle,
  Tag,
  Folder,
  Search,
  Highlighter,
  ChevronDown,
  Plus,
  Trash2,
} from 'lucide-react';
import { DocumentItem, FolderItem, CodeFile } from '../../types';
import { createDocument, updateDocument } from '../../lib/api';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  documentToEdit?: DocumentItem | null;
  folders: FolderItem[];
  currentFolderId?: string | null;
  onSave: (doc: DocumentItem) => void;
}

const POPULAR_LANGUAGES = [
  'typescript',
  'javascript',
  'rust',
  'python',
  'go',
  'cpp',
  'csharp',
  'solidity',
  'sql',
  'prisma',
  'bash',
  'html',
  'css',
  'json',
  'yaml',
  'dockerfile',
  'kotlin',
  'swift',
  'java',
];

export function DocEditorModal({
  isOpen,
  onClose,
  documentToEdit,
  folders,
  currentFolderId,
  onSave,
}: Props) {
  const [title, setTitle] = useState('');
  const [folderId, setFolderId] = useState<string | null>(null);
  const [packages, setPackages] = useState('');
  const [theory, setTheory] = useState('');

  // Multi-file state
  const [files, setFiles] = useState<CodeFile[]>([
    { fileName: 'index.ts', codeLanguage: 'typescript', code: '' },
  ]);
  const [activeFileTab, setActiveFileTab] = useState(0);

  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'packages' | 'theory' | 'code' | 'notes'>('all');

  // Searchable folder picker state
  const [folderSearch, setFolderSearch] = useState('');
  const [isFolderPickerOpen, setIsFolderPickerOpen] = useState(false);

  const codeTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (documentToEdit) {
      setTitle(documentToEdit.title || '');
      setFolderId(documentToEdit.folderId || null);
      setPackages(documentToEdit.packages || '');
      setTheory(documentToEdit.theory || '');

      if (documentToEdit.codeFiles && documentToEdit.codeFiles.length > 0) {
        setFiles(documentToEdit.codeFiles);
      } else {
        setFiles([
          {
            fileName: documentToEdit.fileName || 'index.ts',
            codeLanguage: documentToEdit.codeLanguage || 'typescript',
            code: documentToEdit.codePractice || '',
          },
        ]);
      }

      setNotes(documentToEdit.notes || '');
      setTags(documentToEdit.tags || '');
    } else {
      setTitle('');
      setFolderId(currentFolderId || null);
      setPackages('');
      setTheory('');
      setFiles([{ fileName: 'index.ts', codeLanguage: 'typescript', code: '' }]);
      setNotes('');
      setTags('');
    }
    setActiveFileTab(0);
    setError(null);
    setFolderSearch('');
    setIsFolderPickerOpen(false);
  }, [documentToEdit, currentFolderId, isOpen]);

  if (!isOpen) return null;

  const currentFile = files[activeFileTab] || files[0];

  const updateCurrentFile = (patch: Partial<CodeFile>) => {
    setFiles((prev) => {
      const next = [...prev];
      next[activeFileTab] = { ...next[activeFileTab], ...patch };
      return next;
    });
  };

  const handleAddFile = () => {
    const newIdx = files.length + 1;
    setFiles((prev) => [
      ...prev,
      { fileName: `file-${newIdx}.ts`, codeLanguage: 'typescript', code: '' },
    ]);
    setActiveFileTab(files.length);
  };

  const handleRemoveFile = (index: number) => {
    if (files.length <= 1) return;
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setActiveFileTab((prev) => Math.max(0, prev - 1));
  };

  // Helper to wrap selected text in color tag
  const insertColorTagToSelection = (color: string) => {
    const textarea = codeTextareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentCode = currentFile.code || '';

    if (start !== end) {
      // User selected text: wrap it in span
      const selectedText = currentCode.substring(start, end);
      const wrapped = `<span class="hl-${color}">${selectedText}</span>`;
      const newCode = currentCode.substring(0, start) + wrapped + currentCode.substring(end);
      updateCurrentFile({ code: newCode });
    } else {
      // Nothing selected: append tag
      const sample = `<span class="hl-${color}">ключевое_слово</span>`;
      const newCode = currentCode ? `${currentCode} ${sample}` : sample;
      updateCurrentFile({ code: newCode });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Введите название документа');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const primaryFile = files[0] || { fileName: 'index.ts', codeLanguage: 'typescript', code: '' };

      const payload = {
        title: title.trim(),
        folderId: folderId || null,
        packages: packages.trim(),
        theory: theory.trim(),
        codePractice: primaryFile.code,
        fileName: primaryFile.fileName || 'index.ts',
        codeLanguage: primaryFile.codeLanguage || 'typescript',
        codeFiles: files,
        notes: notes.trim(),
        tags: tags.trim(),
      };

      let result: DocumentItem;
      if (documentToEdit) {
        result = await updateDocument(documentToEdit.id, payload);
      } else {
        result = await createDocument(payload);
      }

      onSave(result);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Ошибка сохранения документа');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedFolderObj = folders.find((f) => f.id === folderId);
  const filteredFolders = folders.filter((f) => {
    if (!folderSearch.trim()) return true;
    return f.name.toLowerCase().includes(folderSearch.toLowerCase());
  });

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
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
          className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl sm:rounded-3xl ios-glass border border-theme-border shadow-2xl overflow-hidden z-10"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-theme-border bg-theme-surface">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl flex items-center justify-center bg-gradient-to-br from-theme-primary to-theme-accent text-white shadow-glow-sm">
                <FileCode className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-theme-text">
                  {documentToEdit ? 'Редактирование Документации' : 'Создание Документации'}
                </h2>
                <p className="text-[11px] sm:text-xs text-theme-muted">Поддержка нескольких файлов кода и подсветки слов</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-theme-muted hover:text-theme-text hover:bg-theme-surfaceHover transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tab Filter */}
          <div className="flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2 border-b border-theme-border bg-theme-surface/50 overflow-x-auto text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                activeTab === 'all'
                  ? 'bg-theme-primary text-white font-bold shadow-glow-sm'
                  : 'text-theme-muted hover:text-theme-text hover:bg-white/5'
              }`}
            >
              Все поля
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('packages')}
              className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
                activeTab === 'packages'
                  ? 'bg-theme-primary text-white font-bold shadow-glow-sm'
                  : 'text-theme-muted hover:text-theme-text hover:bg-white/5'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" /> Пакеты
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('theory')}
              className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
                activeTab === 'theory'
                  ? 'bg-theme-primary text-white font-bold shadow-glow-sm'
                  : 'text-theme-muted hover:text-theme-text hover:bg-white/5'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Теория
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
                activeTab === 'code'
                  ? 'bg-theme-primary text-white font-bold shadow-glow-sm'
                  : 'text-theme-muted hover:text-theme-text hover:bg-white/5'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" /> Файлы кода ({files.length})
            </button>
          </div>

          {/* Body Form */}
          <form onSubmit={handleSubmit} className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Title & Searchable Folder Picker */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-theme-muted">
                  Заголовок / Название темы *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Например: Rust Memory Management, JWT Auth..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full ios-glass-input px-3.5 py-2.5 rounded-2xl text-sm font-semibold"
                />
              </div>

              {/* Searchable Folder Picker */}
              <div className="space-y-1.5 relative">
                <label className="text-xs font-bold uppercase tracking-wider text-theme-muted flex items-center gap-1">
                  <Folder className="w-3.5 h-3.5 text-theme-primary" /> Выбор Папки ({folders.length})
                </label>

                <div
                  onClick={() => setIsFolderPickerOpen((prev) => !prev)}
                  className="w-full ios-glass-input px-3.5 py-2.5 rounded-2xl text-xs flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate">
                    {selectedFolderObj ? `📁 ${selectedFolderObj.name}` : '🌐 Без папки (Корень)'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-theme-muted" />
                </div>

                {isFolderPickerOpen && (
                  <div className="absolute top-full left-0 right-0 mt-1 z-30 p-2 rounded-2xl ios-glass border border-theme-border shadow-2xl space-y-2 bg-[#12141a]">
                    <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/40 border border-theme-border text-xs">
                      <Search className="w-3.5 h-3.5 text-theme-muted shrink-0" />
                      <input
                        type="text"
                        placeholder="Поиск среди папок..."
                        value={folderSearch}
                        onChange={(e) => setFolderSearch(e.target.value)}
                        autoFocus
                        className="w-full bg-transparent outline-none text-xs text-theme-text"
                      />
                    </div>

                    <div className="max-h-48 overflow-y-auto space-y-1 pr-1 text-xs">
                      <div
                        onClick={() => {
                          setFolderId(null);
                          setIsFolderPickerOpen(false);
                        }}
                        className={`p-2 rounded-xl cursor-pointer transition-colors ${
                          folderId === null ? 'bg-theme-primary text-white font-bold' : 'hover:bg-white/10 text-theme-muted'
                        }`}
                      >
                        🌐 Без папки (Корень)
                      </div>

                      {filteredFolders.map((f) => (
                        <div
                          key={f.id}
                          onClick={() => {
                            setFolderId(f.id);
                            setIsFolderPickerOpen(false);
                          }}
                          className={`p-2 rounded-xl cursor-pointer transition-colors truncate flex items-center justify-between ${
                            folderId === f.id ? 'bg-theme-primary text-white font-bold' : 'hover:bg-white/10 text-theme-text'
                          }`}
                        >
                          <span className="truncate">📁 {f.name}</span>
                          {f.parentId && <span className="text-[10px] opacity-60 ml-1">↳ подпапка</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Packages Section */}
            {(activeTab === 'all' || activeTab === 'packages') && (
              <div className="p-3.5 sm:p-4 rounded-2xl bg-theme-surface border border-theme-border space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-theme-primary flex items-center gap-1.5">
                  <Terminal className="w-4 h-4" /> Команды установки пакетов / Зависимости
                </label>
                <textarea
                  rows={2}
                  placeholder="npm i @nestjs/jwt passport-jwt || cargo add tokio"
                  value={packages}
                  onChange={(e) => setPackages(e.target.value)}
                  className="w-full ios-glass-input font-mono text-xs p-3 rounded-xl resize-none"
                />
              </div>
            )}

            {/* Theory Section */}
            {(activeTab === 'all' || activeTab === 'theory') && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-theme-muted flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-theme-primary" /> Теория (Markdown)
                </label>
                <textarea
                  rows={6}
                  placeholder="### Что это такое?&#10;Краткое объяснение сути...&#10;&#10;### Архитектура:&#10;1. Шаг 1&#10;2. Шаг 2"
                  value={theory}
                  onChange={(e) => setTheory(e.target.value)}
                  className="w-full ios-glass-input font-sans text-sm p-3.5 rounded-2xl resize-none"
                />
              </div>
            )}

            {/* Multi-File Code Practice Section */}
            {(activeTab === 'all' || activeTab === 'code') && (
              <div className="space-y-3 p-3.5 sm:p-4 rounded-2xl bg-theme-surface border border-theme-border">
                {/* File Tabs Management */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-theme-border pb-3">
                  <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-theme-primary mr-2 flex items-center gap-1">
                      <FileCode className="w-4 h-4" /> Файлы:
                    </span>

                    {files.map((file, idx) => {
                      const isActive = idx === activeFileTab;
                      return (
                        <div
                          key={idx}
                          onClick={() => setActiveFileTab(idx)}
                          className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-mono cursor-pointer transition-all ${
                            isActive
                              ? 'bg-theme-primary text-white font-bold shadow-glow-sm'
                              : 'bg-white/5 text-neutral-400 hover:text-white border border-theme-border'
                          }`}
                        >
                          <span>{file.fileName || `file-${idx + 1}`}</span>
                          {files.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveFile(idx);
                              }}
                              className="hover:text-red-300 ml-1"
                              title="Удалить файл"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={handleAddFile}
                      className="ios-glass-btn flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold text-theme-primary hover:border-theme-primary"
                      title="Добавить еще один файл кода"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Файл</span>
                    </button>
                  </div>
                </div>

                {/* Active File Settings */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-theme-muted font-mono">Файл:</span>
                    <input
                      type="text"
                      placeholder="main.rs, auth.service.ts..."
                      value={currentFile.fileName}
                      onChange={(e) => updateCurrentFile({ fileName: e.target.value })}
                      className="ios-glass-input px-3 py-1.5 rounded-xl text-xs font-mono w-36 sm:w-44 font-semibold"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-theme-muted font-mono">Язык:</span>
                    <input
                      type="text"
                      placeholder="rust, ts, python..."
                      value={currentFile.codeLanguage}
                      onChange={(e) => updateCurrentFile({ codeLanguage: e.target.value })}
                      list="modal-languages-datalist"
                      className="ios-glass-input px-3 py-1.5 rounded-xl text-xs font-mono w-28 sm:w-36 uppercase text-theme-primary font-bold"
                    />
                    <datalist id="modal-languages-datalist">
                      {POPULAR_LANGUAGES.map((lang) => (
                        <option key={lang} value={lang} />
                      ))}
                    </datalist>
                  </div>
                </div>

                {/* Quick Color Tag Helper Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-black/40 border border-white/5 text-[11px]">
                  <span className="text-neutral-400 flex items-center gap-1 font-mono">
                    <Highlighter className="w-3 h-3 text-yellow-400" /> Выделите текст и нажмите цвет:
                  </span>
                  {[
                    { id: 'yellow', label: 'Желтый', color: '#fde047' },
                    { id: 'green', label: 'Зеленый', color: '#86efac' },
                    { id: 'cyan', label: 'Циан', color: '#67e8f9' },
                    { id: 'purple', label: 'Фиолетовый', color: '#d8b4fe' },
                    { id: 'red', label: 'Красный', color: '#fca5a5' },
                    { id: 'orange', label: 'Оранжевый', color: '#fdba74' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => insertColorTagToSelection(c.id)}
                      className="px-2 py-0.5 rounded-lg border border-white/10 hover:border-white/30 transition-all flex items-center gap-1 text-[10px] font-mono"
                      style={{ color: c.color }}
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                      +{c.label}
                    </button>
                  ))}
                </div>

                <textarea
                  ref={codeTextareaRef}
                  rows={9}
                  placeholder="// Код файла... Выделите любое слово и нажмите цвет выше, чтобы обернуть в <span class='hl-yellow'>слово</span> и сохранить!"
                  value={currentFile.code}
                  onChange={(e) => updateCurrentFile({ code: e.target.value })}
                  className="w-full ios-glass-input font-mono text-xs p-3.5 rounded-2xl resize-none"
                />
              </div>
            )}

            {/* Notes & Tags */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-theme-muted">
                  Важные заметки & Подводные камни
                </label>
                <textarea
                  rows={3}
                  placeholder="> [!WARNING]&#10;> Важная информация"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full ios-glass-input text-xs p-3 rounded-2xl resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-theme-muted flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-theme-primary" /> Теги (через запятую)
                </label>
                <input
                  type="text"
                  placeholder="rust, async, memory, tokio"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="w-full ios-glass-input px-3.5 py-2.5 rounded-2xl text-xs"
                />
              </div>
            </div>
          </form>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-theme-border bg-theme-surface">
            <button onClick={onClose} className="ios-glass-btn px-4 py-2 rounded-xl text-xs font-semibold">
              Отмена
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="ios-glass-primary flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-bold disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {isSubmitting ? 'Сохранение...' : documentToEdit ? 'Сохранить изменения' : 'Создать документ'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
