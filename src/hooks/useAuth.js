/**
 * 读取登录上下文的自定义 Hook。
 * 单独放在 hooks 目录，便于全项目统一引用，也方便进行 Fast Refresh。
 */
import { useContext } from 'react';
import { AuthContext } from '../context/contexts';

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth 必须在 AuthProvider 内部使用');
  }
  return context;
}
