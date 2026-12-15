/**
 * 用户业务接口（mockAPI 云端实现）
 * ---------------------------------------------------------------------------
 * 负责把 mockAPI 返回的原始用户记录规范化为页面使用的扁平用户模型，并完成：
 *   - 读取用户列表（过滤缺少用户名/密码的污染数据、按 id 去重）
 *   - 登录、注册（写入云端 /users）
 *   - 个人资料更新（合并完整记录后 PUT，避免丢失密码等字段）
 *   - 管理员调整用户角色
 *
 * 对外返回的用户对象都会移除 password。真实项目不能把密码明文暴露在
 * 前端，这里的“公开 mockAPI + 浏览器校验”仅用于课程演示。
 */
import dayjs from 'dayjs';
import {
  createUser,
  fetchUser,
  fetchUsers,
  updateUser,
} from './blogApi';
import { defaultAboutInfoTemplate } from './mockData';
import {
  EMAIL_PATTERN,
  PASSWORD_PATTERN,
  USERNAME_PATTERN,
} from '../utils/validators';
import {
  isAdminUser,
  isAdminUsername,
  normalizeUsername,
} from '../utils/permissions';

/** 允许用户通过个人中心修改的字段白名单 */
const EDITABLE_PROFILE_FIELDS = [
  'name', 'avatar', 'email', 'intro', 'details',
  'techStack', 'interests', 'github', 'linkedin', 'personalHomepage',
];

/** 把未知输入安全地转成去首尾空格的字符串 */
function cleanText(value) {
  return value === null || value === undefined ? '' : String(value).trim();
}

/**
 * 从原始 mockAPI 记录中提取一个资料字段。
 * 云端既有 aboutInfo 嵌套结构，也有旧版 / 手工录入的平铺结构，因此两者都兼容；
 * aboutInfo 优先（顶层 name/avatar 很可能是 mockAPI 自动生成的假数据）。
 */
function readProfileField(raw, about, field) {
  const nested = cleanText(about[field]);
  if (nested) return nested;
  return cleanText(raw[field]);
}

/**
 * 将 mockAPI 的原始记录规范化为页面统一使用的用户对象。
 * 注意：返回对象包含 password，仅限 API 层内部使用；出接口前必须 toSafeUser。
 */
export function normalizeUser(raw = {}) {
  const about = raw.aboutInfo && typeof raw.aboutInfo === 'object' ? raw.aboutInfo : {};
  const username = cleanText(raw.username);
  const password = raw.password === null || raw.password === undefined
    ? ''
    : String(raw.password);

  // 显式 role 优先；只有完全没有 role 的旧记录才按默认管理员用户名兜底
  let role = 'user';
  if (raw.role === 'admin' || raw.role === 'user') role = raw.role;
  else if (isAdminUsername(username)) role = 'admin';

  const profile = {};
  EDITABLE_PROFILE_FIELDS.forEach((field) => {
    profile[field] = readProfileField(raw, about, field) || defaultAboutInfoTemplate[field];
  });
  // 昵称是最关键的展示字段，缺失时至少回退到用户名
  profile.name = profile.name || username || defaultAboutInfoTemplate.name;

  const createdAt = cleanText(raw.createdAt);
  const joinedAt = cleanText(raw.joinedAt)
    || (createdAt && dayjs(createdAt).isValid() ? dayjs(createdAt).format('YYYY-MM-DD HH:mm:ss') : '');

  return {
    id: raw.id === null || raw.id === undefined ? '' : String(raw.id),
    username,
    password,
    role,
    joinedAt,
    ...profile,
  };
}

/** 生成对外可见的脱敏用户对象（不包含密码） */
function toSafeUser(user) {
  const safe = { ...user };
  delete safe.password;
  return safe;
}

/** 是否是可以正常登录的账号（过滤缺少用户名/密码的 Faker 残留数据） */
function isValidAccount(user) {
  return Boolean(user.id && user.username && user.password);
}

/**
 * 读取并规范化全部有效账号。
 * mockAPI 里可能存在重复 id（例如 id=61 有两条），这里按 id 去重并保留第一条。
 */
async function loadAccounts() {
  const rawList = await fetchUsers();
  if (!Array.isArray(rawList)) {
    throw new Error('mockAPI 返回的用户数据格式不正确');
  }
  const seenIds = new Set();
  return rawList
    .map(normalizeUser)
    .filter(isValidAccount)
    .filter((user) => {
      if (seenIds.has(user.id)) return false;
      seenIds.add(user.id);
      return true;
    });
}

/** 获取全部脱敏用户（用于页面作者信息解析与管理员用户列表） */
export async function listUsers() {
  const accounts = await loadAccounts();
  return accounts.map(toSafeUser);
}

