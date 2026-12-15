/**
 * 应用根组件
 * ---------------------------------------------------------------------------
 * 负责组装全局 Provider 与路由表：
 *
 *   ThemeProvider（主题） → AuthProvider（登录态） → PostProvider（文章数据）
 *     → ConfigProvider（Ant Design 中文语言包 + 明暗主题算法 + 主题 Token）
 *       → AntdApp（message / modal 的 Context 容器）
 *         → BrowserRouter → 路由表
 *
 * 路由权限：
 *   - 公开：/、/post/:id、/auth
 *   - 登录可访问：/archive、/about、/write、/write/:id
 *   - 仅管理员：/admin
 *   - 其他：404
 */
import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { App as AntdApp, Button, ConfigProvider, Result, Spin, theme as antdTheme } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import zhCN from 'antd/locale/zh_CN';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { PostProvider } from './context/PostContext';
import { useAuth } from './hooks/useAuth';
import { usePosts } from './hooks/usePosts';
import { useTheme } from './hooks/useTheme';
import AppLayout from './components/AppLayout';
import PrivateRoute from './components/PrivateRoute';
import Home from './pages/Home';
import PostDetail from './pages/PostDetail';
import Auth from './pages/Auth';
import Archive from './pages/Archive';
import About from './pages/About';
import WritePost from './pages/WritePost';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';

/**
 * 路由 basename：本地根路径部署时为 /，GitHub Pages 项目站点时为 /my-blog-app。
 * Vite 的 BASE_URL 带尾部斜杠，React Router 的 basename 需要去掉尾部斜杠。
 */
const ROUTER_BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

/**
 * 数据门：mockAPI 是异步接口，首次进入时必须先等待用户与文章加载完成。
 * 加载期间显示 Loading，失败时给出错误说明和重试按钮，避免页面在数据空档期闪现。
 */
function DataGate({ children }) {
  const { usersLoading, authError, refreshUsers } = useAuth();
  const { postsLoading, postsError, refreshPosts } = usePosts();
  const [retrying, setRetrying] = useState(false);

  const loading = usersLoading || postsLoading;
  const error = authError || postsError;

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const jobs = [];
      if (authError) jobs.push(refreshUsers());
      if (postsError) jobs.push(refreshPosts());
      if (jobs.length) await Promise.all(jobs);
    } catch {
      // 错误已经写入 Context，DataGate 会继续保持错误态并允许再次重试
    } finally {
      setRetrying(false);
    }
  };

  if (loading) {
    return (
      <div className="app-data-gate">
        <Spin size="large" />
        <p>正在连接 mockAPI，加载云端博客数据…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-data-gate">
        <Result
          status="warning"
          title="云端数据加载失败"
          subTitle={error.message || '请检查网络连接后重试。'}
          extra={(
            <Button
              type="primary"
              icon={<ReloadOutlined />}
              loading={retrying}
              onClick={handleRetry}
            >
              重新加载
            </Button>
          )}
        />
      </div>
    );
  }

  return children;
}

/** 路由表与 Ant Design 主题配置 */
function AppRoutes() {
  const { isDark } = useTheme();

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        // 暗色模式使用 Ant Design 官方暗色算法，自定义 CSS 变量另由 ThemeContext 同步
        algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: '#6366f1',
          colorInfo: '#6366f1',
          colorLink: '#6366f1',
          borderRadius: 12,
          fontFamily: "'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', sans-serif",
        },
      }}
    >
      <AntdApp>
        <DataGate>
          <BrowserRouter basename={ROUTER_BASENAME}>
            <Routes>
              <Route element={<AppLayout />}>
                {/* 公开页面 */}
                <Route path="/" element={<Home />} />
                <Route path="/post/:id" element={<PostDetail />} />
                <Route path="/auth" element={<Auth />} />

                {/* 需要登录的页面 */}
                <Route
                  path="/archive"
                  element={<PrivateRoute><Archive /></PrivateRoute>}
                />
                <Route
                  path="/about"
                  element={<PrivateRoute><About /></PrivateRoute>}
                />
                <Route
                  path="/write"
                  element={<PrivateRoute><WritePost /></PrivateRoute>}
                />
                <Route
                  path="/write/:id"
                  element={<PrivateRoute><WritePost /></PrivateRoute>}
                />

                {/* 仅管理员可访问 */}
                <Route
                  path="/admin"
                  element={<PrivateRoute requiredRole="admin"><Admin /></PrivateRoute>}
                />

                {/* 404 兜底 */}
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </DataGate>
      </AntdApp>
    </ConfigProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PostProvider>
          <AppRoutes />
        </PostProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
