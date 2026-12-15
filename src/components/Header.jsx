/**
 * 全站顶部导航栏
 * ---------------------------------------------------------------------------
 * - 桌面端：水平菜单 + 写文章按钮 + 主题切换 + 登录态/用户下拉菜单
 * - 移动端：收起为抽屉菜单，保证小屏可用
 * - 导航项会根据登录态和管理员角色动态显示
 */
import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { App, Avatar, Button, Drawer, Dropdown, Menu, Space, Tooltip } from 'antd';
import {
  AppstoreOutlined,
  EditOutlined,
  FolderOpenOutlined,
  HomeOutlined,
  LoginOutlined,
  LogoutOutlined,
  MenuOutlined,
  MoonOutlined,
  ReadOutlined,
  SafetyCertificateOutlined,
  SunOutlined,
  UserAddOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { APP_NAME } from '../utils/constants';
import { resolveAssetUrl } from '../utils/assets';

export default function Header() {
  const { currentUser, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const { modal, message } = App.useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  /** 当前路由对应的高亮菜单 key（文章详情高亮“首页”） */
  const activeKey = useMemo(() => {
    const path = location.pathname;
    if (path === '/') return '/';
    if (path.startsWith('/post/')) return '/';
    if (path.startsWith('/archive')) return '/archive';
    if (path.startsWith('/about')) return '/about';
    if (path.startsWith('/write')) return '/write';
    if (path.startsWith('/admin')) return '/admin';
    return '';
  }, [location.pathname]);

  /** 导航菜单项（管理后台仅管理员可见） */
  const navItems = useMemo(() => {
    const items = [
      { key: '/', icon: <HomeOutlined />, label: <Link to="/">首页</Link> },
      { key: '/archive', icon: <FolderOpenOutlined />, label: <Link to="/archive">归档</Link> },
      { key: '/about', icon: <UserOutlined />, label: <Link to="/about">我的</Link> },
      { key: '/write', icon: <EditOutlined />, label: <Link to="/write">写文章</Link> },
    ];
    if (isAdmin) {
      items.push({
        key: '/admin',
        icon: <SafetyCertificateOutlined />,
        label: <Link to="/admin">管理后台</Link>,
      });
    }
    return items;
  }, [isAdmin]);

  /** 关闭移动端抽屉并跳转 */
  const go = (path, state) => {
    setMobileOpen(false);
    navigate(path, state ? { state } : undefined);
  };

  /** 退出登录需要二次确认 */
  const handleLogout = () => {
    setMobileOpen(false);
    modal.confirm({
      title: '确认退出登录？',
      content: '退出后仍可浏览公开文章，但需要重新登录才能写作和管理。',
      okText: '退出登录',
      cancelText: '再想想',
      okButtonProps: { danger: true },
      onOk: () => {
        logout();
        message.success('已安全退出');
        navigate('/');
      },
    });
  };

  const userMenuItems = [
    { key: 'about', icon: <UserOutlined />, label: '个人中心' },
    { key: 'write', icon: <EditOutlined />, label: '写文章' },
    ...(isAdmin ? [{ key: 'admin', icon: <SafetyCertificateOutlined />, label: '管理后台' }] : []),
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true },
  ];

  const onUserMenuClick = ({ key }) => {
    if (key === 'logout') {
      handleLogout();
      return;
    }
    const routeMap = { about: '/about', write: '/write', admin: '/admin' };
    navigate(routeMap[key] || '/');
  };

  const themeButton = (
    <Tooltip title={isDark ? '切换到浅色模式' : '切换到深色模式'}>
      <Button
        type="text"
        shape="circle"
        className="header-icon-btn"
        aria-label="切换主题"
        icon={isDark ? <SunOutlined /> : <MoonOutlined />}
        onClick={toggleTheme}
      />
    </Tooltip>
  );

  return (
    <header className="site-header">
      <div className="header-inner">
        {/* 品牌 Logo */}
        <Link to="/" className="brand" aria-label={`${APP_NAME} 首页`}>
          <span className="brand-mark"><ReadOutlined /></span>
          <span className="brand-text">
            <strong>墨记</strong>
            <small>记录思考 · 沉淀成长</small>
          </span>
        </Link>

        {/* 桌面端导航 */}
        <nav className="desktop-nav" aria-label="主导航">
          <Menu
            mode="horizontal"
            selectedKeys={[activeKey]}
            items={navItems}
            className="header-menu"
            overflowedIndicator={<AppstoreOutlined />}
          />
        </nav>

        {/* 右侧操作区 */}
        <div className="header-actions">
          {themeButton}
          <Button
            type="primary"
            className="header-cta"
            icon={<EditOutlined />}
            onClick={() => go('/write')}
          >
            写文章
          </Button>

          {currentUser ? (
            <Dropdown menu={{ items: userMenuItems, onClick: onUserMenuClick }} trigger={['click']} placement="bottomRight">
              <button type="button" className="user-trigger" aria-label="打开用户菜单">
                <Avatar src={resolveAssetUrl(currentUser.avatar)} size={34}>{currentUser.name?.slice(0, 1)}</Avatar>
                <span className="user-trigger-name">{currentUser.name || currentUser.username}</span>
              </button>
            </Dropdown>
          ) : (
            <Space className="auth-buttons" size={8}>
              <Button
                type="text"
                className="header-login-btn"
                icon={<LoginOutlined />}
                onClick={() => go('/auth')}
              >
                登录
              </Button>
              <Button
                type="primary"
                ghost
                className="header-login-btn"
                icon={<UserAddOutlined />}
                onClick={() => go('/auth', { mode: 'register' })}
              >
                注册
              </Button>
            </Space>
          )}

          <Button
            type="text"
            shape="circle"
            className="mobile-menu-btn"
            aria-label="打开移动端菜单"
            icon={<MenuOutlined />}
            onClick={() => setMobileOpen(true)}
          />
        </div>
      </div>

      {/* 移动端抽屉菜单 */}
      <Drawer
        title="导航菜单"
        placement="right"
        size={280}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        className="mobile-drawer"
      >
        <Menu
          mode="inline"
          selectedKeys={[activeKey]}
          items={navItems}
          onClick={() => setMobileOpen(false)}
          style={{ borderInlineEnd: 'none' }}
        />
        <div className="mobile-auth">
          {currentUser ? (
            <>
              <div className="mobile-user-card">
                <Avatar src={resolveAssetUrl(currentUser.avatar)} size={44}>{currentUser.name?.slice(0, 1)}</Avatar>
                <div>
                  <strong>{currentUser.name || currentUser.username}</strong>
                  <span>{isAdmin ? '管理员' : '普通用户'}</span>
                </div>
              </div>
              <Button danger block icon={<LogoutOutlined />} onClick={handleLogout}>
                退出登录
              </Button>
            </>
          ) : (
            <Space orientation="vertical" style={{ width: '100%' }}>
              <Button block icon={<LoginOutlined />} onClick={() => go('/auth')}>登录</Button>
              <Button type="primary" block icon={<UserAddOutlined />} onClick={() => go('/auth', { mode: 'register' })}>
                注册账号
              </Button>
            </Space>
          )}
        </div>
      </Drawer>
    </header>
  );
}