/** 读取单条原始记录；用于 PUT 前拿回完整数据（包含 password / createdAt 等） */
async function fetchRawUserOrThrow(userId) {
  try {
    return await fetchUser(userId);
  } catch (error) {
    if (/\(404/.test(error.message || '') || /404/.test(error.message || '')) {
      throw new Error('用户不存在或已被删除，请重新登录');
    }
    throw error;
  }
}

/**
 * 登录
 * @param {{ username: string, password: string, remember?: boolean }} credentials
 * @returns {Promise<{ user: object, remember: boolean }>}
 */
export async function login({ username, password, remember = true }) {
  const target = normalizeUsername(username);
  const accounts = await loadAccounts();
  const user = accounts.find((item) => normalizeUsername(item.username) === target);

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
  const cleanUsername = cleanText(username);
  const cleanName = cleanText(name);
  const cleanEmail = cleanText(email);
  const cleanPassword = String(password ?? '');

  // API 层再次校验，避免绕过页面表单直接调用接口
  if (!USERNAME_PATTERN.test(cleanUsername)) {
    throw new Error('用户名需为 3-16 位字母、数字或下划线');
  }
  if (cleanName.length < 2 || cleanName.length > 20) {
    throw new Error('昵称长度需为 2-20 个字符');
  }
  if (!EMAIL_PATTERN.test(cleanEmail)) {
    throw new Error('请输入正确的邮箱地址');
  }
  if (!PASSWORD_PATTERN.test(cleanPassword)) {
    throw new Error('密码需为 6-20 位，且同时包含字母和数字');
  }

  const accounts = await loadAccounts();
  if (accounts.some((item) => normalizeUsername(item.username) === normalizeUsername(cleanUsername))) {
    throw new Error('该用户名已被注册，请换一个试试');
  }
  if (accounts.some((item) => String(item.email || '').toLowerCase() === cleanEmail.toLowerCase())) {
    throw new Error('该邮箱已被注册');
  }

  const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
  const profile = {
    ...defaultAboutInfoTemplate,
    name: cleanName,
    email: cleanEmail,
    details: '欢迎来到我的博客！这是新注册的用户，还没有填写个人介绍。',
  };

  // 同时写入平铺字段与 aboutInfo，兼容指南的数据结构与项目原有页面模型
  const newUser = await createUser({
    username: cleanUsername,
    password: cleanPassword,
    role: 'user',
    joinedAt: now,
    ...profile,
    aboutInfo: { ...profile },
  });

  return toSafeUser(normalizeUser(newUser));
}

/**
 * 更新个人资料（只允许修改白名单字段）。
 * mockAPI 的 PUT 会整体替换原记录，因此必须先读取原始记录再合并，
 * 否则 password、createdAt 等未提交的字段会被清空。
 *
 * @param {string} userId
 * @param {object} patch
 * @returns {Promise<object>} 更新后的脱敏用户
 */
export async function updateProfile(userId, patch = {}) {
  const rawUser = await fetchRawUserOrThrow(userId);
  const current = normalizeUser(rawUser);
  if (!isValidAccount(current)) throw new Error('用户不存在或已被删除，请重新登录');

  const next = { ...current };
  EDITABLE_PROFILE_FIELDS.forEach((field) => {
    if (patch[field] !== undefined) {
      next[field] = typeof patch[field] === 'string' ? patch[field].trim() : patch[field];
    }
  });

  if (!next.name) throw new Error('昵称不能为空，请填写昵称');
  if (!EMAIL_PATTERN.test(next.email || '')) {
    throw new Error('请输入正确的邮箱地址');
  }

  const about = {
    ...(rawUser.aboutInfo && typeof rawUser.aboutInfo === 'object' ? rawUser.aboutInfo : {}),
  };
  EDITABLE_PROFILE_FIELDS.forEach((field) => {
    about[field] = next[field];
  });

  const payload = { ...rawUser, ...next, aboutInfo: about };
  delete payload.id; // 记录 id 由 URL 指定，避免请求体中的旧 id 造成歧义

  const updatedRaw = await updateUser(userId, payload);
  return toSafeUser(normalizeUser(updatedRaw));
}

/**
 * 修改指定用户的角色（仅管理员可操作，且不能修改自己的角色）
 * @param {string} actorId 操作者 id
 * @param {string} targetUserId 被操作用户 id
 * @param {'user' | 'admin'} role 目标角色
 * @returns {Promise<object>} 更新后的脱敏用户
 */
export async function updateUserRole(actorId, targetUserId, role) {
  if (!['user', 'admin'].includes(role)) throw new Error('无效的用户角色');
  if (String(actorId) === String(targetUserId)) {
    throw new Error('不能修改自己的角色，避免失去管理权限');
  }

  const [actorRaw, targetRaw] = await Promise.all([
    fetchRawUserOrThrow(actorId),
    fetchRawUserOrThrow(targetUserId),
  ]);
  const actor = normalizeUser(actorRaw);
  if (!isValidAccount(actor) || !isAdminUser(actor)) {
    throw new Error('只有管理员可以调整用户角色');
  }

  const payload = { ...targetRaw, role };
  delete payload.id;
  const updatedRaw = await updateUser(targetUserId, payload);
  return toSafeUser(normalizeUser(updatedRaw));
}
