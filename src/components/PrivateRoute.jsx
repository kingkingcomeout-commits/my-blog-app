/**
 * 私有路由守卫
 * ---------------------------------------------------------------------------
 * 1. 未登录：重定向到登录页，并通过 location.state.from 记录原目标地址，
 *    登录成功后自动跳回原访问页面。
 * 2. 已登录但角色不满足 requiredRole：展示 403 无权限页面。
 */
import { Navigate, Link, useLocation } from 'react-router-dom';
import { Button, Result } from 'antd';
import { useAuth } from '../hooks/useAuth';

export default function PrivateRoute({ children, requiredRole }) {
  const { currentUser } = useAuth();
  const location = useLocation();

  if (!currentUser) {
    return (
      <Navigate
        to="/auth"
        replace
        state={{
          from: {
            pathname: location.pathname,
            search: location.search,
            hash: location.hash,
          },
        }}
      />
    );
  }

  if (requiredRole && currentUser.role !== requiredRole) {
    return (
      <Result
        className="page-result"
        status="403"
        title="403"
        subTitle="抱歉，你没有权限访问该页面，该功能仅对管理员开放。"
        extra={(
          <Button type="primary">
            <Link to="/">返回首页</Link>
          </Button>
        )}
      />
    );
  }

  return children;
}
