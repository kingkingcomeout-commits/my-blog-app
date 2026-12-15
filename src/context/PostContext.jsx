/**
 * 文章数据 Context
 * ---------------------------------------------------------------------------
 * 页面不直接读写 localStorage，而是通过这里暴露的 posts 与操作方法：
 *   - posts 始终保持按发布时间倒序
 *   - createPost / updatePost / deletePost 调用 Mock API 后刷新内存状态
 *
 * 这样文章列表、详情页、归档页、我的页面看到的都是同一份最新数据。
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as postApi from '../api/postApi';
import { STORAGE_KEYS } from '../utils/storage';
import { PostContext } from './contexts';

export function PostProvider({ children }) {
  const [posts, setPosts] = useState(() => postApi.listPostsSync());

  /** 重新从本地存储加载文章，保证状态与存储一致 */
  const refreshPosts = useCallback(() => {
    setPosts(postApi.listPostsSync());
  }, []);

  // 监听其他标签页对文章数据的修改，实现多标签页同步
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEYS.POSTS) refreshPosts();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refreshPosts]);

  /** 发布文章 */
  const createPost = useCallback(async (payload, user) => {
    const created = await postApi.createPost(payload, user);
    refreshPosts();
    return created;
  }, [refreshPosts]);

  /** 编辑文章 */
  const updatePost = useCallback(async (postId, payload, user) => {
    const updated = await postApi.updatePost(postId, payload, user);
    refreshPosts();
    return updated;
  }, [refreshPosts]);

  /** 删除文章 */
  const deletePost = useCallback(async (postId, user) => {
    const removedId = await postApi.deletePost(postId, user);
    refreshPosts();
    return removedId;
  }, [refreshPosts]);

  const value = useMemo(
    () => ({ posts, createPost, updatePost, deletePost, refreshPosts }),
    [posts, createPost, updatePost, deletePost, refreshPosts],
  );

  return <PostContext.Provider value={value}>{children}</PostContext.Provider>;
}
