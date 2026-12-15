/**
 * 首页：文章浏览
 * ---------------------------------------------------------------------------
 * 功能：
 *   - Hero 区展示站点介绍、全文搜索与核心统计
 *   - 按分类、标签筛选；支持按标题 / 摘要 / 正文 / 作者 / 标签全文搜索
 *   - 按发布时间或标题排序
 *   - 分页展示文章卡片（每页 6 篇）
 *
 * 筛选条件全部同步到 URL 查询参数（?q=&category=&tag=&sort=&page=），
 * 这样刷新、分享链接、浏览器前进后退都能保持当前筛选状态。
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Avatar, Button, Empty, Input, Pagination, Select, Tag } from 'antd';
import {
  ArrowRightOutlined,
  CalendarOutlined,
  EditOutlined,
  FireOutlined,
  FolderOutlined,
  SearchOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import PostCard from '../components/PostCard';
import { useAuth } from '../hooks/useAuth';
import { usePageTitle } from '../hooks/usePageTitle';
import { usePosts } from '../hooks/usePosts';
import {
  APP_NAME,
  CATEGORIES,
  POST_PAGE_SIZE,
  SORT_OPTIONS,
  getCategoryMeta,
} from '../utils/constants';
import { countContentWords, formatDate, stripHtml, toTimestamp } from '../utils/format';
import { resolveAssetUrl } from '../utils/assets';

export default function Home() {
  usePageTitle('首页');
  const navigate = useNavigate();
  const { posts } = usePosts();
  const { getUserById, getUserByUsername } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // 从 URL 中读取筛选条件，并做合法性兜底
  const q = searchParams.get('q') || '';
  const rawCategory = searchParams.get('category') || '';
  const category = CATEGORIES.includes(rawCategory) ? rawCategory : '全部';
  const tag = searchParams.get('tag') || '';
  const rawSort = searchParams.get('sort') || 'latest';
  const sort = SORT_OPTIONS.some((item) => item.value === rawSort) ? rawSort : 'latest';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  // 输入框使用本地状态 + 300ms 防抖，实现边输入边搜索。
  // URL 中的 q 发生变化（点击标签、清空筛选、浏览器前进后退）时同步输入框，
  // 同样使用“渲染阶段状态调整”，避免多余的 effect 渲染。
  const [keyword, setKeyword] = useState(q);
  const [lastQuery, setLastQuery] = useState(q);
  if (q !== lastQuery) {
    setLastQuery(q);
    setKeyword(q);
  }

  /** 更新 URL 查询参数；除翻页外，修改其他条件时自动回到第 1 页 */
  const updateParam = useCallback((key, value, resetPage = true) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      if (resetPage && key !== 'page') next.delete('page');
      return next;
    });
  }, [setSearchParams]);

  useEffect(() => {
    const trimmed = keyword.trim();
    if (trimmed === q) return undefined;
    const timer = setTimeout(() => updateParam('q', trimmed), 300);
    return () => clearTimeout(timer);
  }, [keyword, q, updateParam]);

  /** 点击搜索按钮或回车时立即更新，不必等待防抖 */
  const handleSearch = (value) => {
    const trimmed = value.trim();
    setKeyword(trimmed);
    updateParam('q', trimmed);
  };

  /** 清空全部筛选条件 */
  const resetFilters = () => {
    setKeyword('');
    setSearchParams({});
  };

  /** 根据分类 + 标签 + 关键词过滤，并按排序方式排列 */
  const filteredPosts = useMemo(() => {
    const keywordLower = q.trim().toLowerCase();
    const list = posts.filter((post) => {
      if (category !== '全部' && post.category !== category) return false;
      if (tag && !(post.tags || []).includes(tag)) return false;
      if (!keywordLower) return true;

      const author = getUserById(post.authorId) || getUserByUsername(post.author);
      const haystack = [
        post.title,
        post.summary,
        stripHtml(post.content),
        post.category,
        ...(post.tags || []),
        author?.name,
        author?.username,
        post.author,
      ].join(' ').toLowerCase();
      return haystack.includes(keywordLower);
    });

    return list.sort((a, b) => {
      if (sort === 'oldest') return toTimestamp(a.date) - toTimestamp(b.date);
      if (sort === 'title') return a.title.localeCompare(b.title, 'zh-CN');
      return toTimestamp(b.date) - toTimestamp(a.date);
    });
  }, [posts, q, category, tag, sort, getUserById, getUserByUsername]);

  /** 标签云：统计所有文章标签出现次数，取前 14 个 */
  const tagCounts = useMemo(() => {
    const counter = new Map();
    posts.forEach((post) => {
      (post.tags || []).forEach((item) => {
        counter.set(item, (counter.get(item) || 0) + 1);
      });
    });
    return [...counter.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .slice(0, 14);
  }, [posts]);

  /** 各分类文章数 */
  const categoryCounts = useMemo(() => {
    const counter = new Map(CATEGORIES.map((item) => [item, 0]));
    posts.forEach((post) => {
      if (counter.has(post.category)) counter.set(post.category, counter.get(post.category) + 1);
    });
    return counter;
  }, [posts]);

  /** Hero 区统计数据 */
  const stats = useMemo(() => {
    const authorIds = new Set(posts.map((post) => post.authorId || post.author));
    const totalWords = posts.reduce((sum, post) => sum + countContentWords(post.content), 0);
    return { authors: authorIds.size, totalWords };
  }, [posts]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / POST_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagePosts = filteredPosts.slice(
    (safePage - 1) * POST_PAGE_SIZE,
    safePage * POST_PAGE_SIZE,
  );

  const featuredPost = posts[0];
  const featuredAuthor = featuredPost
    ? (getUserById(featuredPost.authorId) || getUserByUsername(featuredPost.author))
    : null;

  const hasFilters = Boolean(q || tag || category !== '全部');
  const listTitle = tag
    ? `# ${tag}`
    : category !== '全部'
      ? `${category}文章`
      : q
        ? `搜索“${q}”`
        : '全部文章';

  return (
    <div className="home-page">
      {/* Hero 区域 */}
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="hero-badge"><FireOutlined /> 记录 · 思考 · 分享</span>
            <h1>
              把思考写下来，
              <br />
              <span className="hero-highlight">让成长有迹可循。</span>
            </h1>
            <p className="hero-desc">
              欢迎来到 {APP_NAME}。这里收录了 {posts.length} 篇关于技术、设计与生活的文章，
              用文字记录每一次灵感与成长。
            </p>

            <div className="hero-search-wrap">
              <Input.Search
                size="large"
                className="hero-search"
                placeholder="搜索标题、正文、标签或作者…"
                value={keyword}
                allowClear
                prefix={<SearchOutlined />}
                enterButton="搜索"
                onChange={(event) => setKeyword(event.target.value)}
                onSearch={handleSearch}
                aria-label="搜索文章"
              />
            </div>

            <div className="hero-actions">
              <Button type="primary" size="large" icon={<EditOutlined />} onClick={() => navigate('/write')}>
                开始写作
              </Button>
              <Button
                size="large"
                onClick={() => document.getElementById('post-list')?.scrollIntoView({ behavior: 'smooth' })}
              >
                浏览文章 <ArrowRightOutlined />
              </Button>
            </div>

            <div className="hero-stats">
              <div>
                <strong>{posts.length}</strong>
                <span>篇文章</span>
              </div>
              <div>
                <strong>{stats.authors}</strong>
                <span>位作者</span>
              </div>
              <div>
                <strong>{stats.totalWords.toLocaleString('zh-CN')}</strong>
                <span>累计字数</span>
              </div>
            </div>
          </div>

          {/* 右侧最新文章卡片 */}
          <div className="hero-visual" aria-hidden={!featuredPost}>
            <span className="hero-glow hero-glow-1" />
            <span className="hero-glow hero-glow-2" />
            {featuredPost && (
              <Link to={`/post/${featuredPost.id}`} className="hero-feature">
                <div className="hero-feature-head">
                  <span className="hero-feature-tag"><CalendarOutlined /> 最新发布</span>
                  <span className="hero-feature-read">阅读全文 <ArrowRightOutlined /></span>
                </div>
                <span
                  className="hero-feature-category"
                  style={{ color: getCategoryMeta(featuredPost.category).color }}
                >
                  {featuredPost.category}
                </span>
                <h3>{featuredPost.title}</h3>
                <p>{featuredPost.summary}</p>
                <div className="hero-feature-footer">
                  <Avatar src={resolveAssetUrl(featuredAuthor?.avatar)} size={34}>
                    {(featuredAuthor?.name || featuredPost.author || '?').slice(0, 1)}
                  </Avatar>
                  <div>
                    <strong>{featuredAuthor?.name || featuredPost.author}</strong>
                    <span>{formatDate(featuredPost.date)}</span>
                  </div>
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 文章列表区域 */}
      <section className="home-content" id="post-list">
        <div className="home-layout">
          {/* 左侧筛选栏 */}
          <aside className="home-sidebar">
            <div className="filter-card">
              <h3><FolderOutlined /> 文章分类</h3>
              <div className="category-list">
                <button
                  type="button"
                  className={`category-pill ${category === '全部' ? 'active' : ''}`}
                  style={{ '--pill-color': '#6366f1' }}
                  onClick={() => updateParam('category', '')}
                >
                  全部 <span>{posts.length}</span>
                </button>
                {CATEGORIES.map((item) => {
                  const meta = getCategoryMeta(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      className={`category-pill ${category === item ? 'active' : ''}`}
                      style={{ '--pill-color': meta.color }}
                      onClick={() => updateParam('category', category === item ? '' : item)}
                    >
                      {item} <span>{categoryCounts.get(item) || 0}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="filter-card">
              <h3><TagsOutlined /> 标签云</h3>
              <div className="tag-cloud">
                {tagCounts.map(([item, count]) => (
                  <Tag.CheckableTag
                    key={item}
                    checked={tag === item}
                    onChange={() => updateParam('tag', tag === item ? '' : item)}
                  >
                    # {item} <span className="tag-count">{count}</span>
                  </Tag.CheckableTag>
                ))}
              </div>
            </div>
          </aside>

          {/* 右侧文章网格 */}
          <div className="home-posts">
            <div className="list-head">
              <div>
                <h2>{listTitle}</h2>
                <p>
                  共 {filteredPosts.length} 篇文章
                  {hasFilters && <span className="list-filter-hint">（已应用筛选）</span>}
                </p>
              </div>
              <div className="list-tools">
                {hasFilters && (
                  <Button type="link" onClick={resetFilters}>重置筛选</Button>
                )}
                <Select
                  value={sort}
                  options={SORT_OPTIONS}
                  style={{ width: 122 }}
                  aria-label="排序方式"
                  onChange={(value) => updateParam('sort', value === 'latest' ? '' : value)}
                />
              </div>
            </div>

            {filteredPosts.length === 0 ? (
              <Empty
                className="post-empty"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="没有找到符合条件的文章，换个关键词或筛选条件试试吧"
              >
                {hasFilters ? (
                  <Button type="primary" onClick={resetFilters}>清空筛选条件</Button>
                ) : (
                  <Button type="primary" onClick={() => navigate('/write')}>写下第一篇文章</Button>
                )}
              </Empty>
            ) : (
              <>
                <div className="post-grid">
                  {pagePosts.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
                <div className="pagination-wrap">
                  <Pagination
                    current={safePage}
                    pageSize={POST_PAGE_SIZE}
                    total={filteredPosts.length}
                    showSizeChanger={false}
                    onChange={(nextPage) => updateParam('page', String(nextPage), false)}
                    showTotal={(total) => `共 ${total} 篇`}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
