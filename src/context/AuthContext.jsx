/**
 * 登录状态与用户数据 Context
 * ---------------------------------------------------------------------------
 * 使用 Context API + useState 管理全局登录状态，并负责：
 *   - 应用启动时根据本地会话恢复登录用户
 *   - 登录 / 注册 / 退出
 *   - 个人资料更新
 *   - 管理员调整其他用户角色
 *
 * 页面通过 useAuth() 获取数据与操作方法。
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/authApi';
import { clearSession, readSession, saveSession } from '../utils/storage';
import { AuthContext } from './contexts';

/** 根据本地会话恢复当前用户；会话对应用户已被删除时视为未登录 */
function resolveSessionUser() {
  const session = readSession();
  if (!session?.userId) return null;
  return authApi.findUserByIdSync(session.userId);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(resolveSessionUser);
  const [users, setUsers] = useState(() => authApi.listUsersSync());

  // 启动时若发现会话指向不存在的用户，清理失效会话
  useEffect(() => {
    const session = readSession();
    if (session && !currentUser) clearSession();
  }, [currentUser]);

  /** 登录成功后保存会话并同步用户列表 */
  const login = useCallback(async (credentials) => {
    const { user, remember } = await authApi.login(credentials);
    saveSession(user.id, remember);
    setCurrentUser(user);
    setUsers(authApi.listUsersSync());
    return user;
  }, []);

  /** 注册成功后自动登录（默认长期记住） */
  const register = useCallback(async (payload) => {
    const user = await authApi.register(payload);
    saveSession(user.id, true);
    setCurrentUser(user);
    setUsers(authApi.listUsersSync());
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
    setUsers(authApi.listUsersSync());
    return updated;
  }, [currentUser]);

  /** 管理员修改其他用户角色 */
  const updateUserRole = useCallback(async (targetUserId, role) => {
    if (!currentUser) throw new Error('请先登录');
    const updated = await authApi.updateUserRole(currentUser.id, targetUserId, role);
    setUsers(authApi.listUsersSync());
    return updated;
  }, [currentUser]);

  /** 根据用户 id 获取作者信息（用于文章列表显示作者昵称/头像） */
  const getUserById = useCallback(
    (userId) => users.find((item) => item.id === userId) || null,
    [users],
  );

  /** 根据用户名获取作者信息 */
  const getUserByUsername = useCallback(
    (username) => users.find((item) => item.username === username) || null,
    [users],
  );

  const value = useMemo(
    () => ({
      currentUser,
      users,
      isAuthenticated: Boolean(currentUser),
      isAdmin: currentUser?.role === 'admin',
      login,
      register,
      logout,
      updateProfile,
      updateUserRole,
      getUserById,
      getUserByUsername,
    }),
    [
      currentUser, users, login, register, logout,
      updateProfile, updateUserRole, getUserById, getUserByUsername,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
