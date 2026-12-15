/**
 * 文本与日期格式化工具
 * ---------------------------------------------------------------------------
 * 页面中多次出现的日期展示、HTML 去标签、摘要截断、阅读时长估算等逻辑
 * 统一放在这里，保证各处展示口径一致。
 */
import dayjs from 'dayjs';

/** 按指定格式输出日期，非法日期返回空字符串 */
export function formatDate(input, pattern = 'YYYY-MM-DD') {
  if (!input) return '';
  const date = dayjs(input);
  return date.isValid() ? date.format(pattern) : '';
}

/** 常见中文日期时间格式：2026-12-15 09:30 */
export function formatDateTime(input) {
  return formatDate(input, 'YYYY-MM-DD HH:mm');
}

/** 判断日期是否合法 */
export function isValidDate(input) {
  return Boolean(input) && dayjs(input).isValid();
}

/**
 * 去除 HTML 标签，得到纯文本。
 * 优先使用浏览器的 DOMParser（能正确处理实体与换行），
 * 在非浏览器环境下退化为正则替换。
 */
export function stripHtml(html = '') {
  const source = String(html);
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    return (doc.body.textContent || '').replace(/\u00a0/g, ' ');
  }
  return source
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

/** 合并多余空白并按最大长度截断，超出部分补省略号 */
export function createExcerpt(input = '', maxLength = 120) {
  const text = String(input).replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}…`;
}

/** 基于纯文本字数估算阅读时长（中文按约 400 字/分钟） */
export function estimateReadingTime(html = '') {
  const text = stripHtml(html).replace(/\s+/g, '');
  return Math.max(1, Math.ceil(text.length / 400));
}

/** 统计正文字数（不含空白与标签） */
export function countContentWords(html = '') {
  return stripHtml(html).replace(/\s+/g, '').length;
}

/** 把 YYYY-MM-DD HH:mm:ss 字符串解析为时间戳，用于排序 */
export function toTimestamp(input) {
  const date = dayjs(input);
  return date.isValid() ? date.valueOf() : 0;
}
