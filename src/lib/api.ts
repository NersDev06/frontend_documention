import { DocumentItem, FolderItem, TagItem } from '../types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

// Fallback in-memory initial state for zero-latency local fallback
let mockFolders: FolderItem[] = [
  {
    id: 'f-1',
    name: 'Frontend & Architecture',
    icon: 'Layout',
    order: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    children: [
      {
        id: 'f-1-1',
        name: 'Next.js & React',
        icon: 'Zap',
        parentId: 'f-1',
        order: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        documents: [],
      },
      {
        id: 'f-1-2',
        name: 'Styling & Motion',
        icon: 'Palette',
        parentId: 'f-1',
        order: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        documents: [],
      },
    ],
  },
  {
    id: 'f-2',
    name: 'Backend & Microservices',
    icon: 'Server',
    order: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    children: [
      {
        id: 'f-2-1',
        name: 'Security & Auth',
        icon: 'Shield',
        parentId: 'f-2',
        order: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        documents: [],
      },
      {
        id: 'f-2-2',
        name: 'Real-Time & Events',
        icon: 'Radio',
        parentId: 'f-2',
        order: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        documents: [],
      },
    ],
  },
  {
    id: 'f-3',
    name: 'Databases & Neon',
    icon: 'Database',
    order: 3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    children: [],
  },
];

