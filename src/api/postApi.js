/**
 * 文章业务接口（mockAPI 云端实现）
 * ---------------------------------------------------------------------------
 * 云端 mockAPI 的 posts 资源字段为：
 *   id / title / author / date / tags / summary / content
 * 其中 content 按课程指南使用 Markdown 保存；而本项目的富文本编辑器、
 * 字数统计和详情页排版都基于 HTML，因此在这一层统一做双向转换：
 *   - 读取云端数据：Markdown → HTML → DOMPurify 清洗
 *   - 写入云端数据：校验后的 HTML → Markdown
 * 同时兼容云端已有的扩展字段 category / authorId / updatedAt；旧文章没有
 * 这些字段时，分别用标签推断分类、用作者用户名关联用户、用发布时间兜底。
 *
 * 权限校验（仅作者本人或管理员可编辑/删除）会在 API 层再次执行，
 * 页面上的按钮显隐只是第一层体验保护。
 */
import dayjs from 'dayjs';
import { marked } from 'marked';
import TurndownService from 'turndown';
import {
  createPost as createPostRequest,
  deletePost as deletePostRequest,
  fetchPost,
  fetchPosts,
  updatePost as updatePostRequest,
} from './blogApi';
import { CATEGORIES } from '../utils/constants';
import { canManagePost } from '../utils/permissions';
import {
  createExcerpt,
  stripHtml,
  toTimestamp,
} from '../utils/format';
import { sanitizeHtml } from '../utils/sanitize';

const MAX_TAGS = 5;

/** HTML → Markdown 转换器：与富文本编辑器支持的标题、列表、引用、代码块等对齐 */
const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
  strongDelimiter: '**',
});

/**
 * Markdown → 安全 HTML。
 * 云端旧文章的 content 是 Markdown；如果遇到已经包含 HTML 的内容，
 * marked 会原样保留 HTML，随后仍会经过 DOMPurify 白名单清洗。
 */
function markdownToHtml(markdown = '') {
  const html = marked.parse(String(markdown ?? ''), { gfm: true, breaks: false });
  return sanitizeHtml(typeof html === 'string' ? html : '');
}

/** 安全 HTML → Markdown，写入 mockAPI 前调用 */
function htmlToMarkdown(html = '') {
  return turndown.turndown(sanitizeHtml(html));
}

/** 标签去空白、去重、限制数量 */
function normalizeTags(tags) {
  const list = Array.isArray(tags)
    ? tags
    : (typeof tags === 'string' ? tags.split(/[,，]/) : []);
  const unique = [];
  list.forEach((tag) => {
    const clean = String(tag || '').trim().slice(0, 12);
    if (clean && !unique.includes(clean)) unique.push(clean);
  });
  return unique.slice(0, MAX_TAGS);
}

/**
 * 为缺少 category 的云端旧文章推断分类。
 * 只影响展示和筛选，用户编辑保存后会把推断结果写回云端。
 */
function inferCategory(title = '', tags = []) {
  const text = `${title} ${tags.join(' ')}`.toLowerCase();
  if (/数据|图表|recharts|可视化/.test(text)) return '数据可视化';
  if (/mock|部署|工程化|vite|构建|环境|api|git|vercel|netlify/.test(text)) return '工程化';
  if (/react|hooks|路由|router|前端|ant design|javascript|组件|html|浏览器/.test(text)) return '前端';
  if (/设计|界面|ui|交互|样式|css|视觉/.test(text)) return '设计';
  if (/生活|旅行|美食|武汉|咖啡|摄影/.test(text)) return '生活';
  if (/读书|阅读|书|笔记/.test(text)) return '读书';
  return '随笔';
}

/**
 * 将 mockAPI 原始文章规范化为页面统一使用的文章对象（content 为安全 HTML）。
 */
