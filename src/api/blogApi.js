/**
 * mockAPI 接口封装
 * ---------------------------------------------------------------------------
 * 课程设计使用老师提供的 mockAPI 项目作为云端 Mock 后端。
 * 本文件只负责“发请求、检查响应、解析 JSON”，不掺杂任何业务校验；
 * 用户与文章的字段规范化放在 authApi / postApi 中，页面只调用它们。
 *
 * 默认地址来自课程指南；如果换成自己的 mockAPI 项目，可复制 .env.example
 * 为 .env.local，并通过 VITE_MOCK_API_BASE_URL 覆盖，无需改动源码。
 */
const DEFAULT_BASE_URL = 'https://69eeb73e9163f839f892d910.mockapi.io';

/** 接口根地址：去掉配置值末尾可能多余的一个或多个斜杠 */
export const API_BASE_URL = String(
  import.meta.env.VITE_MOCK_API_BASE_URL || DEFAULT_BASE_URL,
).replace(/\/+$/, '');

/** 单次请求超时时间（毫秒） */
const REQUEST_TIMEOUT = 15000;

/**
 * 统一的 fetch 封装
 * @param {string} path 以 / 开头的资源路径，例如 /posts
 * @param {RequestInit} options fetch 配置
 * @returns {Promise<any>} 解析后的 JSON；204 无内容时返回 null
 */
async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  // GET 请求不主动附加 Content-Type，避免触发不必要的 CORS 预检请求
  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('mockAPI 请求超时，请检查网络后重试');
    }
    throw new Error('无法连接 mockAPI，请检查网络后重试');
  } finally {
    window.clearTimeout(timer);
  }

  // 与 fetch 不同，mockAPI 的 404/500 不会自动抛错，这里统一检查 res.ok
  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const detail = data && typeof data === 'object' ? data.message || data.error : '';
    throw new Error(
      `mockAPI 请求失败（${response.status} ${response.statusText}）${detail ? `：${detail}` : ''}`,
    );
  }

  return data;
}

/* ------------------------------- 文章资源 ------------------------------- */

/** 获取全部文章 */
export function fetchPosts() {
  return request('/posts');
}

/** 获取单篇文章 */
export function fetchPost(postId) {
  return request(`/posts/${encodeURIComponent(postId)}`);
}

/** 新建文章：id 由 mockAPI 自动生成，调用方不要传 id */
export function createPost(post) {
  return request('/posts', {
    method: 'POST',
    body: JSON.stringify(post),
  });
}

/** 更新文章 */
export function updatePost(postId, post) {
  return request(`/posts/${encodeURIComponent(postId)}`, {
    method: 'PUT',
    body: JSON.stringify(post),
  });
}

/** 删除文章 */
export function deletePost(postId) {
  return request(`/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  });
}

/* ------------------------------- 用户资源 ------------------------------- */

/** 获取全部用户（包含明文密码，仅用于前端演示登录校验，切勿在页面直接展示） */
export function fetchUsers() {
  return request('/users');
}

/** 获取单个用户 */
export function fetchUser(userId) {
  return request(`/users/${encodeURIComponent(userId)}`);
}

/** 新建用户 */
export function createUser(user) {
  return request('/users', {
    method: 'POST',
    body: JSON.stringify(user),
  });
}

/** 更新用户（mockAPI 的 PUT 会整体替换记录，调用前需先读取完整原记录） */
export function updateUser(userId, user) {
  return request(`/users/${encodeURIComponent(userId)}`, {
    method: 'PUT',
    body: JSON.stringify(user),
  });
}
