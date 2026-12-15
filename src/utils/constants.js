/**
 * 全局业务常量
 * ---------------------------------------------------------------------------
 * 文章分类、标签预设、分类主题色、分页大小等配置集中管理。
 * 新增分类时只需在 CATEGORIES 与 CATEGORY_META 中补充即可。
 */

/** 全站名称 */
export const APP_NAME = '墨记 Blog';

/** 文章分类列表 */
export const CATEGORIES = ['前端', '工程化', '设计', '数据可视化', '生活', '随笔', '读书'];

/** 分类视觉主题：列表封面、标签、图表统一使用 */
export const CATEGORY_META = {
  前端: { color: '#6366f1', gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' },
  工程化: { color: '#0ea5e9', gradient: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)' },
  设计: { color: '#ec4899', gradient: 'linear-gradient(135deg, #ec4899 0%, #fb923c 100%)' },
  数据可视化: { color: '#10b981', gradient: 'linear-gradient(135deg, #10b981 0%, #0d9488 100%)' },
  生活: { color: '#f59e0b', gradient: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)' },
  随笔: { color: '#8b5cf6', gradient: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)' },
  读书: { color: '#14b8a6', gradient: 'linear-gradient(135deg, #14b8a6 0%, #3b82f6 100%)' },
};

/** 未知分类的兜底主题 */
export const DEFAULT_CATEGORY_META = {
  color: '#64748b',
  gradient: 'linear-gradient(135deg, #64748b 0%, #94a3b8 100%)',
};

/** 获取分类主题，未知分类自动回退 */
export function getCategoryMeta(category) {
  return CATEGORY_META[category] || DEFAULT_CATEGORY_META;
}

/** 分类下拉选项 */
export const CATEGORY_OPTIONS = CATEGORIES.map((item) => ({ label: item, value: item }));

/** 预置标签：写文章时可直接选择，也支持手动输入新标签 */
export const PRESET_TAGS = [
  'React', 'JavaScript', 'CSS', 'Vite', 'Ant Design', 'React Router', 'Hooks',
  'Context', '工程化', '表单', '富文本', '权限', '状态管理', 'Recharts', '图表',
  'Mock', 'MockAPI', '设计', '交互', '归档', '效率', '读书', '笔记', '成长', '旅行', '摄影',
  '美食', '武汉', '攻略', '生活', '年度总结',
];

/** 用户角色文案 */
export const ROLE_LABELS = {
  admin: '管理员',
  user: '普通用户',
};

/**
 * 登录页演示账号（仅包含老师提供的 mockAPI 项目中的公开演示账号）。
 * 注意：不要在代码里列出其他同学注册的账号与密码。
 */
export const DEMO_ACCOUNTS = [
  {
    id: 'demo_teacher',
    username: 'teacher',
    password: 'demo123456',
    name: 'teacher 老师',
    role: 'admin',
    avatar: '/avatars/admin.svg',
  },
];

/** 首页每页文章数 */
export const POST_PAGE_SIZE = 6;

/** 首页排序选项 */
export const SORT_OPTIONS = [
  { label: '最新发布', value: 'latest' },
  { label: '最早发布', value: 'oldest' },
  { label: '标题排序', value: 'title' },
];
