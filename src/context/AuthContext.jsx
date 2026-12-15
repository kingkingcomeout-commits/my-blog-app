/**
 * 登录状态与用户数据 Context（mockAPI 云端版）
 * ---------------------------------------------------------------------------
 * 使用 Context API + useState 管理全局登录状态，并负责：
 *   - 应用启动时异步读取 mockAPI 用户表，再根据本地会话恢复登录用户
 *   - 登录 / 注册 / 退出
 *   - 个人资料更新（先合并完整云端记录再 PUT）
 *   - 管理员调整其他用户角色
 *
 * 云端请求是异步的，因此额外暴露 usersLoading / authError / refreshUsers，
 * 由 App 中的数据门在初始加载期间统一展示 Loading 或错误重试。
 * 页面通过 useAuth() 获取数据与操作方法。
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/authApi';
import { clearSession, readSession, saveSession } from '../utils/storage';
import { normalizeUsername } from '../utils/permissions';
import { AuthContext } from './contexts';

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // 首次加载：先拿到云端用户表，再把本地会话中的 userId 映射回真实用户。
  // 加载完成前不渲染私有路由，避免刷新页面时被误判为“未登录”而跳走。
  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const list = await authApi.listUsers();
        if (!active) return;
        setUsers(list);
        setAuthError(null);

        const session = readSession();
        if (session?.userId) {
          const sessionUser = list.find((item) => item.id === String(session.userId));
          if (sessionUser) setCurrentUser(sessionUser);
          else {
            clearSession();
            setCurrentUser(null);
          }
        }
      } catch (error) {
        if (active) setAuthError(error);
      } finally {
        if (active) setUsersLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  /**
   * 重新从 mockAPI 拉取用户列表。
   * 用于加载失败后重试、管理员手动刷新；如果当前有登录态，会同步更新当前用户信息。
   */
  const refreshUsers = useCallback(async () => {
    try {
      const list = await authApi.listUsers();
      setUsers(list);
      setAuthError(null);

      const session = readSession();
      const targetId = currentUser?.id
        || (session?.userId ? String(session.userId) : null);

      if (targetId) {
        const refreshed = list.find((item) => item.id === targetId);
        if (refreshed) setCurrentUser(refreshed);
        else {
          clearSession();
          setCurrentUser(null);
        }
      }

      return list;
    } catch (error) {
      setAuthError(error);
      throw error;
    }
  }, [currentUser]);

  /** 登录成功后保存会话，并同步用户列表 */
  const login = useCallback(async (credentials) => {
    const { user, remember } = await authApi.login(credentials);
    saveSession(user.id, remember);
    setCurrentUser(user);
    setUsers((previous) => (
      previous.some((item) => item.id === user.id)
        ? previous.map((item) => (item.id === user.id ? user : item))
        : [...previous, user]
    ));
    return user;
  }, []);

  /** 注册成功后自动登录（默认长期记住） */
  const register = useCallback(async (payload) => {
    const user = await authApi.register(payload);
    saveSession(user.id, true);
    setCurrentUser(user);
    setUsers((previous) => (
      previous.some((item) => item.id === user.id) ? previous : [...previous, user]
    ));
    return user;
  }, []);

  /** 退出登录，清理两份本地会话 */
  const logout = useCallback(() => {
    clearSession();
    setCurrentUser(null);
  }, []);

  /** 更新当前用户资料 */
  const updateProfile = useCallback(async (patch) => {
    if (!currentUser) throw new Error('请先登录');
    const updated = await authApi.updateProfile(currentUser.id, patch);
    setCurrentUser(updated);
    setUsers((previous) => previous.map((item) => (
      item.id === updated.id ? updated : item
    )));
    return updated;
  }, [currentUser]);

  /** 管理员修改其他用户角色 */
  const updateUserRole = useCallback(async (targetUserId, role) => {
    if (!currentUser) throw new Error('请先登录');
    const updated = await authApi.updateUserRole(currentUser.id, targetUserId, role);
    setUsers((previous) => previous.map((item) => (
      item.id === updated.id ? updated : item
    )));
    return updated;
  }, [currentUser]);

  /** 根据用户 id 获取作者信息（用于文章列表显示作者昵称/头像） */
  const getUserById = useCallback(
    (userId) => users.find((item) => item.id === String(userId)) || null,
    [users],
  );

  /** 根据用户名获取作者信息（忽略大小写） */
  const getUserByUsername = useCallback(
    (username) => users.find((item) => (
      normalizeUsername(item.username) === normalizeUsername(username)
    )) || null,
    [users],
  );

  const value = useMemo(
    () => ({
      currentUser,
      users,
      usersLoading,
      authError,
      isAuthenticated: Boolean(currentUser),
      isAdmin: currentUser?.role === 'admin',
      refreshUsers,
      login,
      register,
      logout,
      updateProfile,
      updateUserRole,
      getUserById,
      getUserByUsername,
    }),
    [
      currentUser, users, usersLoading, authError, refreshUsers, login, register,
      logout, updateProfile, updateUserRole, getUserById, getUserByUsername,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
