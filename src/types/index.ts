export interface CodeFile {
  id?: string;
  fileName: string;
  codeLanguage: string;
  code: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  slug?: string;
  packages?: string;
  theory: string;
  codePractice: string;
  codeLanguage?: string;
  fileName?: string;
  codeFiles?: CodeFile[];
  notes?: string;
  tags?: string;
  folderId?: string | null;
  folder?: {
    id: string;
    name: string;
    icon?: string;
  } | null;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface FolderItem {
  id: string;
  name: string;
  icon?: string;
  parentId?: string | null;
  children?: FolderItem[];
  documents?: DocumentItem[];
  order: number;
  createdAt: string;
  updatedAt: string;
  _count?: {
    documents: number;
    children: number;
  };
}

export interface TagItem {
  name: string;
  count: number;
}

export interface UserSettings {
  id: string;
  activeTheme: string;
  viewMode: 'graph' | 'tree';
  customConfig?: string;
  updatedAt?: string;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  description: string;
  previewBg: string;
  previewAccent: string;
  previewSurface: string;
  category: 'dark' | 'neon' | 'aesthetic';
}
