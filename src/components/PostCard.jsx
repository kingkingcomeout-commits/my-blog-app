/**
 * 文章卡片组件
 * ---------------------------------------------------------------------------
 * 用于首页文章列表与个人中心“我的文章”列表。
 * 展示分类、日期、阅读时长、标题、摘要、标签及作者信息。
 */
import { Link } from 'react-router-dom';
import { Avatar, Card, Tag } from 'antd';
import { ClockCircleOutlined, EyeOutlined } from '@ant-design/icons';
import { useAuth } from '../hooks/useAuth';
import { getCategoryMeta } from '../utils/constants';
import { formatDate, estimateReadingTime } from '../utils/format';
import { resolveAssetUrl } from '../utils/assets';

export default function PostCard({ post }) {
  const { getUserById, getUserByUsername } = useAuth();
  // 优先通过 authorId 精确查找，兼容历史数据只用 username 关联的情况
  const author = getUserById(post.authorId) || getUserByUsername(post.author);
  const meta = getCategoryMeta(post.category);
  const readMinutes = estimateReadingTime(post.content);

  return (
    <article className="post-card-wrap">
      <Card
        className="post-card"
        hoverable
        cover={(
          <Link
            to={`/post/${post.id}`}
            className="post-cover"
            style={{ background: meta.gradient }}
            aria-label={`阅读文章：${post.title}`}
          >
            <span className="post-cover-category">{post.category}</span>
            <span className="post-cover-date">{formatDate(post.date)}</span>
            <span className="post-cover-title">{post.title}</span>
          </Link>
        )}
      >
        <div className="post-card-top">
          <div className="post-card-tags">
            {(post.tags || []).slice(0, 3).map((tag) => (
              <Link key={tag} to={`/?tag=${encodeURIComponent(tag)}`}>
                <Tag color="processing"># {tag}</Tag>
              </Link>
            ))}
          </div>
        </div>

        <h3 className="post-card-title">
          <Link to={`/post/${post.id}`}>{post.title}</Link>
        </h3>
        <p className="post-card-summary">{post.summary}</p>

        <div className="post-card-footer">
          <div className="post-card-author">
            <Avatar src={resolveAssetUrl(author?.avatar)} size={30}>
              {(author?.name || post.author || '?').slice(0, 1)}
            </Avatar>
            <div className="post-card-author-info">
              <strong>{author?.name || post.author}</strong>
              <span>{formatDate(post.date)}</span>
            </div>
          </div>
          <div className="post-card-metrics">
            <span><ClockCircleOutlined /> {readMinutes} 分钟</span>
            <Link to={`/post/${post.id}`} className="post-read-more">
              <EyeOutlined /> 阅读全文
            </Link>
          </div>
        </div>
      </Card>
    </article>
  );
}
