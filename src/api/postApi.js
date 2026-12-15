/**
 * 文章 Mock 接口
 * ---------------------------------------------------------------------------
 * 统一封装文章的读取与增删改，并在 Mock 层模拟后端的权限校验：
 *   - 只有登录用户可以发布文章
 *   - 只有作者本人或管理员可以编辑 / 删除文章
 *
 * 数据持久化在 localStorage，首次启动时写入 DEFAULT_POSTS。
 */
import dayjs from 'dayjs';
import { DEFAULT_POSTS } from './mockData';
import { STORAGE_KEYS, cloneData, readJson, writeJson } from '../utils/storage';
import { createExcerpt, stripHtml, toTimestamp } from '../utils/format';
import { sanitizeHtml } from '../utils/sanitize';

const MOCK_DELAY = 240;
const MAX_TAGS = 5;

function delay(ms = MOCK_DELAY) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function loadPosts() {
  const stored = readJson(STORAGE_KEYS.POSTS, null);
  if (Array.isArray(stored)) return stored;

  const seeded = cloneData(DEFAULT_POSTS);
  writeJson(STORAGE_KEYS.POSTS, seeded);
  return seeded;
}

function savePosts(posts) {
  writeJson(STORAGE_KEYS.POSTS, posts);
}

/** 对标签做去空白、去重、截断，保证入库数据干净 */
function normalizeTags(tags) {
  const list = Array.isArray(tags) ? tags : [];
  const unique = [];
  list.forEach((tag) => {
    const clean = String(tag || '').trim().slice(0, 12);
    if (clean && !unique.includes(clean)) unique.push(clean);
  });
  return unique.slice(0, MAX_TAGS);
}

/**
 * 规范化并校验文章输入。
 * 标题、分类、正文必填；摘要为空时自动从正文提取；正文在保存前清洗一次。
 */
function normalizePostInput(input = {}) {
  const title = String(input.title || '').trim();
  const category = String(input.category || '').trim();
  const tags = normalizeTags(input.tags);
  const content = sanitizeHtml(input.content || '');
  const plainContent = stripHtml(content).replace(/\s+/g, ' ').trim();

  if (!title) throw new Error('文章标题不能为空');
  if (title.length > 80) throw new Error('文章标题不能超过 80 个字');
  if (!category) throw new Error('请选择文章分类');
  if (tags.length === 0) throw new Error('请至少添加一个标签');
  if (!plainContent) throw new Error('文章内容不能为空');

  const summary = String(input.summary || '').trim()
    || createExcerpt(plainContent, 120);

  return {
    title,
    category,
    tags,
    summary: summary.slice(0, 200),
    content,
  };
}

/** 同步获取按发布时间倒序排列的文章列表 */
export function listPostsSync() {
  return [...loadPosts()].sort((a, b) => toTimestamp(b.date) - toTimestamp(a.date));
}

/** 同步根据 id 获取文章 */
export function findPostByIdSync(postId) {
  return loadPosts().find((item) => item.id === postId) || null;
}

/**
 * 发布文章
 * @param {object} payload { title, category, tags, summary, content }
 * @param {object} user 当前登录用户（脱敏对象）
 * @returns {Promise<object>} 新文章
 */
export async function createPost(payload, user) {
  await delay();
  if (!user || !user.id) throw new Error('请先登录后再发布文章');

  const normalized = normalizePostInput(payload);
  const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
  const post = {
    id: `post_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    ...normalized,
    author: user.username,
    authorId: user.id,
    date: now,
    updatedAt: now,
  };

  const posts = loadPosts();
  posts.push(post);
  savePosts(posts);
  return post;
}

/** 判断当前用户是否有权管理某篇文章 */
function assertCanManage(post, user, action = '操作') {
  if (!user || !user.id) throw new Error('请先登录');
  if (user.role === 'admin') return;
  if (post.authorId !== user.id) {
    throw new Error(`只能${action}自己发布的文章`);
  }
}

/**
 * 编辑文章（保留原作者、首次发布时间等不可变字段）
 * @param {string} postId
 * @param {object} payload
 * @param {object} user
 * @returns {Promise<object>} 更新后的文章
 */
export async function updatePost(postId, payload, user) {
  await delay();
  const posts = loadPosts();
  const index = posts.findIndex((item) => item.id === postId);
  if (index === -1) throw new Error('文章不存在或已被删除');

  const existing = posts[index];
  assertCanManage(existing, user, '编辑');

  const normalized = normalizePostInput(payload);
  const updated = {
    ...existing,
    ...normalized,
    updatedAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
  };

  posts[index] = updated;
  savePosts(posts);
  return updated;
}

/**
 * 删除文章
 * @param {string} postId
 * @param {object} user
 * @returns {Promise<string>} 被删除文章 id
 */
export async function deletePost(postId, user) {
  await delay();
  const posts = loadPosts();
  const index = posts.findIndex((item) => item.id === postId);
  if (index === -1) throw new Error('文章不存在或已被删除');

  assertCanManage(posts[index], user, '删除');
  posts.splice(index, 1);
  savePosts(posts);
  return postId;
}
