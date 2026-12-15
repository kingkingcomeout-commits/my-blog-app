/**
 * 读取文章上下文的自定义 Hook。
 */
import { useContext } from 'react';
import { PostContext } from '../context/contexts';

export function usePosts() {
  const context = useContext(PostContext);
  if (!context) {
    throw new Error('usePosts 必须在 PostProvider 内部使用');
  }
  return context;
}
