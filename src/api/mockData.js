/**
 * 初始模板数据
 * ---------------------------------------------------------------------------
 * 用户与文章都保存在 mockAPI 云端，这里不再放本地种子数据。
 * 仅保留个人资料默认模板，供“我的”页面在云端字段缺失时兜底展示。
 */

/** 「我的」页面默认资料模板（字段与课程设计要求保持一致） */
export const defaultAboutInfoTemplate = {
  name: '未设置昵称',
  avatar: '/avatars/default.svg',
  intro: '这个人很神秘，什么也没留下。',
  details: '欢迎来到我的博客！请登录后完善您的个人信息！',
  email: '未设置邮箱',
  techStack: '暂无',
  interests: '暂无',
  github: '#',
  linkedin: '#',
  personalHomepage: '#',
};
