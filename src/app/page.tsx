'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '../components/navigation/Navbar';
import { SidebarTree } from '../components/navigation/SidebarTree';
import { MobileDrawer } from '../components/navigation/MobileDrawer';
import { MobileTabBar } from '../components/navigation/MobileTabBar';
import { DocViewer } from '../components/doc/DocViewer';
import { KnowledgeGraph } from '../components/graph/KnowledgeGraph';
import { SearchModal } from '../components/modals/SearchModal';
import { ChatGptImportModal } from '../components/modals/ChatGptImportModal';
import { DocEditorModal } from '../components/modals/DocEditorModal';
import { ThemePickerModal } from '../components/modals/ThemePickerModal';
import { useTheme } from '../context/ThemeContext';
import { fetchTree, fetchDocuments, fetchTags, deleteDocument } from '../lib/api';
import { FolderItem, DocumentItem, TagItem } from '../types';

export default function Home() {
  const { viewMode } = useTheme();

  // State
  const [tree, setTree] = useState<FolderItem[]>([]);
  const [allFolders, setAllFolders] = useState<FolderItem[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Responsive state
  const [mobileTab, setMobileTab] = useState<'graph' | 'tree' | 'doc'>('graph');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Modals
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isThemePickerOpen, setIsThemePickerOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [docToEdit, setDocToEdit] = useState<DocumentItem | null>(null);
  const [targetNewFolderId, setTargetNewFolderId] = useState<string | null>(null);

  // Load Data
  const loadData = useCallback(async () => {
    try {
      const [treeData, docsData, tagsData] = await Promise.all([
        fetchTree(),
        fetchDocuments({
          folderId: selectedFolderId || undefined,
          tag: selectedTag || undefined,
        }),
        fetchTags(),
      ]);

      setTree(treeData.tree || []);
      setAllFolders(treeData.allFolders || []);
      setDocuments(docsData || []);
      setTags(tagsData || []);

      setSelectedDoc((prev) => {
        if (prev && docsData.some((d) => d.id === prev.id)) {
          return docsData.find((d) => d.id === prev.id) || prev;
        }
        return docsData[0] || null;
      });
    } catch {
      //
    }
  }, [selectedFolderId, selectedTag]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Global Keyboard Shortcuts (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectDoc = (doc: DocumentItem) => {
    setSelectedDoc(doc);
    // On mobile screens, automatically switch to document view tab
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setMobileTab('doc');
    }
  };

  const handleSelectFolder = (folderId: string | null) => {
    setSelectedFolderId(folderId);
  };

  const handleSelectTag = (tag: string | null) => {
    setSelectedTag(tag);
  };

  const handleOpenNewDoc = (folderId?: string) => {
    setDocToEdit(null);
    setTargetNewFolderId(folderId || null);
    setIsEditorOpen(true);
  };

  const handleOpenEditDoc = (doc: DocumentItem) => {
    setDocToEdit(doc);
    setIsEditorOpen(true);
  };

  const handleDeleteDoc = async (id: string) => {
    await deleteDocument(id);
    setSelectedDoc(null);
    loadData();
  };

  const handleDocSaved = (savedDoc: DocumentItem) => {
    setSelectedDoc(savedDoc);
    loadData();
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setMobileTab('doc');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-theme-bg text-theme-text overflow-hidden">
      {/* Top Glass Navbar */}
      <Navbar
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenImport={() => setIsImportOpen(true)}
        onOpenNewDoc={() => handleOpenNewDoc()}
        onOpenThemePicker={() => setIsThemePickerOpen(true)}
        onToggleMobileMenu={() => setIsMobileMenuOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* DESKTOP & LAPTOP VIEW (md and up) */}
        <div className="hidden md:flex flex-1 overflow-hidden">
          {viewMode === 'graph' ? (
            /* Graph Mode on Laptops & Desktops: Split Screen */
            <div className="flex-1 flex flex-row h-[calc(100vh-65px)] overflow-hidden">
              {/* Left: Force Graph */}
              <div className="w-1/2 lg:w-3/5 h-full border-r border-theme-border relative">
                <KnowledgeGraph
                  tree={tree}
                  allFolders={allFolders}
                  documents={documents}
                  selectedDocId={selectedDoc?.id}
                  onSelectDoc={handleSelectDoc}
                  onSelectFolder={(fId) => handleSelectFolder(fId)}
                />
              </div>

              {/* Right: Selected Document Reader */}
              <div className="w-1/2 lg:w-2/5 h-full overflow-y-auto flex flex-col bg-theme-surface/30">
                <DocViewer
                  doc={selectedDoc}
                  onEdit={handleOpenEditDoc}
                  onDelete={handleDeleteDoc}
                  onOpenImport={() => setIsImportOpen(true)}
                />
              </div>
            </div>
          ) : (
            /* Tree Mode on Laptops & Desktops */
            <div className="flex-1 flex h-[calc(100vh-65px)] overflow-hidden">
              <SidebarTree
                tree={tree}
                allFolders={allFolders}
                documents={documents}
                selectedDocId={selectedDoc?.id}
                selectedFolderId={selectedFolderId}
                selectedTag={selectedTag}
                tags={tags}
                isCollapsed={isSidebarCollapsed}
                onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
                onSelectDoc={handleSelectDoc}
                onSelectFolder={handleSelectFolder}
                onSelectTag={handleSelectTag}
                onOpenNewDoc={handleOpenNewDoc}
                onRefresh={loadData}
              />

              <div className="flex-1 overflow-y-auto flex flex-col bg-theme-bg">
                <DocViewer
                  doc={selectedDoc}
                  onEdit={handleOpenEditDoc}
                  onDelete={handleDeleteDoc}
                  onOpenImport={() => setIsImportOpen(true)}
                />
              </div>
            </div>
          )}
        </div>

        {/* MOBILE VIEW (< 768px) with Full-Screen Tab Switching */}
        <div className="md:hidden flex-1 flex flex-col h-[calc(100vh-65px)] overflow-hidden">
          {mobileTab === 'graph' && (
            <div className="w-full h-full relative">
              <KnowledgeGraph
                tree={tree}
                allFolders={allFolders}
                documents={documents}
                selectedDocId={selectedDoc?.id}
                onSelectDoc={handleSelectDoc}
                onSelectFolder={(fId) => handleSelectFolder(fId)}
              />
            </div>
          )}

          {mobileTab === 'tree' && (
            <div className="w-full h-full overflow-y-auto pb-20">
              <SidebarTree
                tree={tree}
                allFolders={allFolders}
                documents={documents}
                selectedDocId={selectedDoc?.id}
                selectedFolderId={selectedFolderId}
                selectedTag={selectedTag}
                tags={tags}
                onSelectDoc={handleSelectDoc}
                onSelectFolder={handleSelectFolder}
                onSelectTag={handleSelectTag}
                onOpenNewDoc={handleOpenNewDoc}
                onRefresh={loadData}
              />
            </div>
          )}

          {mobileTab === 'doc' && (
            <div className="w-full h-full overflow-y-auto">
              <DocViewer
                doc={selectedDoc}
                onEdit={handleOpenEditDoc}
                onDelete={handleDeleteDoc}
                onOpenImport={() => setIsImportOpen(true)}
              />
            </div>
          )}
        </div>
      </main>

      {/* Floating Bottom Tab Bar for Mobile Phones */}
      <MobileTabBar
        activeTab={mobileTab}
        setActiveTab={setMobileTab}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenImport={() => setIsImportOpen(true)}
        onOpenThemePicker={() => setIsThemePickerOpen(true)}
        hasSelectedDoc={!!selectedDoc}
      />

      {/* Mobile Off-canvas Drawer */}
      <MobileDrawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        tree={tree}
        allFolders={allFolders}
        documents={documents}
        selectedDocId={selectedDoc?.id}
        selectedFolderId={selectedFolderId}
        selectedTag={selectedTag}
        tags={tags}
        onSelectDoc={handleSelectDoc}
        onSelectFolder={handleSelectFolder}
        onSelectTag={handleSelectTag}
        onOpenNewDoc={handleOpenNewDoc}
        onOpenImport={() => setIsImportOpen(true)}
        onOpenThemePicker={() => setIsThemePickerOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onRefresh={loadData}
      />

      {/* Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        documents={documents}
        onSelectDoc={handleSelectDoc}
      />

      {/* ChatGPT / JSON Import Modal */}
      <ChatGptImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        folders={allFolders}
        onDocCreated={handleDocSaved}
      />

      {/* Create / Edit Document Modal */}
      <DocEditorModal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        documentToEdit={docToEdit}
        folders={allFolders}
        currentFolderId={targetNewFolderId}
        onSave={handleDocSaved}
      />

      {/* Theme Picker Modal (15 themes) */}
      <ThemePickerModal
        isOpen={isThemePickerOpen}
        onClose={() => setIsThemePickerOpen(false)}
      />
    </div>
  );
}
