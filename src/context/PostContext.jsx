/**
 * 文章数据 Context（mockAPI 云端版）
 * ---------------------------------------------------------------------------
 * 页面不直接调用接口，而是通过这里暴露的 posts 与操作方法：
 *   - 启动时异步读取 mockAPI 文章列表，按发布时间倒序保存在内存中
 *   - createPost / updatePost / deletePost 成功后直接用接口返回值更新状态，
 *     避免先写成功、再刷新失败导致用户重复提交
 *   - 管理员“刷新云端数据”与加载失败重试可调用 refreshPosts
 *
 * 文章列表、详情页、归档页、个人中心看到的都是同一份最新数据。
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as postApi from '../api/postApi';
import { toTimestamp } from '../utils/format';
import { PostContext } from './contexts';

/** 统一按发布时间倒序排序，避免各页面各自排序造成顺序不一致 */
function sortPosts(list) {
  return [...list].sort((a, b) => toTimestamp(b.date) - toTimestamp(a.date));
}

export function PostProvider({ children }) {
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState(null);

  // 首次加载云端文章
  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const list = await postApi.listPosts();
        if (!active) return;
        setPosts(list);
        setPostsError(null);
      } catch (error) {
        if (active) setPostsError(error);
      } finally {
        if (active) setPostsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  /** 重新从 mockAPI 加载文章（加载失败重试 / 管理员手动刷新） */
  const refreshPosts = useCallback(async () => {
    try {
      const list = await postApi.listPosts();
      setPosts(list);
      setPostsError(null);
      return list;
    } catch (error) {
      setPostsError(error);
      throw error;
    }
  }, []);

  /** 发布文章 */
  const createPost = useCallback(async (payload, user) => {
    const created = await postApi.createPost(payload, user);
    setPosts((previous) => sortPosts([
      created,
      ...previous.filter((item) => item.id !== created.id),
    ]));
    setPostsError(null);
    return created;
  }, []);

  /** 编辑文章 */
  const updatePost = useCallback(async (postId, payload, user) => {
    const updated = await postApi.updatePost(postId, payload, user);
    setPosts((previous) => sortPosts(previous.map((item) => (
      item.id === updated.id ? updated : item
    ))));
    setPostsError(null);
    return updated;
  }, []);

  /** 删除文章 */
  const deletePost = useCallback(async (postId, user) => {
    const removedId = await postApi.deletePost(postId, user);
    setPosts((previous) => previous.filter((item) => String(item.id) !== String(removedId)));
    setPostsError(null);
    return removedId;
  }, []);

  const value = useMemo(
    () => ({
      posts,
      postsLoading,
      postsError,
      createPost,
      updatePost,
      deletePost,
      refreshPosts,
    }),
    [posts, postsLoading, postsError, createPost, updatePost, deletePost, refreshPosts],
  );

  return <PostContext.Provider value={value}>{children}</PostContext.Provider>;
}