function normalizePost(raw = {}) {
  const title = String(raw.title || '').trim() || '未命名文章';
  const tags = normalizeTags(raw.tags);
  const category = CATEGORIES.includes(raw.category)
    ? raw.category
    : inferCategory(title, tags);

  const content = sanitizeHtml(markdownToHtml(raw.content || ''));
  const summary = String(raw.summary || '').trim()
    || createExcerpt(stripHtml(content).replace(/\s+/g, ' '), 120);

  const createdAt = raw.createdAt
    ? dayjs(raw.createdAt).format('YYYY-MM-DD HH:mm:ss')
    : '';
  const date = String(raw.date || '').trim() || createdAt;
  const updatedAt = String(raw.updatedAt || '').trim() || date;

  return {
    id: raw.id === null || raw.id === undefined ? '' : String(raw.id),
    title,
    author: String(raw.author || raw.name || '匿名作者').trim(),
    authorId: raw.authorId === null || raw.authorId === undefined ? '' : String(raw.authorId),
    date,
    updatedAt,
    category,
    tags,
    summary,
    content,
  };
}

/**
 * 规范化并校验文章输入（content 仍为 HTML）。
 * 标题、分类、标签、正文必填；摘要为空时自动从正文提取；保存前清洗正文。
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
  if (!CATEGORIES.includes(category)) throw new Error('文章分类无效，请重新选择');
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

/** 读取云端单篇原始记录，404 时转换为更易懂的提示 */
async function fetchRawPostOrThrow(postId) {
  try {
    return await fetchPost(postId);
  } catch (error) {
    if (/404/.test(error.message || '')) {
      throw new Error('文章不存在或已被删除');
    }
    throw error;
  }
}

/** 判断当前用户是否有权管理某篇文章 */
function assertCanManage(post, user, action = '操作') {
  if (!user || !user.id) throw new Error('请先登录');
  if (!canManagePost(post, user)) {
    throw new Error(`只能${action}自己发布的文章`);
  }
}

/**
 * 异步获取按发布时间倒序排列的文章列表。
 * @returns {Promise<object[]>}
 */
export async function listPosts() {
  const rawList = await fetchPosts();
  if (!Array.isArray(rawList)) {
    throw new Error('mockAPI 返回的文章数据格式不正确');
  }
  return rawList
    .map(normalizePost)
    .sort((a, b) => toTimestamp(b.date) - toTimestamp(a.date));
}

/**
 * 发布文章
 * @param {object} payload { title, category, tags, summary, content(HTML) }
 * @param {object} user 当前登录用户（脱敏对象）
 * @returns {Promise<object>} 规范化后的新文章（content 为 HTML）
 */
export async function createPost(payload, user) {
  if (!user || !user.id) throw new Error('请先登录后再发布文章');

  const normalized = normalizePostInput(payload);
  const now = dayjs().format('YYYY-MM-DD HH:mm:ss');

  const cloudRecord = {
    title: normalized.title,
    author: user.username,
    authorId: String(user.id),
    date: now,
    tags: normalized.tags,
    summary: normalized.summary,
    content: htmlToMarkdown(normalized.content),
    category: normalized.category,
    updatedAt: now,
  };

  const created = await createPostRequest(cloudRecord);
  return normalizePost(created);
}

/**
 * 编辑文章（保留原作者与首次发布时间等不可变字段）
 * @param {string} postId
 * @param {object} payload
 * @param {object} user
 * @returns {Promise<object>} 更新后的文章
 */
export async function updatePost(postId, payload, user) {
  const rawPost = await fetchRawPostOrThrow(postId);
  const existing = normalizePost(rawPost);
  assertCanManage(existing, user, '编辑');

  const normalized = normalizePostInput(payload);
  const now = dayjs().format('YYYY-MM-DD HH:mm:ss');

  // 旧文章可能没有 authorId；作者本人编辑时顺手补上，便于后续权限判断
  const authorId = existing.authorId
    || (existing.author === user.username ? String(user.id) : '');

  const cloudRecord = {
    ...rawPost,
    ...normalized,
    author: existing.author,
    authorId,
    date: existing.date,
    content: htmlToMarkdown(normalized.content),
    updatedAt: now,
  };
  delete cloudRecord.id;

  const updated = await updatePostRequest(postId, cloudRecord);
  return normalizePost(updated);
}

/**
 * 删除文章
 * @param {string} postId
 * @param {object} user
 * @returns {Promise<string>} 被删除文章 id
 */
export async function deletePost(postId, user) {
  const rawPost = await fetchRawPostOrThrow(postId);
  const existing = normalizePost(rawPost);
  assertCanManage(existing, user, '删除');
  await deletePostRequest(postId);
  return String(postId);
}
