/**
 * 文章详情页
 * ---------------------------------------------------------------------------
 * - 展示文章标题、作者、发布时间、阅读时长、标签与富文本正文
 * - 正文在渲染前经过 DOMPurify 白名单清洗，防止脚本注入
 * - 作者本人或管理员可以编辑 / 删除文章
 * - 右侧展示作者卡片与相关文章推荐
 */
import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  App,
  Avatar,
  Button,
  Card,
  Empty,
  Result,
  Tag,
} from 'antd';
import {
  ArrowLeftOutlined,
  ClockCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import { useAuth } from '../hooks/useAuth';
import { usePageTitle } from '../hooks/usePageTitle';
import { usePosts } from '../hooks/usePosts';
import { getCategoryMeta } from '../utils/constants';
import {
  estimateReadingTime,
  formatDate,
  formatDateTime,
  toTimestamp,
} from '../utils/format';
import { canManagePost, normalizeUsername } from '../utils/permissions';
import { sanitizeHtml } from '../utils/sanitize';
import { resolveAssetUrl } from '../utils/assets';

export default function PostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { posts, deletePost } = usePosts();
  const { currentUser, getUserById, getUserByUsername } = useAuth();
  const { modal, message } = App.useApp();

  const post = posts.find((item) => item.id === id) || null;
  usePageTitle(post ? post.title : '文章不存在');

  const safeHtml = useMemo(() => sanitizeHtml(post?.content || ''), [post]);

  // 当前登录用户是否有权管理这篇文章（与 API 层共用同一套权限规则）
  const canManage = Boolean(post && canManagePost(post, currentUser));

  if (!post) {
    return (
      <div className="page-container">
        <Result
          status="404"
          title="文章不存在"
          subTitle="抱歉，你访问的文章可能已被删除，或者链接地址有误。"
          extra={(
            <Button type="primary" icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>
              返回首页
            </Button>
          )}
        />
      </div>
    );
  }

  const meta = getCategoryMeta(post.category);
  const author = getUserById(post.authorId) || getUserByUsername(post.author);
  const readMinutes = estimateReadingTime(post.content);

  // 作者文章：优先按 authorId 匹配；旧文章没有 authorId 时回退到用户名比较
  const authorPosts = posts.filter((item) => {
    if (item.id === post.id) return false;
    if (post.authorId) return item.authorId === post.authorId;
    return normalizeUsername(item.author) === normalizeUsername(post.author);
  });

  const relatedPosts = posts
    .filter((item) => {
      if (item.id === post.id) return false;
      const sameCategory = item.category === post.category;
      const sharedTag = (item.tags || []).some((tag) => (post.tags || []).includes(tag));
      return sameCategory || sharedTag;
    })
    .sort((a, b) => toTimestamp(b.date) - toTimestamp(a.date))
    .slice(0, 3);

  /** 删除文章前二次确认 */
  const handleDelete = () => {
    modal.confirm({
      title: '确认删除这篇文章？',
      content: `“${post.title}”删除后无法恢复，请谨慎操作。`,
      okText: '确认删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: async () => {
        try {
          await deletePost(post.id, currentUser);
          message.success('文章已删除');
          navigate('/', { replace: true });
        } catch (error) {
          message.error(error.message || '删除失败，请稍后重试');
        }
      },
    });
  };

  return (
    <div className="post-detail">
      {/* 顶部渐变横幅 */}
      <header className="post-detail-banner" style={{ background: meta.gradient }}>
        <div className="post-detail-banner-inner">
          <Link
            to={`/?category=${encodeURIComponent(post.category)}`}
            className="post-detail-category"
          >
            {post.category}
          </Link>
          <h1>{post.title}</h1>
          {post.summary && <p>{post.summary}</p>}
        </div>
      </header>

      <div className="post-detail-layout page-container">
        {/* 左侧文章内容 */}
        <article className="post-detail-main">
          <Card className="post-detail-card">
            <div className="post-detail-meta">
              <div className="post-detail-author">
                <Avatar src={resolveAssetUrl(author?.avatar)} size={42}>
                  {(author?.name || post.author || '?').slice(0, 1)}
                </Avatar>
                <div>
                  <strong>{author?.name || post.author}</strong>
                  <span>@{post.author}</span>
                </div>
              </div>
              <div className="post-detail-info">
                <span>{formatDateTime(post.date)}</span>
                <span><ClockCircleOutlined /> {readMinutes} 分钟读完</span>
                {post.updatedAt && post.updatedAt !== post.date && (
                  <span>更新于 {formatDateTime(post.updatedAt)}</span>
                )}
              </div>
            </div>

            <div
              className="post-detail-content prose"
              // 正文已通过 DOMPurify 白名单清洗
              dangerouslySetInnerHTML={{ __html: safeHtml }}
            />

            <div className="post-detail-tags">
              {(post.tags || []).map((tag) => (
                <Link key={tag} to={`/?tag=${encodeURIComponent(tag)}`}>
                  <Tag color={meta.color}># {tag}</Tag>
                </Link>
              ))}
            </div>

            <div className="post-detail-actions">
              <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/')}>
                返回首页
              </Button>
              <div className="post-detail-manage">
                {canManage && (
                  <>
                    <Button
                      icon={<EditOutlined />}
                      onClick={() => navigate(`/write/${post.id}`)}
                    >
                      编辑文章
                    </Button>
                    <Button
                      danger
                      icon={<DeleteOutlined />}
                      onClick={handleDelete}
                    >
                      删除文章
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Card>
        </article>

        {/* 右侧作者与推荐 */}
        <aside className="post-detail-sidebar">
          <Card className="detail-side-card">
            <div className="detail-author-card">
              <Avatar src={resolveAssetUrl(author?.avatar)} size={60}>
                {(author?.name || post.author || '?').slice(0, 1)}
              </Avatar>
              <div>
                <h3>{author?.name || post.author}</h3>
                <p>@{post.author}</p>
              </div>
            </div>
            <p className="detail-author-intro">
              {author?.intro || '这位作者还没有填写个人介绍。'}
            </p>
            <div className="detail-author-stats">
              <div>
                <strong>{authorPosts.length + 1}</strong>
                <span>篇文章</span>
              </div>
              <div>
                <strong>{author?.joinedAt ? formatDate(author.joinedAt).slice(0, 7) : '—'}</strong>
                <span>加入时间</span>
              </div>
            </div>
            {author?.techStack && (
              <div className="detail-author-stack">
                <FileTextOutlined />
                <span>{author.techStack}</span>
              </div>
            )}
          </Card>

          <Card
            className="detail-side-card"
            title="相关推荐"
          >
            {relatedPosts.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="暂时没有相关文章"
              />
            ) : (
              <ul className="related-list">
                {relatedPosts.map((item) => (
                  <li key={item.id}>
                    <Link to={`/post/${item.id}`}>{item.title}</Link>
                    <span>{formatDate(item.date)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
