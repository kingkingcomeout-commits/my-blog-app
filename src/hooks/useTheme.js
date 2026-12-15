/**
 * 读取主题上下文的自定义 Hook。
 */
import { useContext } from 'react';
import { ThemeContext } from '../context/contexts';

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme 必须在 ThemeProvider 内部使用');
  }
  return context;
}
