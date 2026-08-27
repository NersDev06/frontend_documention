'use client';

import React from 'react';
import {
  Folder,
  FolderOpen,
  FileText,
  Server,
  Shield,
  Zap,
  Radio,
  Database,
  Palette,
  Layout,
  Code,
  Terminal,
  Cpu,
  Layers,
  Globe,
  Lock,
  Box,
  Share2,
} from 'lucide-react';

const ICON_MAP: { [key: string]: React.ComponentType<{ className?: string }> } = {
  Folder,
  FolderOpen,
  FileText,
  Server,
  Shield,
  Zap,
  Radio,
  Database,
  Palette,
  Layout,
  Code,
  Terminal,
  Cpu,
  Layers,
  Globe,
  Lock,
  Box,
  Share2,
};

export function IconRenderer({ name, className = 'w-4 h-4' }: { name?: string; className?: string }) {
  if (!name) return <Folder className={className} />;
  const Component = ICON_MAP[name] || Folder;
  return <Component className={className} />;
}
