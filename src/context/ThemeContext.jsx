/**
 * 主题 Context
 * ---------------------------------------------------------------------------
 * 支持浅色 / 深色两种模式：
 *   - 首次访问时跟随系统 prefers-color-scheme
 *   - 用户切换后写入 localStorage，刷新页面保持选择
 *   - 同步设置 html[data-theme]，供自定义 CSS 变量使用
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { STORAGE_KEYS, readJson, writeJson } from '../utils/storage';
import { ThemeContext } from './contexts';

/** 计算初始主题：优先读取用户上次选择，否则跟随系统 */
function getInitialMode() {
  const stored = readJson(STORAGE_KEYS.THEME, null);
  if (stored === 'light' || stored === 'dark') return stored;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(getInitialMode);

  useEffect(() => {
    writeJson(STORAGE_KEYS.THEME, mode);
    document.documentElement.dataset.theme = mode;
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  const toggleTheme = useCallback(() => {
    setMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo(
    () => ({ mode, isDark: mode === 'dark', setMode, toggleTheme }),
    [mode, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
