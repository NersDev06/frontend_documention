'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check, FileJson, FileCode, AlertCircle, Layers } from 'lucide-react';
import { createDocument, createFolder } from '../../lib/api';
import { DocumentItem, FolderItem } from '../../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  folders: FolderItem[];
  onDocCreated: (doc: DocumentItem) => void;
}

const PROMPT_TEMPLATE = (topic: string) => `Напиши полную и практичную документацию по теме: "${topic || '<НАЗВАНИЕ ТЕМЫ>'}".
Ответь ТОЛЬКО в формате JSON со следующей структурой:

{
  "title": "Точное название темы",
  "folderName": "Категория/папка (например: Rust, Frontend, Backend, Auth, Базы данных)",
  "packages": "Команда установки пакетов (например: npm i @nestjs/jwt passport-jwt || cargo add serde tokio)",
  "theory": "Подробная, понятная и не душная теория в markdown (что это, зачем нужно, ключевая концепция, по пунктам)",
  "codePractice": "Полный рабочий код с типами и комментариями (готовый для продакшена)",
  "fileName": "Имя файла (например: auth.service.ts или main.rs)",
  "codeLanguage": "typescript",
  "notes": "Важные нюансы, безопасность, подводные камни в markdown",
  "tags": "auth,jwt,security,nestjs"
}`;

const SAMPLE_PRESETS = [
  {
    name: 'Rust Memory & Ownership',
    json: {
      title: 'Rust Ownership, Borrowing & Lifetimes',
      folderName: 'Rust Architecture',
      packages: 'cargo add tokio serde serde_json',
      theory: `### Что такое Ownership в Rust?
Ownership (владение) — уникальная система управления памятью без Garbage Collector и без ручного \`free()\`.

### Три правила владения:
1. Каждое значение в Rust имеет переменную, которая называется его **владельцем**.
2. В один момент времени у значения может быть **только один владелец**.
3. Когда владелец выходит из области видимости (\`scope\`), значение автоматически удаляется.`,
      codePractice: `use std::sync::Arc;
use tokio::sync::Mutex;

#[derive(Debug, Clone)]
pub struct AppState {
    pub counter: Arc<Mutex<i32>>,
}

#[tokio::main]
async fn main() {
    let state = AppState {
        counter: Arc::new(Mutex::new(0)),
    };

    let state_clone = state.clone();
    let handle = tokio::spawn(async move {
        let mut num = state_clone.counter.lock().await;
        *num += 1;
        println!("[yellow:Счетчик увеличен]: {}", *num);
    });

    handle.await.unwrap();
}`,
      fileName: 'main.rs',
      codeLanguage: 'rust',
      notes: `> [!TIP]
> Используйте \`Arc<T>\` для передачи владения между асинхронными потоками Tokio.`,
      tags: 'rust,ownership,memory,tokio,backend',
    },
  },
  {
    name: 'JWT & Refresh Tokens',
    json: {
      title: 'JWT Аутентификация & Refresh Токены',
      folderName: 'Security & Auth',
      packages: 'npm i @nestjs/jwt passport passport-jwt bcryptjs\nnpm i -D @types/passport-jwt @types/bcryptjs',
      theory: `### Что такое JWT?
JSON Web Token — компактный формат для безопасной передачи данных между клиентом и сервером.

### Двухтокенная схема:
1. **Access Token** — живет 15 минут, передается в заголовке \`Authorization: Bearer <token>\`.
2. **Refresh Token** — живет 7-30 дней, хранится в защищенной \`httpOnly\` куке.`,
      codePractice: `import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private jwtService: JwtService) {}

  async generateTokens(userId: string) {
    const payload = { sub: userId };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, { secret: process.env.ACCESS_SECRET, expiresIn: '15m' }),
      this.jwtService.signAsync(payload, { secret: process.env.REFRESH_SECRET, expiresIn: '7d' }),
    ]);
    return { accessToken, refreshToken };
  }
}`,
      fileName: 'auth.service.ts',
      codeLanguage: 'typescript',
      notes: `> [!IMPORTANT]
> Всегда ставьте флаги **httpOnly: true** и **secure: true** на куку с Refresh токеном!`,
      tags: 'auth,jwt,security,nestjs,tokens',
    },
  },
  {
    name: 'Redis Caching Flow',
    json: {
      title: 'Кэширование в Redis & Invalidation',
      folderName: 'Databases & Neon',
      packages: 'npm i ioredis cache-manager @types/ioredis',
      theory: `### Паттерн Cache-Aside:
1. Проверяем наличие ключа в Redis.
2. Если есть (Cache Hit) — сразу отдаем.
3. Если нет (Cache Miss) — делаем запрос в PostgreSQL, пишем в Redis с TTL и возвращаем клиенту.`,
      codePractice: `import { Injectable } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class CacheService {
  private redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

  async getOrSet<T>(key: string, fetchFn: () => Promise<T>, ttlSeconds = 300): Promise<T> {
    const cached = await this.redis.get(key);
    if (cached) return JSON.parse(cached);

    const freshData = await fetchFn();
    await this.redis.setex(key, ttlSeconds, JSON.stringify(freshData));
    return freshData;
  }
}`,
      fileName: 'cache.service.ts',
      codeLanguage: 'typescript',
      notes: `> [!TIP]
> Всегда задавайте TTL (время жизни кэша), чтобы избежать переполнения памяти.`,
      tags: 'redis,cache,performance,backend,database',
    },
  },
];

