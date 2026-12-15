/**
 * 404 页面
 * ---------------------------------------------------------------------------
 * 访问不存在的路由时展示，提供「返回首页」和「返回上一页」两个出口。
 */
import { Button, Result } from 'antd';
import { useNavigate } from 'react-router-dom';
import { HomeOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { usePageTitle } from '../hooks/usePageTitle';

export default function NotFound() {
  usePageTitle('页面未找到');
  const navigate = useNavigate();

  return (
    <div className="page-container not-found-page">
      <Result
        status="404"
        title="404"
        subTitle="抱歉，你访问的页面不存在，可能已被删除或链接有误。"
        extra={[
          <Button key="home" type="primary" icon={<HomeOutlined />} onClick={() => navigate('/')}>
            返回首页
          </Button>,
          <Button key="back" icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
            返回上一页
          </Button>,
        ]}
      />
    </div>
  );
}
