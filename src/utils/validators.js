/**
 * 表单校验规则与常量
 * ---------------------------------------------------------------------------
 * 登录、注册、个人资料等表单共用同一套规则，避免每个页面各写一份。
 */

/** 用户名：3-16 位字母、数字或下划线 */
export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,16}$/;

/** 密码：6-20 位，必须同时包含字母和数字（允许常见特殊字符） */
export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*?&._-]{6,20}$/;

/** 判断是否为外部可访问链接 */
export function isHttpUrl(value = '') {
  return /^https?:\/\/[^\s]+$/i.test(value);
}

/**
 * 判断头像地址是否可用：支持 http(s) 链接、站内绝对路径与 data:image。
 * 留空或使用 # 占位也视为合法，展示时会回退到默认头像。
 */
export function isValidAvatarUrl(value = '') {
  if (!value || value === '#') return true;
  return isHttpUrl(value) || value.startsWith('/') || /^data:image\//i.test(value);
}

/**
 * 判断个人链接是否合法：允许留空、# 占位或 http(s) 地址。
 */
export function isValidProfileUrl(value = '') {
  if (!value || value === '#') return true;
  return isHttpUrl(value);
}

/** 邮箱格式（与 Ant Design type: 'email' 校验保持一致即可） */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
