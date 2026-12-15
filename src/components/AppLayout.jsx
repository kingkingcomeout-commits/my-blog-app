/**
 * 全局页面布局：Header + 内容区 + Footer。
 * 路由页面通过 <Outlet /> 渲染，保证公共头部和底部只挂载一次。
 */
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import ScrollToTop from './ScrollToTop';

export default function AppLayout() {
  return (
    <div className="app-shell">
      <ScrollToTop />
      <Header />
      <main className="app-main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
