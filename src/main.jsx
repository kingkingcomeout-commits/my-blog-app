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
import { API_BASE_URL } from './api/blogApi';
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
    // 首次访问（页面尚未被 Service Worker 控制）时，页面加载期间发出的
    // mockAPI 请求不会被 fetch 事件拦截；激活后主动让 SW 补缓存一次数据。
    const handledByServiceWorker = Boolean(navigator.serviceWorker.controller);

    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        if (handledByServiceWorker || !registration.active) return;
        registration.active.postMessage({
          type: 'CACHE_API_DATA',
          urls: [`${API_BASE_URL}/posts`, `${API_BASE_URL}/users`],
        });
      })
      .catch((error) => {
        console.warn('[PWA] Service Worker 注册失败：', error);
      });
  });
}
