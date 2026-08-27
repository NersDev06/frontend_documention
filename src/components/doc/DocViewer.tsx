'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Terminal,
  Copy,
  Check,
  Edit3,
  Trash2,
  Tag,
  BookOpen,
  FileCode,
  AlertTriangle,
  Folder,
  Sparkles,
  Highlighter,
  Plus,
  Save,
} from 'lucide-react';
import { DocumentItem, CodeFile } from '../../types';
import { CodeHighlighter } from './CodeHighlighter';
import { updateDocument } from '../../lib/api';

interface Props {
  doc: DocumentItem | null;
  onEdit: (doc: DocumentItem) => void;
  onDelete: (id: string) => void;
  onOpenImport: () => void;
}

type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun';

export function DocViewer({ doc, onEdit, onDelete, onOpenImport }: Props) {
  const [activePkgManager, setActivePkgManager] = useState<PackageManager>('npm');
  const [copiedPkg, setCopiedPkg] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Multi-file code tabs state
  const [activeFileIndex, setActiveFileIndex] = useState(0);

  // Live permanent keyword highlighter state
  const [highlightInput, setHighlightInput] = useState('');
  const [selectedHighlightColor, setSelectedHighlightColor] = useState('yellow');
  const [isHighlightBarOpen, setIsHighlightBarOpen] = useState(false);
  const [isSavingHighlight, setIsSavingHighlight] = useState(false);

  useEffect(() => {
    setActiveFileIndex(0);
  }, [doc?.id]);

  if (!doc) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 text-center min-h-[50vh] pb-24 md:pb-12">
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-3xl flex items-center justify-center bg-theme-surface border border-theme-border text-theme-muted mb-4 shadow-glass">
          <BookOpen className="w-7 h-7 sm:w-8 sm:h-8 opacity-50 text-theme-primary" />
        </div>
        <h3 className="text-lg sm:text-2xl font-bold text-theme-text mb-2">Выберите документ или создайте новый</h3>
        <p className="text-xs sm:text-sm text-theme-muted max-w-md mb-6 leading-relaxed">
          Используйте интерактивный граф знаний или дерево папок слева, либо загрузите данные через JSON Импорт.
        </p>
        <button
          onClick={onOpenImport}
          className="ios-glass-primary flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold shadow-glow"
        >
          <Sparkles className="w-4 h-4" />
          JSON Импорт
        </button>
      </div>
    );
  }

  // Construct files array (supports multi-file or fallback to single doc practice code)
  const files: CodeFile[] = doc.codeFiles && doc.codeFiles.length > 0
    ? doc.codeFiles
    : [
        {
          fileName: doc.fileName || 'index.ts',
          codeLanguage: doc.codeLanguage || 'typescript',
          code: doc.codePractice || '// Код отсутствует',
        },
      ];

  const currentFile = files[activeFileIndex] || files[0];

  const formatPackageCommand = (rawCommand: string, manager: PackageManager) => {
    if (!rawCommand) return '';
    const lines = rawCommand.split('\n');
    return lines
      .map((line) => {
        let l = line.trim();
        if (manager === 'npm') return l;
        if (manager === 'pnpm') {
          return l
            .replace(/^npm i -D\s+/g, 'pnpm add -D ')
            .replace(/^npm i --save-dev\s+/g, 'pnpm add -D ')
            .replace(/^npm i\s+/g, 'pnpm add ')
            .replace(/^npm install\s+/g, 'pnpm add ');
        }
        if (manager === 'yarn') {
          return l
            .replace(/^npm i -D\s+/g, 'yarn add -D ')
            .replace(/^npm i --save-dev\s+/g, 'yarn add -D ')
            .replace(/^npm i\s+/g, 'yarn add ')
            .replace(/^npm install\s+/g, 'yarn add ');
        }
        if (manager === 'bun') {
          return l
            .replace(/^npm i -D\s+/g, 'bun add -d ')
            .replace(/^npm i --save-dev\s+/g, 'bun add -d ')
            .replace(/^npm i\s+/g, 'bun add ')
            .replace(/^npm install\s+/g, 'bun add ');
        }
        return l;
      })
      .join('\n');
  };

  const currentPkgCommand = formatPackageCommand(doc.packages || '', activePkgManager);

  const handleCopyPkg = () => {
    navigator.clipboard.writeText(currentPkgCommand);
    setCopiedPkg(true);
    setTimeout(() => setCopiedPkg(false), 2000);
  };

  const handleCopyCode = () => {
    // Strip HTML <span> and bracket [color:word] tags for clean executable code
    let cleanCode = currentFile.code || '';
    cleanCode = cleanCode.replace(/<span[^>]*>(.*?)<\/span>/g, '$1');
    cleanCode = cleanCode.replace(/\[(yellow|green|cyan|purple|red|orange|blue|#[0-9a-fA-F]{3,6}):(.*?)\]/g, '$2');

    navigator.clipboard.writeText(cleanCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Permanently wrap words in span tags and save to DB
  const handlePermanentlyHighlightWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!highlightInput.trim()) return;

    const word = highlightInput.trim();
    const regex = new RegExp(`(?<!<span[^>]*>)(${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![^<]*</span>)`, 'g');
    const wrappedCode = currentFile.code.replace(regex, `<span class="hl-${selectedHighlightColor}">$1</span>`);

    if (wrappedCode === currentFile.code) {
      alert(`Слово "${word}" не найдено в текущем файле кода`);
      return;
    }

    try {
      setIsSavingHighlight(true);
      if (doc.codeFiles && doc.codeFiles.length > 0) {
        const updatedFiles = [...doc.codeFiles];
        updatedFiles[activeFileIndex] = { ...currentFile, code: wrappedCode };
        await updateDocument(doc.id, {
          codeFiles: updatedFiles,
          codePractice: updatedFiles[0]?.code || wrappedCode,
        });
      } else {
        await updateDocument(doc.id, {
          codePractice: wrappedCode,
        });
      }
      currentFile.code = wrappedCode;
      setHighlightInput('');
      setIsHighlightBarOpen(false);
    } catch {
      //
    } finally {
      setIsSavingHighlight(false);
    }
  };

  const tagList = doc.tags?.split(',').map((t) => t.trim()).filter(Boolean) || [];

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-6 md:p-8 max-w-5xl mx-auto space-y-4 sm:space-y-6 pb-28 md:pb-12 w-full">
      {/* 1. Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl ios-glass-card space-y-3 sm:space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-theme-muted">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 truncate">
            <Folder className="w-3.5 h-3.5 text-theme-primary shrink-0" />
            <span className="truncate">{doc.folder?.name || 'Корень'}</span>
            <span>/</span>
            <span className="text-theme-text font-semibold truncate">{doc.title}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => onEdit(doc)}
              className="ios-glass-btn flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:border-theme-primary"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Редактировать</span>
            </button>

            <button
              onClick={() => {
                if (confirm('Вы уверены, что хотите удалить этот документ?')) {
                  onDelete(doc.id);
                }
              }}
              className="ios-glass-btn flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-red-400 hover:border-red-500/50 hover:bg-red-500/10"
              title="Удалить"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-theme-text tracking-tight leading-tight">
          {doc.title}
        </h1>

        {tagList.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {tagList.map((tag, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-xl bg-theme-primary/10 text-theme-primary border border-theme-primary/20 text-[11px] sm:text-xs font-medium flex items-center gap-1"
              >
                <Tag className="w-3 h-3" />
                {tag}
              </span>
            ))}
          </div>
        )}
      </motion.div>

      {/* 2. Package Installation Terminal */}
      {doc.packages && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-2xl sm:rounded-3xl overflow-hidden border border-theme-border bg-theme-terminal shadow-xl"
        >
          <div className="flex flex-wrap items-center justify-between px-3.5 py-2.5 sm:px-4 sm:py-3 border-b border-theme-border/60 bg-black/40 gap-2">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-red-500/80 inline-block" />
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-yellow-500/80 inline-block" />
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-green-500/80 inline-block" />
              </div>

              <span className="text-[11px] sm:text-xs font-mono font-semibold text-neutral-400 flex items-center gap-1.5 ml-1">
                <Terminal className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-theme-primary" />
                Установка пакетов
              </span>
            </div>

            <div className="flex items-center gap-1 p-0.5 sm:p-1 rounded-xl bg-neutral-900/80 border border-neutral-800 text-[10px] sm:text-xs font-mono">
              {(['npm', 'pnpm', 'yarn', 'bun'] as PackageManager[]).map((pkg) => (
                <button
                  key={pkg}
                  onClick={() => setActivePkgManager(pkg)}
                  className={`px-2.5 py-0.5 rounded-lg transition-all ${
                    activePkgManager === pkg
                      ? 'bg-theme-primary text-white font-bold shadow-sm'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {pkg}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 sm:p-5 flex items-center justify-between gap-3 font-mono text-xs sm:text-sm">
            <div className="flex items-start gap-2 min-w-0 flex-1 overflow-x-auto">
              <span className="text-theme-primary select-none font-bold mt-0.5">$</span>
              <pre className="text-neutral-200 overflow-x-auto whitespace-pre-wrap leading-relaxed text-xs sm:text-sm">
                {currentPkgCommand}
              </pre>
            </div>

            <button
              onClick={handleCopyPkg}
              className="ios-glass-btn flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-mono text-neutral-300 hover:text-white shrink-0"
              title="Скопировать команду"
            >
              {copiedPkg ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copiedPkg ? 'Скопировано!' : 'Copy'}</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* 3. Theory Section */}
      {doc.theory && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-4 sm:p-6 md:p-7 rounded-2xl sm:rounded-3xl ios-glass-card space-y-3"
        >
          <div className="flex items-center gap-2 pb-2.5 border-b border-theme-border text-xs font-bold uppercase tracking-wider text-theme-primary">
            <BookOpen className="w-4 h-4" />
            <span>Теория & Концепция</span>
          </div>

          <div className="doc-markdown text-xs sm:text-sm leading-relaxed text-theme-text/90 whitespace-pre-line">
            {doc.theory}
          </div>
        </motion.div>
      )}

      {/* 4. Practical Code Section with Multi-File Tabs */}
      {currentFile && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="vscode-block rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl"
        >
          {/* Header with Multi-File Tabs */}
          <div className="vscode-header flex-wrap gap-2 items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto max-w-full">
              {/* Window dots */}
              <div className="flex items-center gap-1.5 shrink-0 pr-1">
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-red-500/70 inline-block" />
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-yellow-500/70 inline-block" />
                <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-green-500/70 inline-block" />
              </div>

              {/* Multi-File Tab List */}
              <div className="flex items-center gap-1 overflow-x-auto py-0.5">
                {files.map((file, fIdx) => {
                  const isTabActive = fIdx === activeFileIndex;
                  return (
                    <button
                      key={fIdx}
                      onClick={() => setActiveFileIndex(fIdx)}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-xs font-mono transition-all shrink-0 ${
                        isTabActive
                          ? 'bg-[#0c0e12] border-t-2 border-theme-primary text-theme-text font-bold shadow-md'
                          : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/5'
                      }`}
                    >
                      <FileCode className={`w-3.5 h-3.5 ${isTabActive ? 'text-theme-primary' : 'text-neutral-500'}`} />
                      <span>{file.fileName || `file-${fIdx + 1}`}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Custom Word Highlighter Button */}
              <button
                onClick={() => setIsHighlightBarOpen((prev) => !prev)}
                className={`ios-glass-btn flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-mono transition-colors ${
                  isHighlightBarOpen ? 'border-theme-primary text-theme-primary' : 'text-neutral-400'
                }`}
                title="Покрасить ключевые слова и сохранить в файл"
              >
                <Highlighter className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Покрасить слово</span>
              </button>

              <span className="text-[10px] sm:text-[11px] font-mono text-neutral-400 uppercase font-semibold px-2 py-0.5 rounded-md bg-white/5 border border-theme-border">
                {currentFile.codeLanguage || 'code'}
              </span>

              <button
                onClick={handleCopyCode}
                className="ios-glass-btn flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-mono text-neutral-300 hover:text-white"
                title="Скопировать чистый исполняемый код без тегов"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{copiedCode ? 'Скопировано!' : 'Копировать'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Word Coloring Bar that saves directly into the code */}
          {isHighlightBarOpen && (
            <div className="px-4 py-2.5 bg-black/60 border-b border-theme-border/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <form onSubmit={handlePermanentlyHighlightWord} className="flex items-center gap-2 flex-1 min-w-[220px]">
                <span className="text-neutral-400 flex items-center gap-1">
                  <Highlighter className="w-3.5 h-3.5 text-yellow-400" /> Слово для подсветки:
                </span>
                <input
                  type="text"
                  placeholder="например: async, return, struct, jwt..."
                  value={highlightInput}
                  onChange={(e) => setHighlightInput(e.target.value)}
                  className="ios-glass-input px-2.5 py-1 rounded-xl text-xs font-mono flex-1 max-w-xs"
                />

                {/* Color Selector */}
                <div className="flex items-center gap-1">
                  {[
                    { id: 'yellow', color: '#fde047' },
                    { id: 'green', color: '#86efac' },
                    { id: 'cyan', color: '#67e8f9' },
                    { id: 'purple', color: '#d8b4fe' },
                    { id: 'red', color: '#fca5a5' },
                    { id: 'orange', color: '#fdba74' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedHighlightColor(c.id)}
                      className={`w-4 h-4 rounded-full border transition-transform ${
                        selectedHighlightColor === c.id ? 'scale-125 border-white ring-1 ring-white' : 'border-transparent opacity-70'
                      }`}
                      style={{ backgroundColor: c.color }}
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={isSavingHighlight}
                  className="ios-glass-primary px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1"
                >
                  <Save className="w-3 h-3" />
                  <span>{isSavingHighlight ? 'Сохранение...' : 'Покрасить & Сохранить'}</span>
                </button>
              </form>
            </div>
          )}

          {/* Code Content */}
          <div className="p-3 sm:p-5 overflow-x-auto text-xs sm:text-sm font-mono leading-relaxed bg-[#0c0e12]">
            <CodeHighlighter
              code={currentFile.code}
              language={currentFile.codeLanguage}
            />
          </div>
        </motion.div>
      )}

      {/* 5. Gotchas & Notes Card */}
      {doc.notes && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-amber-500/10 border border-amber-500/25 space-y-2 text-xs leading-relaxed"
        >
          <div className="flex items-center gap-2 font-bold text-amber-400 uppercase tracking-wider text-[11px] sm:text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Важные заметки & Подводные камни</span>
          </div>
          <div className="doc-markdown text-theme-text/90 whitespace-pre-line pl-5 sm:pl-6 text-xs sm:text-sm">
            {doc.notes}
          </div>
        </motion.div>
      )}
    </div>
  );
}
