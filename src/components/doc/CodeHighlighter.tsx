'use client';

import React from 'react';

interface Props {
  code: string;
  language?: string;
  onCodeChange?: (updatedCode: string) => void;
}

const COLOR_MAP: { [key: string]: { bg: string; text: string; border: string } } = {
  yellow: { bg: 'rgba(234, 179, 8, 0.22)', text: '#fde047', border: 'rgba(234, 179, 8, 0.6)' },
  green: { bg: 'rgba(34, 197, 94, 0.22)', text: '#86efac', border: 'rgba(34, 197, 94, 0.6)' },
  cyan: { bg: 'rgba(6, 182, 212, 0.22)', text: '#67e8f9', border: 'rgba(6, 182, 212, 0.6)' },
  purple: { bg: 'rgba(168, 85, 247, 0.22)', text: '#d8b4fe', border: 'rgba(168, 85, 247, 0.6)' },
  red: { bg: 'rgba(239, 68, 68, 0.22)', text: '#fca5a5', border: 'rgba(239, 68, 68, 0.6)' },
  orange: { bg: 'rgba(249, 115, 22, 0.22)', text: '#fdba74', border: 'rgba(249, 115, 22, 0.6)' },
  blue: { bg: 'rgba(59, 130, 246, 0.22)', text: '#93c5fd', border: 'rgba(59, 130, 246, 0.6)' },
};

export function CodeHighlighter({ code }: Props) {
  // Parse both <span> tags and [color:text] tags
  const parseLine = (line: string) => {
    // Regex matching either <span class="hl-yellow" ...>content</span> or <span style="..." color="...">content</span> or [color:content]
    const tagRegex = /(?:<span\s+(?:class=["'](?:hl-)?([a-zA-Z0-9#_-]+)["']|color=["']([a-zA-Z0-9#_-]+)["']|style=["'][^"']*color:\s*([^;"']+)[^"']*["'])[^>]*>(.*?)<\/span>|\[(yellow|green|cyan|purple|red|orange|blue|#[0-9a-fA-F]{3,6}):(.*?)\])/g;

    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = tagRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.substring(lastIndex, match.index));
      }

      // Detect color key and content
      const colorKey = (match[1] || match[2] || match[3] || match[5] || 'yellow').toLowerCase().replace('hl-', '').trim();
      const content = match[4] !== undefined ? match[4] : match[6];

      let style: React.CSSProperties = {};
      const className = 'px-1.5 py-0.5 rounded-md font-bold transition-all shadow-sm inline-block';

      if (COLOR_MAP[colorKey]) {
        const c = COLOR_MAP[colorKey];
        style = {
          backgroundColor: c.bg,
          color: c.text,
          border: `1px solid ${c.border}`,
        };
      } else if (colorKey.startsWith('#') || colorKey.startsWith('rgb')) {
        style = {
          backgroundColor: colorKey.startsWith('#') ? `${colorKey}33` : 'rgba(255,255,255,0.15)',
          color: colorKey,
          border: `1px solid ${colorKey}`,
        };
      } else {
        const c = COLOR_MAP.yellow;
        style = {
          backgroundColor: c.bg,
          color: c.text,
          border: `1px solid ${c.border}`,
        };
      }

      parts.push(
        <span key={match.index} style={style} className={className}>
          {content}
        </span>
      );

      lastIndex = tagRegex.lastIndex;
    }

    if (lastIndex < line.length) {
      parts.push(line.substring(lastIndex));
    }

    return parts.length > 0 ? parts : line;
  };

  const lines = (code || '').split('\n');

  return (
    <div className="flex gap-2 sm:gap-4 select-text">
      {/* Line numbers */}
      <div className="text-neutral-600 select-none text-right flex flex-col font-mono text-[11px] sm:text-xs pr-2 sm:pr-3 border-r border-neutral-800/80 shrink-0">
        {lines.map((_, i) => (
          <span key={i}>{i + 1}</span>
        ))}
      </div>

      {/* Code lines */}
      <pre className="text-neutral-200 flex-1 whitespace-pre overflow-x-auto text-xs sm:text-sm font-mono leading-relaxed">
        <code>
          {lines.map((line, idx) => (
            <div key={idx} className="min-h-[1.25rem]">
              {parseLine(line)}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