let mockDocs: DocumentItem[] = [
  {
    id: 'doc-1',
    title: 'JWT Authentication & Refresh Token Flow',
    slug: 'jwt-auth-refresh-tokens',
    folderId: 'f-2-1',
    packages: 'npm i @nestjs/jwt @nestjs/passport passport passport-jwt bcryptjs\nnpm i -D @types/passport-jwt @types/bcryptjs',
    theory: `### Что такое JWT Аутентификация?
JSON Web Tokens (JWT) — это современный стандарт (RFC 7519) для безопасной передачи данных между клиентом и сервером в виде компактного JSON объекта.

### Преимущества stateless подхода:
Вместо хранения миллионов сессий в оперативной памяти сервера или Redis, JWT содержит в себе зашифрованные данные пользователя и подписан криптографическим ключом сервера.

### Двухтокенная архитектура (Access + Refresh):
1. **Access Token (15 минут)**: Короткоживущий токен, передается в заголовке \`Authorization: Bearer <token>\`.
2. **Refresh Token (7-30 дней)**: Долгоживущий токен, хранится в безопасной \`httpOnly\` Cookie. Используется для тихого обновления Access токена без повторного ввода логина/пароля.
3. **Отзыв токенов**: Хэш активного refresh токена сохраняется в базе данных для возможности удаленного логаута со всех устройств.`,
    codePractice: `import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  async generateTokenPair(userId: string, email: string) {
    const payload = { sub: userId, email };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_ACCESS_SECRET || 'access-secret-12345',
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret-67890',
        expiresIn: '7d',
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: 900,
    };
  }

  async verifyRefreshToken(token: string) {
    try {
      return await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret-67890',
      });
    } catch {
      throw new UnauthorizedException('Недействительный или истекший refresh токен');
    }
  }
}`,
    fileName: 'auth.service.ts',
    codeLanguage: 'typescript',
    notes: `> [!IMPORTANT]
> **Чеклист безопасности:**
> 1. Никогда не сохраняйте пароли или конфиденциальные данные в полезной нагрузке (payload) JWT!
> 2. Для Refresh токенов всегда выставляйте флаги: **httpOnly: true**, **secure: true**, **sameSite: 'strict'** для защиты от XSS и CSRF атак.`,
    tags: 'auth,jwt,security,nestjs,tokens,backend',
    order: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'doc-2',
    title: 'Next.js 15 Server Actions & Кэширование',
    slug: 'nextjs-server-actions-revalidation',
    folderId: 'f-1-1',
    packages: 'npm i next@latest react@latest react-dom@latest zod server-only\nnpm i -D @types/react',
    theory: `### Зачем нужны Server Actions?
Server Actions позволяют вызывать асинхронные серверные функции напрямую из компонентов без ручного создания API роутов (\`/api/...\`).

### Управление кэшем:
- \`revalidatePath(path)\`: Мгновенно инвалидирует кэш страницы по URL.
- \`revalidateTag(tag)\`: Инвалидирует только запросы с определенным тегом кэша.`,
    codePractice: `'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';

const CreatePostSchema = z.object({
  title: z.string().min(3, 'Слишком короткий заголовок'),
  content: z.string().min(10, 'Слишком короткий текст'),
});

export async function createPostAction(prevState: any, formData: FormData) {
  const parsed = CreatePostSchema.safeParse({
    title: formData.get('title'),
    content: formData.get('content'),
  });

  if (!parsed.success) {
    return { success: false, errors: parsed.error.flatten().fieldErrors };
  }

  // Запись в базу данных
  await fetch('http://localhost:4000/api/documents', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed.data),
  });

  // Сброс кэша
  revalidatePath('/docs');
  revalidateTag('documents');

  return { success: true, message: 'Документ успешно создан!' };
}`,
    fileName: 'actions/posts.ts',
    codeLanguage: 'typescript',
    notes: `> [!TIP]
> Используйте хуки \`useActionState\` и \`useOptimistic\` в клиентских компонентах для мгновенного отклика интерфейса без ожидания ответа сервера.`,
    tags: 'nextjs,react,server-actions,cache,frontend',
    order: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'doc-3',
    title: 'iOS Liquid Glassmorphism & Микроанимации',
    slug: 'ios-glassmorphism-tailwind',
    folderId: 'f-1-2',
    packages: 'npm i clsx tailwind-merge framer-motion lucide-react',
    theory: `### Секреты стеклянного дизайна Apple iOS:
1. **Многослойный Blur**: Сочетание \`backdrop-blur(16px)\` и легкого \`backdrop-saturate(180%)\`.
2. **Светоотражающая граница**: Тонкий полупрозрачный градиент (\`border-white/15\`), имитирующий скошенные грани стекла.
3. **Физика пружины (Spring)**: Плавное сжатие при клике и мягкое парение при наведении.`,
    codePractice: `import React from 'react';
import { motion } from 'framer-motion';

export function GlassButton({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <motion.button
      whileHover={{ scale: 1.03, y: -1 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      onClick={onClick}
      className="relative px-5 py-2.5 rounded-2xl font-medium text-sm bg-white/10 backdrop-blur-xl border border-white/20 shadow-glass hover:border-red-500/50 transition-all overflow-hidden group"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-full duration-700 transition-transform" />
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </motion.button>
  );
}`,
    fileName: 'GlassButton.tsx',
    codeLanguage: 'typescript',
    notes: `> [!NOTE]
> Убедитесь, что родительский контейнер имеет фон с текстурой или градиентом, чтобы эффект матового стекла был визуально заметен.`,
    tags: 'glassmorphism,css,tailwind,framer-motion,ui,ios',
    order: 3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'doc-4',
    title: 'Prisma ORM & Neon Serverless PostgreSQL',
    slug: 'prisma-neon-postgres-setup',
    folderId: 'f-3',
    packages: 'npm i @prisma/client @neondatabase/serverless\nnpm i -D prisma',
    theory: `### Почему Neon идеален для Serverless?
Классический Postgres перегружается, когда сотни бессерверных функций открывают параллельные TCP соединения. Neon предоставляет встроенный PgBouncer Connection Pooler из коробки с нулевой настройкой.

### Как настроить:
- Используйте Pooled connection string для запросов из приложения.
- Используйте Direct connection string для выполнения миграций Prisma.`,
    codePractice: `// backend/src/prisma/prisma.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}`,
    fileName: 'prisma.service.ts',
    codeLanguage: 'typescript',
    notes: `> [!TIP]
> В строке подключения в \`.env\` добавьте \`?sslmode=require&pgbouncer=true\` для максимальной стабильности.`,
    tags: 'prisma,database,neon,postgres,backend,orm',
    order: 4,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export async function fetchTree(): Promise<{ tree: FolderItem[]; allFolders: FolderItem[]; rootDocuments: DocumentItem[] }> {
  try {
    const res = await fetch(`${API_BASE}/api/folders/tree`, { cache: 'no-store' });
    if (!res.ok) throw new Error('API offline');
    const data = await res.json();
    return data;
  } catch {
    // Return structured mock
    return {
      tree: mockFolders,
      allFolders: mockFolders,
      rootDocuments: [],
    };
  }
}

export async function fetchDocuments(params?: { folderId?: string; tag?: string; search?: string }): Promise<DocumentItem[]> {
  try {
    const query = new URLSearchParams();
    if (params?.folderId) query.set('folderId', params.folderId);
    if (params?.tag) query.set('tag', params.tag);
    if (params?.search) query.set('search', params.search);

    const res = await fetch(`${API_BASE}/api/documents?${query.toString()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('API offline');
    return await res.json();
  } catch {
    let list = [...mockDocs];
    if (params?.folderId) {
      list = list.filter((d) => d.folderId === params.folderId);
    }
    if (params?.tag) {
      list = list.filter((d) => d.tags?.toLowerCase().includes(params.tag!.toLowerCase()));
    }
    if (params?.search) {
      const s = params.search.toLowerCase();
      list = list.filter((d) =>
        d.title.toLowerCase().includes(s) ||
        d.theory.toLowerCase().includes(s) ||
        d.tags?.toLowerCase().includes(s) ||
        d.packages?.toLowerCase().includes(s)
      );
    }
    return list;
  }
}

export async function fetchDocumentById(id: string): Promise<DocumentItem | null> {
  try {
    const res = await fetch(`${API_BASE}/api/documents/${id}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('API offline');
    return await res.json();
  } catch {
    return mockDocs.find((d) => d.id === id) || null;
  }
}

export async function fetchTags(): Promise<TagItem[]> {
  try {
    const res = await fetch(`${API_BASE}/api/documents/tags`, { cache: 'no-store' });
    if (!res.ok) throw new Error('API offline');
    return await res.json();
  } catch {
    const tagMap: { [t: string]: number } = {};
    mockDocs.forEach((d) => {
      d.tags?.split(',').forEach((t) => {
        const clean = t.trim();
        if (clean) tagMap[clean] = (tagMap[clean] || 0) + 1;
      });
    });
    return Object.entries(tagMap).map(([name, count]) => ({ name, count }));
  }
}

export async function createDocument(data: Partial<DocumentItem>): Promise<DocumentItem> {
  try {
    const res = await fetch(`${API_BASE}/api/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create doc');
    return await res.json();
  } catch {
    const newDoc: DocumentItem = {
      id: 'doc-' + Date.now(),
      title: data.title || 'Новый документ',
      slug: data.slug || 'new-doc',
      packages: data.packages || '',
      theory: data.theory || '',
      codePractice: data.codePractice || '',
      codeLanguage: data.codeLanguage || 'typescript',
      fileName: data.fileName || 'index.ts',
      notes: data.notes || '',
      tags: data.tags || '',
      folderId: data.folderId || null,
      order: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockDocs.push(newDoc);
    return newDoc;
  }
}

export async function updateDocument(id: string, data: Partial<DocumentItem>): Promise<DocumentItem> {
  try {
    const res = await fetch(`${API_BASE}/api/documents/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update doc');
    return await res.json();
  } catch {
    const idx = mockDocs.findIndex((d) => d.id === id);
    if (idx !== -1) {
      mockDocs[idx] = { ...mockDocs[idx], ...data, updatedAt: new Date().toISOString() };
      return mockDocs[idx];
    }
    throw new Error('Doc not found');
  }
}

export async function deleteDocument(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/documents/${id}`, { method: 'DELETE' });
    return res.ok;
  } catch {
    mockDocs = mockDocs.filter((d) => d.id !== id);
    return true;
  }
}

export async function createFolder(data: { name: string; icon?: string; parentId?: string | null }): Promise<FolderItem> {
  try {
    const res = await fetch(`${API_BASE}/api/folders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create folder');
    return await res.json();
  } catch {
    const newFolder: FolderItem = {
      id: 'f-' + Date.now(),
      name: data.name,
      icon: data.icon || 'Folder',
      parentId: data.parentId || null,
      order: 0,
      children: [],
      documents: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockFolders.push(newFolder);
    return newFolder;
  }
}

export async function deleteFolder(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/folders/${id}`, { method: 'DELETE' });
    return res.ok;
  } catch {
    mockFolders = mockFolders.filter((f) => f.id !== id);
    return true;
  }
}
