/**
 * 静态资源地址工具
 * ---------------------------------------------------------------------------
 * 项目既可以在本地根路径（/）运行，也会部署到 GitHub Pages 的项目子路径
 * （/my-blog-app/）。Vite 会自动改写 index.html 与 import 资源，但运行时代码里
 * 拼出来的本地路径（如云端用户资料中的 /avatars/admin.svg）不会自动加前缀，
 * 因此统一通过这里解析。外链 http(s)、data:、blob: 保持不变。
 */
export function resolveAssetUrl(path) {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path) || path.startsWith('//')) return path;

  const base = import.meta.env.BASE_URL || '/';
  // 根路径部署时所有 /xxx 本来就在正确位置；子路径部署时避免重复添加前缀
  if (path.startsWith(base)) return path;
  return `${base}${path.replace(/^\/+/, '')}`;
}
