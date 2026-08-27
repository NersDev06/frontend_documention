'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Sparkles } from 'lucide-react';
import { FolderItem, DocumentItem } from '../../types';
import { useTheme } from '../../context/ThemeContext';

interface Props {
  tree: FolderItem[];
  allFolders: FolderItem[];
  documents: DocumentItem[];
  selectedDocId?: string | null;
  onSelectDoc: (doc: DocumentItem) => void;
  onSelectFolder: (folderId: string) => void;
}

interface Node {
  id: string;
  name: string;
  type: 'folder' | 'subfolder' | 'doc';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  parentId?: string | null;
  expanded?: boolean;
  data: FolderItem | DocumentItem;
}

interface Link {
  source: string;
  target: string;
}

export function KnowledgeGraph({
  allFolders,
  documents,
  selectedDocId,
  onSelectDoc,
  onSelectFolder,
}: Props) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(allFolders.map((f) => f.id))
  );

  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState<Node | null>(null);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [draggedNode, setDraggedNode] = useState<Node | null>(null);

  const touchStartDistRef = useRef<number | null>(null);
  const touchStartZoomRef = useRef<number>(1);

  const nodesRef = useRef<Node[]>([]);
  const linksRef = useRef<Link[]>([]);
  const animationFrameRef = useRef<number | null>(null);

  // Dynamic Theme Colors Helper
  const getThemeColors = useCallback(() => {
    if (typeof window === 'undefined') return { primary: '#ef4444', accent: '#8b5cf6', text: '#f8fafc' };
    const rootStyle = getComputedStyle(document.documentElement);
    const primary = rootStyle.getPropertyValue('--color-primary').trim() || '#ef4444';
    const accent = rootStyle.getPropertyValue('--color-accent').trim() || '#8b5cf6';
    const text = rootStyle.getPropertyValue('--text-primary').trim() || '#f8fafc';
    return { primary, accent, text };
  }, []);

  // Initialize and reconstruct graph structure when data or theme changes
  useEffect(() => {
    const nodes: Node[] = [];
    const links: Link[] = [];
    const width = containerRef.current?.clientWidth || 800;
    const height = containerRef.current?.clientHeight || 600;
    const centerX = width / 2;
    const centerY = height / 2;
    const isMobile = width < 640;
    const { primary, accent } = getThemeColors();

    // 1. Root and Sub Folders (Dynamic colors from active theme!)
    allFolders.forEach((folder, idx) => {
      const isRoot = !folder.parentId;
      const angle = (idx / Math.max(1, allFolders.length)) * Math.PI * 2;
      const dist = isRoot ? (isMobile ? 85 : 130) : (isMobile ? 145 : 210);

      const existing = nodesRef.current.find((n) => n.id === folder.id);

      nodes.push({
        id: folder.id,
        name: folder.name,
        type: isRoot ? 'folder' : 'subfolder',
        x: existing ? existing.x : centerX + Math.cos(angle) * dist + (Math.random() - 0.5) * 30,
        y: existing ? existing.y : centerY + Math.sin(angle) * dist + (Math.random() - 0.5) * 30,
        vx: 0,
        vy: 0,
        radius: isRoot ? (isMobile ? 22 : 26) : (isMobile ? 18 : 21),
        color: isRoot ? primary : accent,
        parentId: folder.parentId,
        expanded: expandedFolders.has(folder.id),
        data: folder,
      });

      if (folder.parentId) {
        links.push({
          source: folder.parentId,
          target: folder.id,
        });
      }
    });

    // 2. Documents
    documents.forEach((doc, idx) => {
      const parentFolderId = doc.folderId;
      if (!parentFolderId || expandedFolders.has(parentFolderId)) {
        const parentNode = nodes.find((n) => n.id === parentFolderId);
        const existing = nodesRef.current.find((n) => n.id === doc.id);
        const pX = parentNode ? parentNode.x : centerX;
        const pY = parentNode ? parentNode.y : centerY;
        const angle = (idx / Math.max(1, documents.length)) * Math.PI * 2;
        const radius = isMobile ? 15 : 17;

        nodes.push({
          id: doc.id,
          name: doc.title,
          type: 'doc',
          x: existing ? existing.x : pX + Math.cos(angle) * (isMobile ? 65 : 85) + (Math.random() - 0.5) * 20,
          y: existing ? existing.y : pY + Math.sin(angle) * (isMobile ? 65 : 85) + (Math.random() - 0.5) * 20,
          vx: 0,
          vy: 0,
          radius: radius,
          color: doc.id === selectedDocId ? '#ffffff' : 'rgba(255, 255, 255, 0.4)',
          parentId: parentFolderId,
          data: doc,
        });

        if (parentFolderId) {
          links.push({
            source: parentFolderId,
            target: doc.id,
          });
        }
      }
    });

    nodesRef.current = nodes;
    linksRef.current = links;
  }, [allFolders, documents, expandedFolders, selectedDocId, theme, getThemeColors]);

  // Physics Simulation Loop
  const simulate = useCallback(() => {
    const nodes = nodesRef.current;
    const links = linksRef.current;
    const width = containerRef.current?.clientWidth || 800;
    const height = containerRef.current?.clientHeight || 600;
    const centerX = width / 2;
    const centerY = height / 2;

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;

        if (dist < 260) {
          const force = (260 - dist) / 260;
          const fx = (dx / dist) * force * 1.6;
          const fy = (dy / dist) * force * 1.6;

          if (nodes[i] !== draggedNode) {
            nodes[i].vx -= fx;
            nodes[i].vy -= fy;
          }
          if (nodes[j] !== draggedNode) {
            nodes[j].vx += fx;
            nodes[j].vy += fy;
          }
        }
      }
    }

    links.forEach((link) => {
      const source = nodes.find((n) => n.id === link.source);
      const target = nodes.find((n) => n.id === link.target);
      if (source && target) {
        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const desiredDist = source.type === 'folder' && target.type === 'subfolder' ? 95 : 70;
        const force = (dist - desiredDist) * 0.035;

        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;

        if (source !== draggedNode) {
          source.vx += fx;
          source.vy += fy;
        }
        if (target !== draggedNode) {
          target.vx -= fx;
          target.vy -= fy;
        }
      }
    });

    nodes.forEach((node) => {
      if (node !== draggedNode) {
        const dx = centerX - node.x;
        const dy = centerY - node.y;
        node.vx += dx * 0.002;
        node.vy += dy * 0.002;

        node.vx *= 0.88;
        node.vy *= 0.88;

        node.x += node.vx;
        node.y += node.vy;
      }
    });
  }, [draggedNode]);

  // Crisp Vector Folder Drawer (Adapts dynamically to theme primary & accent colors)
  const drawVectorFolder = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, isRoot: boolean, primaryColor: string, accentColor: string) => {
    ctx.save();
    ctx.translate(Math.round(x - size / 2), Math.round(y - size / 2));

    const w = size;
    const h = size * 0.82;
    const tabW = w * 0.45;
    const tabH = h * 0.3;
    const folderColor = isRoot ? primaryColor : accentColor;

    // Folder Tab
    ctx.beginPath();
    ctx.moveTo(1, tabH);
    ctx.lineTo(1, 1);
    ctx.lineTo(tabW - 2, 1);
    ctx.lineTo(tabW + 2, tabH);
    ctx.fillStyle = folderColor;
    ctx.fill();

    // Folder Body
    ctx.beginPath();
    ctx.roundRect(0, tabH, w, h - tabH, 3);
    const grad = ctx.createLinearGradient(0, tabH, 0, h);
    grad.addColorStop(0, folderColor);
    grad.addColorStop(1, folderColor);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Specular highlight line
    ctx.beginPath();
    ctx.moveTo(2, tabH + 2);
    ctx.lineTo(w - 2, tabH + 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  };

  // Mathematically Perfect Vector Document Icon
  const drawVectorDoc = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, isSelected: boolean, primaryColor: string) => {
    ctx.save();
    const w = Math.round(size * 0.82);
    const h = Math.round(size * 1.05);
    const foldSize = Math.round(w * 0.35);
    const left = Math.round(x - w / 2);
    const top = Math.round(y - h / 2);

    ctx.translate(left, top);

    // 1. Document Main Body
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w - foldSize, 0);
    ctx.lineTo(w, foldSize);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(0, 0, w, h);
    if (isSelected) {
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(1, '#f1f5f9');
    } else {
      bodyGrad.addColorStop(0, '#f8fafc');
      bodyGrad.addColorStop(1, '#cbd5e1');
    }
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.strokeStyle = isSelected ? primaryColor : 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = isSelected ? 1.5 : 1;
    ctx.stroke();

    // 2. Folded Corner Triangle
    ctx.beginPath();
    ctx.moveTo(w - foldSize, 0);
    ctx.lineTo(w - foldSize, foldSize);
    ctx.lineTo(w, foldSize);
    ctx.closePath();
    ctx.fillStyle = isSelected ? '#e2e8f0' : '#94a3b8';
    ctx.fill();
    ctx.strokeStyle = isSelected ? primaryColor : 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 3. Crisp Horizontal Code / Text Lines
    ctx.beginPath();
    const lineMargin = Math.round(w * 0.18);
    const line1Y = Math.round(h * 0.42);
    const line2Y = Math.round(h * 0.62);
    const line3Y = Math.round(h * 0.80);

    ctx.moveTo(lineMargin, line1Y);
    ctx.lineTo(w - lineMargin, line1Y);

    ctx.moveTo(lineMargin, line2Y);
    ctx.lineTo(w - lineMargin - 2, line2Y);

    ctx.moveTo(lineMargin, line3Y);
    ctx.lineTo(Math.round(w * 0.55), line3Y);

    ctx.strokeStyle = isSelected ? primaryColor : '#475569';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.restore();
  };

  // Render Canvas with Dynamic Theme Palette
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !containerRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;
    const { primary, accent } = getThemeColors();

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.translate(width / 2 + offset.x, height / 2 + offset.y);
    ctx.scale(zoom, zoom);
    ctx.translate(-width / 2, -height / 2);

    const nodes = nodesRef.current;
    const links = linksRef.current;

    // 1. Draw Links
    links.forEach((link) => {
      const source = nodes.find((n) => n.id === link.source);
      const target = nodes.find((n) => n.id === link.target);
      if (source && target) {
        const isConnectedToHovered =
          hoveredNode && (hoveredNode.id === source.id || hoveredNode.id === target.id);

        ctx.beginPath();
        ctx.moveTo(source.x, source.y);
        ctx.lineTo(target.x, target.y);
        ctx.strokeStyle = isConnectedToHovered
          ? primary
          : 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = isConnectedToHovered ? 2.5 : 1.2;
        ctx.stroke();

        const midX = (source.x + target.x) / 2;
        const midY = (source.y + target.y) / 2;
        ctx.beginPath();
        ctx.arc(midX, midY, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fill();
      }
    });

    // 2. Draw Nodes
    nodes.forEach((node) => {
      const isSelected = node.id === selectedDocId;
      const isHovered = hoveredNode?.id === node.id;
      const nodeColor = node.type === 'folder' ? primary : node.type === 'subfolder' ? accent : '#ffffff';

      // Glow halo
      if (isSelected || isHovered || node.type === 'folder' || node.type === 'subfolder') {
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius + (isSelected ? 9 : 6), 0, Math.PI * 2);
        ctx.fillStyle = isSelected
          ? `${primary}55`
          : node.type === 'folder'
          ? `${primary}33`
          : node.type === 'subfolder'
          ? `${accent}33`
          : 'rgba(255, 255, 255, 0.15)';
        ctx.fill();
      }

      // Outer Node Circle Glass
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = node.type === 'folder' ? '#181c24' : node.type === 'subfolder' ? '#1e1a2e' : '#0f1115';
      ctx.fill();
      ctx.lineWidth = isSelected ? 3 : node.type === 'folder' ? 2 : node.type === 'subfolder' ? 2 : 1.5;
      ctx.strokeStyle = isSelected ? primary : isHovered ? '#ffffff' : nodeColor;
      ctx.stroke();

      // Draw Vector Icons
      if (node.type === 'folder' || node.type === 'subfolder') {
        drawVectorFolder(ctx, node.x, node.y, node.radius * 1.15, node.type === 'folder', primary, accent);
      } else {
        drawVectorDoc(ctx, node.x, node.y, node.radius * 1.05, isSelected, primary);
      }

      // Node text label
      ctx.font = node.type === 'folder' ? '600 12px "Plus Jakarta Sans", sans-serif' : '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = isSelected ? '#ffffff' : isHovered ? '#ffffff' : 'rgba(240, 244, 248, 0.95)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const label = node.name.length > 20 ? node.name.substring(0, 18) + '...' : node.name;
      ctx.fillText(label, node.x, node.y + node.radius + 13);
    });

    ctx.restore();
  }, [offset, zoom, hoveredNode, selectedDocId, getThemeColors]);

  useEffect(() => {
    const loop = () => {
      simulate();
      draw();
      animationFrameRef.current = requestAnimationFrame(loop);
    };

    animationFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [simulate, draw]);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current && canvasRef.current) {
        const dpr = window.devicePixelRatio || 1;
        const rect = containerRef.current.getBoundingClientRect();
        canvasRef.current.width = rect.width * dpr;
        canvasRef.current.height = rect.height * dpr;
        canvasRef.current.style.width = `${rect.width}px`;
        canvasRef.current.style.height = `${rect.height}px`;
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const getGraphCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const rawX = clientX - rect.left;
    const rawY = clientY - rect.top;

    const width = rect.width;
    const height = rect.height;

    const x = (rawX - (width / 2 + offset.x)) / zoom + width / 2;
    const y = (rawY - (height / 2 + offset.y)) / zoom + height / 2;

    return { x, y };
  };

  const getNodeAtPos = (clientX: number, clientY: number) => {
    const { x, y } = getGraphCoords(clientX, clientY);
    return nodesRef.current.find((node) => {
      const dx = node.x - x;
      const dy = node.y - y;
      return Math.sqrt(dx * dx + dy * dy) <= node.radius + 10;
    });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const clickedNode = getNodeAtPos(e.clientX, e.clientY);
    if (clickedNode) {
      setDraggedNode(clickedNode);
    } else {
      setIsDraggingCanvas(true);
      setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggedNode) {
      const { x, y } = getGraphCoords(e.clientX, e.clientY);
      draggedNode.x = x;
      draggedNode.y = y;
      draggedNode.vx = 0;
      draggedNode.vy = 0;
    } else if (isDraggingCanvas) {
      setOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    } else {
      const node = getNodeAtPos(e.clientX, e.clientY);
      setHoveredNode(node || null);
    }
  };

  const handleMouseUp = () => {
    setDraggedNode(null);
    setIsDraggingCanvas(false);
  };

  const handleClick = (e: React.MouseEvent) => {
    const clickedNode = getNodeAtPos(e.clientX, e.clientY);
    if (clickedNode) {
      if (clickedNode.type === 'doc') {
        onSelectDoc(clickedNode.data as DocumentItem);
      } else {
        const folderId = clickedNode.id;
        setExpandedFolders((prev) => {
          const next = new Set(prev);
          if (next.has(folderId)) {
            next.delete(folderId);
          } else {
            next.add(folderId);
          }
          return next;
        });
        onSelectFolder(folderId);
      }
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      const clickedNode = getNodeAtPos(touch.clientX, touch.clientY);
      if (clickedNode) {
        setDraggedNode(clickedNode);
      } else {
        setIsDraggingCanvas(true);
        setDragStart({ x: touch.clientX - offset.x, y: touch.clientY - offset.y });
      }
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchStartDistRef.current = Math.sqrt(dx * dx + dy * dy);
      touchStartZoomRef.current = zoom;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      if (draggedNode) {
        const { x, y } = getGraphCoords(touch.clientX, touch.clientY);
        draggedNode.x = x;
        draggedNode.y = y;
        draggedNode.vx = 0;
        draggedNode.vy = 0;
      } else if (isDraggingCanvas) {
        setOffset({
          x: touch.clientX - dragStart.x,
          y: touch.clientY - dragStart.y,
        });
      }
    } else if (e.touches.length === 2 && touchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const scale = dist / touchStartDistRef.current;
      setZoom(Math.min(2.5, Math.max(0.4, touchStartZoomRef.current * scale)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.changedTouches.length === 1 && !draggedNode && !isDraggingCanvas) {
      const touch = e.changedTouches[0];
      const clickedNode = getNodeAtPos(touch.clientX, touch.clientY);
      if (clickedNode) {
        if (clickedNode.type === 'doc') {
          onSelectDoc(clickedNode.data as DocumentItem);
        } else {
          const folderId = clickedNode.id;
          setExpandedFolders((prev) => {
            const next = new Set(prev);
            if (next.has(folderId)) {
              next.delete(folderId);
            } else {
              next.add(folderId);
            }
            return next;
          });
          onSelectFolder(folderId);
        }
      }
    }
    setDraggedNode(null);
    setIsDraggingCanvas(false);
    touchStartDistRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((prev) => Math.min(2.5, Math.max(0.4, prev * factor)));
  };

  const handleResetView = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-theme-bg select-none touch-none"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={handleClick}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ cursor: draggedNode ? 'grabbing' : isDraggingCanvas ? 'grabbing' : hoveredNode ? 'pointer' : 'grab' }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--color-accent-glow),transparent_70%)] opacity-30 pointer-events-none" />

      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Floating Glass Controls Toolbar */}
      <div className="absolute bottom-16 sm:bottom-6 right-3 sm:right-6 flex items-center gap-1 p-1 sm:p-1.5 rounded-2xl ios-glass border border-theme-border shadow-2xl z-20">
        <button
          onClick={handleResetView}
          className="p-1.5 sm:p-2 rounded-xl text-theme-muted hover:text-theme-text hover:bg-white/10 transition-colors"
          title="Сбросить масштаб"
        >
          <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.min(2.5, z * 1.2))}
          className="p-1.5 sm:p-2 rounded-xl text-theme-muted hover:text-theme-text hover:bg-white/10 transition-colors"
          title="Приблизить"
        >
          <ZoomIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(0.4, z / 1.2))}
          className="p-1.5 sm:p-2 rounded-xl text-theme-muted hover:text-theme-text hover:bg-white/10 transition-colors"
          title="Отдалить"
        >
          <ZoomOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
      </div>

      {/* Top Left Information Card */}
      <div className="absolute top-3 left-3 p-2.5 sm:p-3 rounded-2xl ios-glass border border-theme-border text-xs space-y-1 z-20 max-w-[200px] sm:max-w-xs pointer-events-none">
        <div className="flex items-center gap-1.5 font-bold text-theme-text text-[11px] sm:text-xs">
          <Sparkles className="w-3 h-3 text-theme-primary shrink-0" />
          <span>Граф Знаний</span>
        </div>
        <p className="text-[10px] sm:text-[11px] text-theme-muted line-clamp-2">
          Цвета папок синхронизированы с темой оформления.
        </p>
      </div>
    </div>
  );
}
