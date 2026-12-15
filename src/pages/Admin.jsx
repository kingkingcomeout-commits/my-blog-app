/**
 * 管理后台（私有路由，仅 role === 'admin' 可访问）
 * ---------------------------------------------------------------------------
 * 功能：
 *   - 站点数据概览：用户数、管理员数、文章数、累计字数
 *   - 用户搜索与角色管理：管理员可将其他用户提升为管理员或降为普通用户
 *   - 恢复演示数据：清空本地存储并重新加载初始 Mock 数据
 *
 * 权限说明：
 *   - 不能修改自己的角色，避免管理员误操作后失去管理权限；
 *   - 后端（Mock API）同样会校验操作者是否为管理员，页面禁用只是第一层体验保护。
 */
import { useMemo, useState } from 'react';
import {
  App,
  Avatar,
  Button,
  Card,
  Input,
  Select,
  Table,
  Tag,
} from 'antd';
import {
  FileTextOutlined,
  FontSizeOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useAuth } from '../hooks/useAuth';
import { usePosts } from '../hooks/usePosts';
import { usePageTitle } from '../hooks/usePageTitle';
import { ROLE_LABELS } from '../utils/constants';
import { countContentWords, formatDate } from '../utils/format';
import { resetAllStorage } from '../utils/storage';

/** 角色下拉选项 */
const ROLE_OPTIONS = [
  { value: 'user', label: ROLE_LABELS.user },
  { value: 'admin', label: ROLE_LABELS.admin },
];

export default function Admin() {
  usePageTitle('管理后台');
  const { users, currentUser, updateUserRole } = useAuth();
  const { posts } = usePosts();
  const { message, modal } = App.useApp();
  const [keyword, setKeyword] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  /** 每个用户发布的文章数量，用于表格展示 */
  const postCountMap = useMemo(() => {
    const map = {};
    posts.forEach((post) => {
      map[post.authorId] = (map[post.authorId] || 0) + 1;
    });
    return map;
  }, [posts]);

  /** 站点统计 */
  const stats = useMemo(() => ({
    userCount: users.length,
    adminCount: users.filter((user) => user.role === 'admin').length,
    postCount: posts.length,
    totalWords: posts.reduce((sum, post) => sum + countContentWords(post.content), 0),
  }), [users, posts]);

  /** 按昵称、用户名、邮箱搜索用户（忽略大小写） */
  const filteredUsers = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) => (
      String(user.name || '').toLowerCase().includes(query)
      || String(user.username || '').toLowerCase().includes(query)
      || String(user.email || '').toLowerCase().includes(query)
    ));
  }, [users, keyword]);

  /** 修改指定用户的角色 */
  const handleRoleChange = async (user, role) => {
    if (role === user.role) return;
    setUpdatingId(user.id);
    try {
      await updateUserRole(user.id, role);
      message.success(`已将「${user.name}」调整为${ROLE_LABELS[role]}`);
    } catch (error) {
      message.error(error.message || '角色更新失败，请稍后重试');
    } finally {
      setUpdatingId(null);
    }
  };

  /** 恢复演示数据：二次确认后清空本地存储并刷新页面 */
  const handleResetDemo = () => {
    modal.confirm({
      title: '确定要恢复演示数据吗？',
      content: '此操作会清空浏览器中保存的用户、文章、主题和登录状态，并恢复最初的 Mock 数据，且无法撤销。',
      okText: '确认恢复',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: () => {
        resetAllStorage();
        message.success('演示数据已恢复，页面即将刷新');
        // 延迟刷新，让成功提示有机会展示
        window.setTimeout(() => window.location.reload(), 350);
      },
    });
  };

  /** 用户表格列定义 */
  const columns = [
    {
      title: '用户',
      key: 'user',
      render: (_, user) => (
        <div className="admin-user-cell">
          <Avatar src={user.avatar} size={40} icon={<UserOutlined />} alt={`${user.name} 的头像`} />
          <div className="admin-user-meta">
            <strong>{user.name}</strong>
            <span>@{user.username}</span>
          </div>
        </div>
      ),
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      ellipsis: true,
      render: (email) => email || '—',
    },
    {
      title: '文章',
      key: 'postCount',
      width: 90,
      render: (_, user) => <span className="admin-post-count">{postCountMap[user.id] || 0} 篇</span>,
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 110,
      render: (role) => (
        <Tag
          color={role === 'admin' ? 'gold' : 'blue'}
          icon={role === 'admin' ? <SafetyCertificateOutlined /> : null}
        >
          {ROLE_LABELS[role] || '普通用户'}
        </Tag>
      ),
    },
    {
      title: '加入时间',
      dataIndex: 'joinedAt',
      key: 'joinedAt',
      width: 130,
      render: (joinedAt) => formatDate(joinedAt) || '—',
    },
    {
      title: '调整角色',
      key: 'action',
      width: 190,
      render: (_, user) => {
        const isSelf = user.id === currentUser?.id;
        return (
          <div className="admin-role-action">
            <Select
              value={user.role}
              options={ROLE_OPTIONS}
              style={{ width: 112 }}
              disabled={isSelf || updatingId === user.id}
              loading={updatingId === user.id}
              onChange={(role) => handleRoleChange(user, role)}
              aria-label={`修改 ${user.name} 的角色`}
            />
            {isSelf && <span className="admin-self-tip">当前账号</span>}
          </div>
        );
      },
    },
  ];

  const statItems = [
    { icon: <TeamOutlined />, label: '注册用户', value: stats.userCount, unit: '人', tone: 'indigo' },
    { icon: <SafetyCertificateOutlined />, label: '管理员', value: stats.adminCount, unit: '人', tone: 'sky' },
    { icon: <FileTextOutlined />, label: '文章总数', value: stats.postCount, unit: '篇', tone: 'pink' },
    { icon: <FontSizeOutlined />, label: '累计字数', value: stats.totalWords.toLocaleString('zh-CN'), unit: '字', tone: 'emerald' },
  ];

  return (
    <div className="page-container admin-page">
      {/* 页面标题 */}
      <header className="page-head admin-head">
        <div>
          <span className="page-badge"><SafetyCertificateOutlined /> 管理后台</span>
          <h1>用户与角色管理</h1>
          <p>查看站点数据，调整成员角色。管理员可以管理全部文章和用户。</p>
        </div>
        <Button icon={<ReloadOutlined />} onClick={handleResetDemo}>恢复演示数据</Button>
      </header>

      {/* 统计卡片 */}
      <div className="admin-stats">
        {statItems.map((item) => (
          <div className={`stat-card tone-${item.tone}`} key={item.label}>
            <span className="stat-icon">{item.icon}</span>
            <div>
              <strong>{item.value}<small>{item.unit}</small></strong>
              <span>{item.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* 用户表格 */}
      <Card
        className="admin-table-card"
        title={<span><TeamOutlined /> 成员列表</span>}
        extra={<span className="admin-table-count">共 {filteredUsers.length} 位成员</span>}
      >
        <div className="admin-toolbar">
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="搜索昵称、用户名或邮箱"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            className="admin-search"
          />
          <div className="admin-rule-note">
            <SafetyCertificateOutlined />
            <span>管理员拥有编辑、删除所有文章的权限；不能修改自己的角色。</span>
          </div>
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={filteredUsers}
          pagination={{ pageSize: 6, hideOnSinglePage: true, showSizeChanger: false }}
          scroll={{ x: 760 }}
          locale={{ emptyText: '没有找到匹配的用户' }}
        />
      </Card>
    </div>
  );
}
