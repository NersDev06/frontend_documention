'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { THEMES } from '../lib/themes';
import { UserSettings } from '../types';

interface ThemeContextType {
  theme: string;
  setTheme: (themeId: string) => void;
  viewMode: 'graph' | 'tree';
  setViewMode: (mode: 'graph' | 'tree') => void;
  isLoaded: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'crimson-charcoal',
  setTheme: () => {},
  viewMode: 'graph',
  setViewMode: () => {},
  isLoaded: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<string>('crimson-charcoal');
  const [viewMode, setViewModeState] = useState<'graph' | 'tree'>('graph');
  const [isLoaded, setIsLoaded] = useState(false);

  const applyThemeVars = (themeId: string) => {
    const themeDef = THEMES[themeId] || THEMES['crimson-charcoal'];
    const root = document.documentElement;
    Object.entries(themeDef.cssVars).forEach(([prop, val]) => {
      root.style.setProperty(prop, val);
    });
    document.body.setAttribute('data-theme', themeId);
  };

  useEffect(() => {
    // 1. Initial local load
    const savedTheme = localStorage.getItem('docuvibe_theme');
    const savedView = localStorage.getItem('docuvibe_view_mode') as 'graph' | 'tree';

    const initialTheme = savedTheme && THEMES[savedTheme] ? savedTheme : 'crimson-charcoal';
    const initialView = savedView === 'tree' ? 'tree' : 'graph';

    setThemeState(initialTheme);
    setViewModeState(initialView);
    applyThemeVars(initialTheme);
    setIsLoaded(true);

    // 2. Fetch server settings asynchronously
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    fetch(`${apiUrl}/api/settings`)
      .then((res) => (res.ok ? res.json() : null))
      .then((settings: UserSettings | null) => {
        if (settings) {
          if (settings.activeTheme && THEMES[settings.activeTheme]) {
            setThemeState(settings.activeTheme);
            applyThemeVars(settings.activeTheme);
            localStorage.setItem('docuvibe_theme', settings.activeTheme);
          }
          if (settings.viewMode) {
            setViewModeState(settings.viewMode);
            localStorage.setItem('docuvibe_view_mode', settings.viewMode);
          }
        }
      })
      .catch(() => {
        // Silently use local storage fallback
      });
  }, []);

  const setTheme = (newTheme: string) => {
    if (!THEMES[newTheme]) return;
    setThemeState(newTheme);
    applyThemeVars(newTheme);
    localStorage.setItem('docuvibe_theme', newTheme);

    // Sync to backend DB
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    fetch(`${apiUrl}/api/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activeTheme: newTheme }),
    }).catch(() => {});
  };

  const setViewMode = (newMode: 'graph' | 'tree') => {
    setViewModeState(newMode);
    localStorage.setItem('docuvibe_view_mode', newMode);

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    fetch(`${apiUrl}/api/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ viewMode: newMode }),
    }).catch(() => {});
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, viewMode, setViewMode, isLoaded }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
