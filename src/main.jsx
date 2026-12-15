/**
 * 应用入口
 * ---------------------------------------------------------------------------
 * 1. 挂载 React 根节点
 * 2. 引入全局样式（主题变量、基础样式、布局、组件、页面与响应式）
 * 3. 生产环境注册 PWA Service Worker（离线缓存与安装支持）
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/theme.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/responsive.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// PWA：只在生产构建中注册，开发环境不注册以免缓存干扰调试
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('[PWA] Service Worker 注册失败：', error);
    });
  });
}
