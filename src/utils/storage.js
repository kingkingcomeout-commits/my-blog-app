/**
 * 本地存储工具
 * ---------------------------------------------------------------------------
 * 本项目是纯前端 Mock 版本，所有业务数据统一保存在浏览器本地：
 *   - localStorage   ：持久化用户、文章、主题等数据（关闭浏览器后仍保留）
 *   - sessionStorage ：保存「不记住我」时的登录会话（关闭标签页即失效）
 *
 * 这里集中封装了读写与会话管理，避免在业务代码中散落大量 try/catch。
 * 如果浏览器禁用了本地存储（如部分隐私模式），读写会自动降级为空数据，
 * 页面仍可打开，只是无法持久化。
 */

/** 所有本地存储键统一在此声明，修改数据结构版本号时只需改这里 */
export const STORAGE_KEYS = Object.freeze({
  USERS: 'my_blog_users_v1',
  POSTS: 'my_blog_posts_v1',
  SESSION: 'my_blog_session_v1',
  THEME: 'my_blog_theme_v1',
});

/** 安全读取 JSON，解析失败或存储不可用时返回 fallback */
export function readJson(key, fallback = null, storage = getStorage('localStorage')) {
  try {
    const raw = storage?.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`[storage] 读取 ${key} 失败，已使用默认值`, error);
    return fallback;
  }
}

/** 安全写入 JSON，返回是否写入成功 */
export function writeJson(key, value, storage = getStorage('localStorage')) {
  try {
    storage?.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`[storage] 写入 ${key} 失败`, error);
    return false;
  }
}

/** 安全删除某个键 */
export function removeItem(key, storage = getStorage('localStorage')) {
  try {
    storage?.removeItem(key);
  } catch (error) {
    console.warn(`[storage] 删除 ${key} 失败`, error);
  }
}

/**
 * 获取指定 Storage 实例。
 * 某些环境下访问 window.localStorage 本身就会抛错，因此这里做一层保护。
 */
function getStorage(type) {
  try {
    return window[type];
  } catch {
    return null;
  }
}

/** 深拷贝普通对象/数组，防止 Mock 常量被业务代码直接修改 */
export function cloneData(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

/* ------------------------------ 登录会话管理 ------------------------------ */

/**
 * 保存登录会话。
 * @param {string} userId 用户 id
 * @param {boolean} remember 是否长期记住：true 写入 localStorage，false 写入 sessionStorage
 */
export function saveSession(userId, remember = true) {
  const payload = { userId, loginAt: Date.now() };
  const local = getStorage('localStorage');
  const session = getStorage('sessionStorage');
  // 两个存储只保留一份会话，避免「记住我」与临时会话同时存在造成歧义
  removeItem(STORAGE_KEYS.SESSION, local);
  removeItem(STORAGE_KEYS.SESSION, session);
  if (remember) writeJson(STORAGE_KEYS.SESSION, payload, local);
  else writeJson(STORAGE_KEYS.SESSION, payload, session);
}

/** 读取登录会话：优先 sessionStorage，其次 localStorage */
export function readSession() {
  const fromSession = readJson(STORAGE_KEYS.SESSION, null, getStorage('sessionStorage'));
  if (fromSession) return fromSession;
  return readJson(STORAGE_KEYS.SESSION, null, getStorage('localStorage'));
}

/** 清空两份会话 */
export function clearSession() {
  removeItem(STORAGE_KEYS.SESSION, getStorage('localStorage'));
  removeItem(STORAGE_KEYS.SESSION, getStorage('sessionStorage'));
}

/** 清空所有业务数据（管理员页的「恢复演示数据」会调用） */
export function resetAllStorage() {
  Object.values(STORAGE_KEYS).forEach((key) => {
    removeItem(key, getStorage('localStorage'));
    removeItem(key, getStorage('sessionStorage'));
  });
}
