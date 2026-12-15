/**
 * 全站底部 Footer：品牌介绍、快捷导航、热门分类与版权信息。
 */
import { Link } from 'react-router-dom';
import { Button, Tag } from 'antd';
import { ArrowUpOutlined, ReadOutlined } from '@ant-design/icons';
import { APP_NAME, CATEGORIES } from '../utils/constants';

/** 版权年份在模块加载时计算一次，避免在组件渲染过程中读取系统时间 */
const CURRENT_YEAR = new Date().getFullYear();

const footerLinks = [
  { to: '/', label: '首页' },
  { to: '/archive', label: '文章归档' },
  { to: '/about', label: '个人中心' },
  { to: '/write', label: '开始写作' },
];

export default function Footer() {
  const backToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <div className="footer-logo">
            <span className="brand-mark"><ReadOutlined /></span>
            <strong>{APP_NAME}</strong>
          </div>
          <p>
            一个使用 React + Ant Design 构建的前端博客系统，
            用 Mock 数据模拟后端接口，所有文章与用户数据保存在浏览器本地。
          </p>
        </div>

        <div className="footer-col">
          <h4>快捷导航</h4>
          <ul>
            {footerLinks.map((item) => (
              <li key={item.to}><Link to={item.to}>{item.label}</Link></li>
            ))}
          </ul>
        </div>

        <div className="footer-col">
          <h4>热门分类</h4>
          <div className="footer-tags">
            {CATEGORIES.slice(0, 5).map((category) => (
              <Link key={category} to={`/?category=${encodeURIComponent(category)}`}>
                <Tag>{category}</Tag>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {CURRENT_YEAR} {APP_NAME} · 用心记录每一次思考</span>
        <span className="footer-tech">React 19 · Ant Design 6 · Vite · Recharts</span>
        <Button type="text" size="small" icon={<ArrowUpOutlined />} onClick={backToTop}>
          回到顶部
        </Button>
      </div>
    </footer>
  );
}
