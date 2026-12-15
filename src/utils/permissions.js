/**
 * 权限判断工具
 * ---------------------------------------------------------------------------
 * 集中处理“谁是管理员”“谁能管理某篇文章”等规则，避免页面、API 层
 * 各写一份判断逻辑，后续调整规则时只需改这里。
 *
 * 说明：mockAPI 是公开的演示后端，前端权限校验只能保证界面与演示逻辑正确，
 * 真正的生产系统必须由后端根据登录凭证再次鉴权。
 */

/** 没有显式 role 字段时，默认视为管理员的演示账号用户名 */
export const ADMIN_USERNAMES = ['teacher'];

/** 统一用户名比较口径：忽略首尾空格与大小写 */
export function normalizeUsername(username = '') {
  return String(username).trim().toLowerCase();
}

/** 判断用户名是否属于默认管理员账号 */
export function isAdminUsername(username = '') {
  return ADMIN_USERNAMES.includes(normalizeUsername(username));
}

/**
 * 判断用户是否是管理员。
 * 优先使用云端保存的 role 字段；只有旧数据没有 role 时才按用户名兜底，
 * 这样一旦显式设置了 role='user'，就不会再被用户名规则强行提升权限。
 */
export function isAdminUser(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'user') return false;
  return isAdminUsername(user.username);
}

/**
 * 判断用户能否编辑或删除某篇文章。
 * - 管理员可以管理所有文章；
 * - 作者本人可以管理自己的文章；
 * - 旧数据没有 authorId 时，回退到用户名比较。
 */
export function canManagePost(post, user) {
  if (!post || !user) return false;
  if (isAdminUser(user)) return true;

  const sameId = post.authorId
    && String(post.authorId) === String(user.id);
  const sameUsername = post.author
    && normalizeUsername(post.author) === normalizeUsername(user.username);
  return Boolean(sameId || sameUsername);
}
