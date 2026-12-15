/**
 * 文章归档页（私有路由，需登录后访问）
 * ---------------------------------------------------------------------------
 * 功能：
 *   - 统计卡片：文章总数、累计字数、归档月份数、分类覆盖数
 *   - 年度发文柱状图：Recharts BarChart
 *   - 分类分布环形图：Recharts PieChart
 *   - 按“年 → 月”分组的时间线列表，并按年份筛选
 *
 * 分组逻辑全部在本页完成，ArchiveItem 只负责渲染单条记录，
 * 保持“数据计算”和“视图展示”分离。
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Empty, Select } from 'antd';
import {
  CalendarOutlined,
  ClockCircleOutlined,
  EditOutlined,
  FileTextOutlined,
  FolderOpenOutlined,
  PieChartOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ArchiveItem from '../components/ArchiveItem';
import { useAuth } from '../hooks/useAuth';
import { usePageTitle } from '../hooks/usePageTitle';
import { usePosts } from '../hooks/usePosts';
import { getCategoryMeta } from '../utils/constants';
import { countContentWords, toTimestamp } from '../utils/format';

const CHART_COLORS = ['#6366f1', '#0ea5e9', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#14b8a6', '#ef4444'];

export default function Archive() {
  usePageTitle('文章归档');
  const { posts } = usePosts();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [selectedYear, setSelectedYear] = useState('all');

  /** 按年份、月份分组，年份和月份都按倒序排列 */
  const grouped = useMemo(() => {
    const yearMap = new Map();

    posts.forEach((post) => {
      const date = dayjs(post.date);
      if (!date.isValid()) return;
      const year = date.format('YYYY');
      const month = date.format('MM');

      if (!yearMap.has(year)) yearMap.set(year, new Map());
      const monthMap = yearMap.get(year);
      if (!monthMap.has(month)) monthMap.set(month, []);
      monthMap.get(month).push(post);
    });

    return [...yearMap.entries()]
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .map(([year, monthMap]) => {
        const months = [...monthMap.entries()]
          .sort((a, b) => Number(b[0]) - Number(a[0]))
          .map(([month, list]) => ({
            month,
            label: `${Number(month)} 月`,
            count: list.length,
            posts: [...list].sort((a, b) => toTimestamp(b.date) - toTimestamp(a.date)),
          }));
        return {
          year,
          count: months.reduce((sum, item) => sum + item.count, 0),
          months,
        };
      });
  }, [posts]);

  /** 年度柱状图数据（按年份升序，更符合时间阅读习惯） */
  const yearlyData = useMemo(
    () => [...grouped]
      .sort((a, b) => Number(a.year) - Number(b.year))
      .map((group) => ({ year: group.year, count: group.count })),
    [grouped],
  );

  /** 分类分布环形图数据 */
  const categoryData = useMemo(() => {
    const counter = new Map();
    posts.forEach((post) => {
      counter.set(post.category, (counter.get(post.category) || 0) + 1);
    });
    return [...counter.entries()]
      .map(([name, value]) => ({
        name,
        value,
        color: getCategoryMeta(name).color,
      }))
      .sort((a, b) => b.value - a.value);
  }, [posts]);

  /** 统计卡片 */
  const stats = useMemo(() => {
    const totalWords = posts.reduce((sum, post) => sum + countContentWords(post.content), 0);
    const monthKeys = new Set();
    posts.forEach((post) => {
      const date = dayjs(post.date);
      if (date.isValid()) monthKeys.add(date.format('YYYY-MM'));
    });
    const categoryKeys = new Set(posts.map((post) => post.category));
    return {
      totalPosts: posts.length,
      totalWords,
      totalMonths: monthKeys.size,
      totalCategories: categoryKeys.size,
    };
  }, [posts]);

  /** 根据所选年份过滤时间线 */
  const visibleGroups = useMemo(
    () => (selectedYear === 'all'
      ? grouped
      : grouped.filter((group) => group.year === selectedYear)),
    [grouped, selectedYear],
  );

  const yearOptions = [
    { value: 'all', label: '全部年份' },
    ...grouped.map((group) => ({ value: group.year, label: `${group.year} 年` })),
  ];

  return (
    <div className="page-container archive-page">
      {/* 页面标题 */}
      <header className="page-head archive-head">
        <div>
          <span className="page-badge"><FolderOpenOutlined /> 文章归档</span>
          <h1>时光里的每一篇记录</h1>
          <p>
            按年份与月份整理所有文章，回看 {currentUser?.name || '你'} 和伙伴们留下的思考轨迹。
          </p>
        </div>
        <Button type="primary" size="large" icon={<EditOutlined />} onClick={() => navigate('/write')}>
          写一篇文章
        </Button>
      </header>

      {/* 统计卡片 */}
      <div className="archive-stats">
        <div className="stat-card tone-indigo">
          <span className="stat-icon"><FileTextOutlined /></span>
          <div>
            <strong>{stats.totalPosts}</strong>
            <span>文章总数</span>
          </div>
        </div>
        <div className="stat-card tone-sky">
          <span className="stat-icon"><ClockCircleOutlined /></span>
          <div>
            <strong>{stats.totalWords.toLocaleString('zh-CN')}</strong>
            <span>累计字数</span>
          </div>
        </div>
        <div className="stat-card tone-pink">
          <span className="stat-icon"><CalendarOutlined /></span>
          <div>
            <strong>{stats.totalMonths}</strong>
            <span>归档月份</span>
          </div>
        </div>
        <div className="stat-card tone-emerald">
          <span className="stat-icon"><PieChartOutlined /></span>
          <div>
            <strong>{stats.totalCategories}</strong>
            <span>覆盖分类</span>
          </div>
        </div>
      </div>

      {/* 图表区域 */}
      <div className="archive-charts">
        <Card
          className="chart-card"
          title={<span><CalendarOutlined /> 年度发文数量</span>}
        >
          {yearlyData.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无数据" />
          ) : (
            <ResponsiveContainer width="100%" height={270}>
              <BarChart data={yearlyData} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.25)" />
                <XAxis dataKey="year" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <ChartTooltip
                  formatter={(value) => [`${value} 篇`, '文章数量']}
                  cursor={{ fill: 'rgba(99,102,241,0.08)' }}
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid rgba(148,163,184,0.25)',
                    boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
                  }}
                />
                <Bar dataKey="count" name="文章数量" radius={[8, 8, 0, 0]} maxBarSize={54}>
                  {yearlyData.map((item, index) => (
                    <Cell key={item.year} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card
          className="chart-card"
          title={<span><PieChartOutlined /> 分类分布</span>}
        >
          {categoryData.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无数据" />
          ) : (
            <ResponsiveContainer width="100%" height={270}>
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="44%"
                  innerRadius={54}
                  outerRadius={86}
                  paddingAngle={3}
                  stroke="none"
                >
                  {categoryData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <ChartTooltip
                  formatter={(value, name) => [`${value} 篇`, name]}
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid rgba(148,163,184,0.25)',
                    boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  align="center"
                  iconType="circle"
                  wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* 时间线 */}
      <section className="archive-timeline">
        <div className="archive-timeline-head">
          <div>
            <h2>文章时间线</h2>
            <p>按年、月分组展示，共 {visibleGroups.reduce((sum, group) => sum + group.count, 0)} 篇文章</p>
          </div>
          <Select
            value={selectedYear}
            options={yearOptions}
            style={{ width: 130 }}
            aria-label="按年份筛选"
            onChange={setSelectedYear}
          />
        </div>

        {visibleGroups.length === 0 ? (
          <Empty
            className="post-empty"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="还没有文章，去写下第一篇吧"
          >
            <Button type="primary" onClick={() => navigate('/write')}>开始写作</Button>
          </Empty>
        ) : (
          visibleGroups.map((group) => (
            <div className="archive-year" key={group.year}>
              <div className="archive-year-head">
                <span className="archive-year-num">{group.year}</span>
                <span className="archive-year-count">{group.count} 篇文章</span>
                <span className="archive-year-line" />
              </div>

              {group.months.map((monthGroup) => (
                <div className="archive-month" key={`${group.year}-${monthGroup.month}`}>
                  <div className="archive-month-head">
                    <h3>{monthGroup.label}</h3>
                    <span>{monthGroup.count} 篇</span>
                  </div>
                  <ul className="archive-list">
                    {monthGroup.posts.map((post) => (
                      <ArchiveItem key={post.id} post={post} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ))
        )}
      </section>
    </div>
  );
}
