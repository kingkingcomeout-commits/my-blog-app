/**
 * 归档时间线条目
 * ---------------------------------------------------------------------------
 * 只负责展示单篇文章在时间轴中的一个节点。
 * 年月分组逻辑位于 Archive 页面，便于组件复用与职责分离。
 */
import { Link } from 'react-router-dom';
import { Avatar, Tag } from 'antd';
import { ClockCircleOutlined } from '@ant-design/icons';
import { useAuth } from '../hooks/useAuth';
import { getCategoryMeta } from '../utils/constants';
import { formatDateTime, estimateReadingTime } from '../utils/format';
import { resolveAssetUrl } from '../utils/assets';

export default function ArchiveItem({ post }) {
  const { getUserById, getUserByUsername } = useAuth();
  const author = getUserById(post.authorId) || getUserByUsername(post.author);
  const meta = getCategoryMeta(post.category);

  return (
    <li className="archive-item">
      <span className="archive-dot" style={{ background: meta.color }} />
      <div className="archive-item-time">
        <ClockCircleOutlined />
        <span>{formatDateTime(post.date)}</span>
      </div>
      <div className="archive-item-body">
        <div className="archive-item-head">
          <Link to={`/post/${post.id}`} className="archive-item-title">
            {post.title}
          </Link>
          <Tag color={meta.color}>{post.category}</Tag>
        </div>
        {post.summary && <p className="archive-item-summary">{post.summary}</p>}
        <div className="archive-item-meta">
          <Avatar src={resolveAssetUrl(author?.avatar)} size={22}>
            {(author?.name || post.author || '?').slice(0, 1)}
          </Avatar>
          <span>{author?.name || post.author}</span>
          <span>·</span>
          <span>{estimateReadingTime(post.content)} 分钟读完</span>
          {(post.tags || []).slice(0, 3).map((tag) => (
            <Link key={tag} to={`/?tag=${encodeURIComponent(tag)}`}>
              <Tag># {tag}</Tag>
            </Link>
          ))}
        </div>
      </div>
    </li>
  );
}