export function ChatGptImportModal({ isOpen, onClose, folders, onDocCreated }: Props) {
  const [topicPrompt, setTopicPrompt] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleCopyPrompt = () => {
    const prompt = PROMPT_TEMPLATE(topicPrompt.trim());
    navigator.clipboard.writeText(prompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const handleSelectPreset = (preset: (typeof SAMPLE_PRESETS)[0]) => {
    setJsonInput(JSON.stringify(preset.json, null, 2));
    setError(null);
  };

  const handleImport = async () => {
    setError(null);
    if (!jsonInput.trim()) {
      setError('Вставьте JSON скопированный из ChatGPT или внешнего источника');
      return;
    }

    try {
      setIsSubmitting(true);
      let cleaned = jsonInput.trim();
      cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

      const data = JSON.parse(cleaned);

      if (!data.title) {
        throw new Error('В JSON отсутствует обязательное поле "title"');
      }

      let targetFolderId: string | null = null;
      if (data.folderName) {
        const found = folders.find((f) => f.name.toLowerCase() === data.folderName.toLowerCase());
        if (found) {
          targetFolderId = found.id;
        } else {
          try {
            const newFolder = await createFolder({
              name: data.folderName,
              icon: 'Folder',
            });
            targetFolderId = newFolder.id;
          } catch {
            //
          }
        }
      }

      const doc = await createDocument({
        title: data.title,
        folderId: targetFolderId,
        packages: data.packages || '',
        theory: data.theory || 'Теория отсутствует',
        codePractice: data.codePractice || '// Код отсутствует',
        fileName: data.fileName || 'index.ts',
        codeLanguage: data.codeLanguage || 'typescript',
        notes: data.notes || '',
        tags: data.tags || '',
      });

      onDocCreated(doc);
      onClose();
    } catch (err: any) {
      setError(`Ошибка парсинга JSON: ${err.message || 'Проверьте структуру'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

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
          className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl sm:rounded-3xl ios-glass border border-theme-border shadow-2xl overflow-hidden z-10"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-theme-border bg-theme-surface">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl flex items-center justify-center bg-gradient-to-br from-theme-primary to-theme-accent text-white shadow-glow-sm">
                <FileJson className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-theme-text">JSON Импорт Документации</h2>
                <p className="text-[11px] sm:text-xs text-theme-muted">Вставьте JSON для автоматического создания статьи</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-theme-muted hover:text-theme-text hover:bg-theme-surfaceHover transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-6">
            {/* Step 1: Optional Prompt Generator */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-theme-surface border border-theme-border space-y-2.5 sm:space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-theme-primary flex items-center gap-1.5">
                  <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-theme-primary/20 flex items-center justify-center text-[10px]">1</span>
                  Генератор JSON-промпта
                </span>
                <button
                  onClick={handleCopyPrompt}
                  className="ios-glass-btn flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold"
                >
                  {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedPrompt ? 'Скопировано!' : 'Скопировать'}
                </button>
              </div>

              <input
                type="text"
                placeholder="Введите тему (например: Rust Smart Pointers, Docker Swarm...)"
                value={topicPrompt}
                onChange={(e) => setTopicPrompt(e.target.value)}
                className="w-full ios-glass-input px-3 py-2 rounded-xl text-xs sm:text-sm placeholder:text-neutral-500"
              />
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <span className="text-[11px] sm:text-xs text-theme-muted flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-theme-primary" /> Готовые JSON-примеры:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectPreset(preset)}
                    className="ios-glass-btn px-2.5 py-1 rounded-xl text-[11px] font-medium hover:border-theme-primary flex items-center gap-1.5"
                  >
                    <FileCode className="w-3 h-3 text-theme-primary" />
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Paste JSON */}
            <div className="space-y-1.5">
              <label className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-theme-primary flex items-center gap-1.5">
                <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-theme-primary/20 flex items-center justify-center text-[10px]">2</span>
                Вставьте JSON:
              </label>
              <textarea
                rows={7}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder={`{\n  "title": "Тема",\n  "folderName": "Rust",\n  "packages": "cargo add ...",\n  "theory": "...",\n  "codePractice": "...",\n  "fileName": "main.rs",\n  "codeLanguage": "rust",\n  "notes": "...",\n  "tags": "rust,backend"\n}`}
                className="w-full ios-glass-input font-mono text-xs p-3 rounded-2xl placeholder:text-neutral-600 focus:ring-1 focus:ring-theme-primary resize-none"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-theme-border bg-theme-surface">
            <button onClick={onClose} className="ios-glass-btn px-4 py-2 rounded-xl text-xs font-semibold">
              Отмена
            </button>
            <button
              onClick={handleImport}
              disabled={isSubmitting}
              className="ios-glass-primary flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50"
            >
              {isSubmitting ? (
                'Импорт...'
              ) : (
                <>
                  <FileJson className="w-4 h-4" />
                  Создать Документацию
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
