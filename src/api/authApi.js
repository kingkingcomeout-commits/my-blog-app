/**
 * 用户 Mock 接口
 * ---------------------------------------------------------------------------
 * 模拟真实后端的异步接口，统一负责：
 *   - 初始化 / 读取用户表（localStorage）
 *   - 登录、注册、个人资料更新、角色管理
 *
 * 所有返回给页面的用户对象都会移除 password 字段。
 * 将来接入真实后端时，保持这些函数签名不变、替换内部实现即可。
 */
import dayjs from 'dayjs';
import { DEFAULT_USERS, defaultAboutInfoTemplate } from './mockData';
import { STORAGE_KEYS, cloneData, readJson, writeJson } from '../utils/storage';

/** 模拟网络延迟（毫秒），让 loading 状态在演示时可见 */
const MOCK_DELAY = 260;

/** 允许用户通过个人中心修改的字段白名单 */
const EDITABLE_PROFILE_FIELDS = [
  'name', 'avatar', 'email', 'intro', 'details',
  'techStack', 'interests', 'github', 'linkedin', 'personalHomepage',
];

/** 模拟接口延迟 */
function delay(ms = MOCK_DELAY) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** 读取用户表；首次运行或数据损坏时写入初始 Mock 用户 */
function loadUsers() {
  const stored = readJson(STORAGE_KEYS.USERS, null);
  if (Array.isArray(stored) && stored.length > 0) return stored;

  const seeded = cloneData(DEFAULT_USERS);
  writeJson(STORAGE_KEYS.USERS, seeded);
  return seeded;
}

/** 保存用户表 */
function saveUsers(users) {
  writeJson(STORAGE_KEYS.USERS, users);
}

/** 生成对外可见的用户对象（不包含密码） */
function toSafeUser(user) {
  const safe = { ...user };
  delete safe.password;
  return safe;
}

/** 规范化用户名，登录与查重时忽略大小写与首尾空格 */
function normalizeUsername(username = '') {
  return String(username).trim().toLowerCase();
}

/** 同步获取脱敏后的用户列表（用于页面渲染与作者信息解析） */
export function listUsersSync() {
  return loadUsers().map(toSafeUser);
}

/** 同步根据 id 查找用户 */
export function findUserByIdSync(userId) {
  const user = loadUsers().find((item) => item.id === userId);
  return user ? toSafeUser(user) : null;
}

/**
 * 登录
 * @param {{ username: string, password: string, remember?: boolean }} credentials
 * @returns {Promise<{ user: object, remember: boolean }>}
 */
export async function login({ username, password, remember = true }) {
  await delay();
  const target = normalizeUsername(username);
  const user = loadUsers().find((item) => normalizeUsername(item.username) === target);

  // 用户名不存在与密码错误使用同一句提示，避免暴露账号是否存在
  if (!user || user.password !== password) {
    throw new Error('用户名或密码错误，请检查后重试');
  }

  return { user: toSafeUser(user), remember: Boolean(remember) };
}

/**
 * 注册新用户（默认角色为普通用户，不允许在前端注册管理员）
 * @param {{ username: string, name: string, email: string, password: string }} payload
 * @returns {Promise<object>} 脱敏后的新用户
 */
export async function register({ username, name, email, password }) {
  await delay();

  const users = loadUsers();
  const cleanUsername = String(username || '').trim();
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim();

  if (users.some((item) => normalizeUsername(item.username) === normalizeUsername(cleanUsername))) {
    throw new Error('该用户名已被注册，请换一个试试');
  }
  if (users.some((item) => String(item.email || '').toLowerCase() === cleanEmail.toLowerCase())) {
    throw new Error('该邮箱已被注册');
  }

  const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
  const profile = {
    ...cloneData(defaultAboutInfoTemplate),
    name: cleanName,
    email: cleanEmail,
    details: '欢迎来到我的博客！这是新注册的用户，还没有填写个人介绍。',
  };

  const newUser = {
    id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    username: cleanUsername,
    password,
    role: 'user',
    joinedAt: now,
    ...profile,
  };

  users.push(newUser);
  saveUsers(users);
  return toSafeUser(newUser);
}

/**
 * 更新个人资料（只允许修改白名单字段）
 * @param {string} userId
 * @param {object} patch
 * @returns {Promise<object>} 更新后的脱敏用户
 */
export async function updateProfile(userId, patch) {
  await delay();
  const users = loadUsers();
  const index = users.findIndex((item) => item.id === userId);
  if (index === -1) throw new Error('用户不存在，请重新登录');

  const next = { ...users[index] };
  EDITABLE_PROFILE_FIELDS.forEach((field) => {
    if (patch[field] !== undefined) {
      next[field] = typeof patch[field] === 'string' ? patch[field].trim() : patch[field];
    }
  });

  if (!next.name) throw new Error('昵称不能为空，请填写昵称');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email || '')) {
    throw new Error('请输入正确的邮箱地址');
  }

  users[index] = next;
  saveUsers(users);
  return toSafeUser(next);
}

/**
 * 修改指定用户的角色（仅管理员可操作，且不能修改自己的角色）
 * @param {string} actorId 操作者 id
 * @param {string} targetUserId 被操作用户 id
 * @param {'user' | 'admin'} role 目标角色
 * @returns {Promise<object>} 更新后的脱敏用户
 */
export async function updateUserRole(actorId, targetUserId, role) {
  await delay();
  if (!['user', 'admin'].includes(role)) throw new Error('无效的用户角色');
  if (actorId === targetUserId) throw new Error('不能修改自己的角色，避免失去管理权限');

  const users = loadUsers();
  const actor = users.find((item) => item.id === actorId);
  if (!actor || actor.role !== 'admin') throw new Error('只有管理员可以调整用户角色');

  const index = users.findIndex((item) => item.id === targetUserId);
  if (index === -1) throw new Error('目标用户不存在');

  users[index] = { ...users[index], role };
  saveUsers(users);
  return toSafeUser(users[index]);
}
