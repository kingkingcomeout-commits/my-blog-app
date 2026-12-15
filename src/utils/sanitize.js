/**
 * HTML 安全处理工具
 * ---------------------------------------------------------------------------
 * 富文本内容最终会通过 dangerouslySetInnerHTML 渲染到页面上。
 * 虽然数据来自本地 Mock，但用户可能粘贴任意 HTML，因此：
 *   1. 保存前清洗一次；
 *   2. 渲染前再清洗一次（纵深防御）。
 * DOMPurify 会移除 script、事件属性、javascript: 链接等危险内容。
 */
import DOMPurify from 'dompurify';

/** 允许保留的标签与属性白名单（覆盖富文本编辑器所需能力） */
const PURIFY_CONFIG = {
  ALLOWED_TAGS: [
    'p', 'br', 'div', 'span',
    'h1', 'h2', 'h3', 'h4',
    'strong', 'b', 'em', 'i', 'u', 's', 'strike',
    'blockquote', 'ul', 'ol', 'li',
    'a', 'code', 'pre', 'hr',
    'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  ],
  ALLOWED_ATTR: ['href', 'title', 'target', 'rel', 'src', 'alt', 'width', 'height', 'class'],
  ALLOW_DATA_ATTR: false,
};

/**
 * 清洗 HTML，返回可安全渲染的字符串。
 * @param {string} html 待清洗的 HTML
 * @returns {string}
 */
export function sanitizeHtml(html = '') {
  return DOMPurify.sanitize(String(html), PURIFY_CONFIG);
}

/** 判断富文本内容是否为空（只有标签、空格或换行也算空） */
export function isRichTextEmpty(html = '') {
  const div = document.createElement('div');
  div.innerHTML = sanitizeHtml(html);
  return (div.textContent || '').replace(/\u00a0/g, ' ').trim().length === 0;
}
