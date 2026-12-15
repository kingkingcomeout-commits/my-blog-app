/**
 * “我的”个人中心页面（私有路由，需登录后访问）
 * ---------------------------------------------------------------------------
 * 功能：
 *   1. 展示当前登录用户的头像、昵称、简介、联系方式、技能栈与兴趣
 *   2. 统计信息：文章数、累计字数、分类数、加入天数
 *   3. 展示当前用户发布的全部文章（复用 PostCard）
 *   4. 弹窗编辑个人资料：昵称、头像、邮箱、简介、技能栈、兴趣、社交链接
 *
 * 资料默认值来自 mockData 中的 defaultAboutInfoTemplate，
 * 用户未填写时展示占位文案；头像加载失败时回退到默认头像。
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  App,
  Avatar,
  Button,
  Card,
  Empty,
  Form,
  Input,
  Modal,
  Progress,
  Select,
  Tag,
} from 'antd';
import {
  AppstoreOutlined,
  CalendarOutlined,
  EditOutlined,
  FileTextOutlined,
  FontSizeOutlined,
  GithubOutlined,
  GlobalOutlined,
  LinkedinOutlined,
  MailOutlined,
  UserOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import PostCard from '../components/PostCard';
import { defaultAboutInfoTemplate } from '../api/mockData';
import { useAuth } from '../hooks/useAuth';
import { usePosts } from '../hooks/usePosts';
import { usePageTitle } from '../hooks/usePageTitle';
import { ROLE_LABELS } from '../utils/constants';
import { countContentWords, estimateReadingTime, formatDate, toTimestamp } from '../utils/format';
import { normalizeUsername } from '../utils/permissions';
import { isValidAvatarUrl, isValidProfileUrl } from '../utils/validators';
import { resolveAssetUrl } from '../utils/assets';

/** 把逗号分隔的字符串转成 Select 的 tags 数组 */
function toTagList(value) {
  if (!value || value === '暂无' || value === '未设置邮箱') return [];
  return String(value)
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** 从字符串中提取用于判断“资料是否填写”的有效值 */
function isFilled(value) {
  if (!value) return false;
  const text = String(value).trim();
  return Boolean(text) && text !== '#' && text !== '暂无' && text !== '未设置邮箱';
}

/** 技能与兴趣的快捷候选，用户仍可自由输入 */
const TECH_SUGGESTIONS = ['React', 'JavaScript', 'TypeScript', 'Ant Design', 'Vite', 'CSS', 'Node.js', 'Git'];
const INTEREST_SUGGESTIONS = ['阅读', '摄影', '旅行', '咖啡', '骑行', '电影', '音乐', '写作'];

/** 社交链接展示用的配置（顺序固定） */
const CONTACT_CONFIG = [
  { key: 'github', label: 'GitHub', icon: <GithubOutlined />, isEmail: false },
  { key: 'linkedin', label: 'LinkedIn', icon: <LinkedinOutlined />, isEmail: false },
  { key: 'personalHomepage', label: '个人主页', icon: <GlobalOutlined />, isEmail: false },
  { key: 'email', label: '邮箱', icon: <MailOutlined />, isEmail: true },
];

export default function About() {
  usePageTitle('我的');
  const { currentUser, updateProfile } = useAuth();
  const { posts } = usePosts();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  /** 合并默认模板与当前用户资料，防止字段缺失导致渲染异常 */
  const profile = useMemo(
    () => ({ ...defaultAboutInfoTemplate, ...(currentUser || {}) }),
    [currentUser],
  );

  /** 当前用户的文章，按时间倒序 */
  const myPosts = useMemo(
    () => posts
      .filter((post) => (
        post.authorId
          ? String(post.authorId) === String(currentUser?.id || '')
          : normalizeUsername(post.author) === normalizeUsername(currentUser?.username)
      ))
      .sort((a, b) => toTimestamp(b.date) - toTimestamp(a.date)),
    [posts, currentUser],
  );

  /** 个人统计信息 */
  const stats = useMemo(() => {
    const joined = dayjs(currentUser?.joinedAt);
    const joinedDays = joined.isValid() ? Math.max(0, dayjs().diff(joined, 'day')) : 0;
    return {
      postCount: myPosts.length,
      totalWords: myPosts.reduce((sum, post) => sum + countContentWords(post.content), 0),
      totalMinutes: myPosts.reduce((sum, post) => sum + estimateReadingTime(post.content), 0),
      categoryCount: new Set(myPosts.map((post) => post.category)).size,
      joinedDays,
    };
  }, [myPosts, currentUser]);

  /** 资料完整度：统计 10 个资料字段中已填写的比例 */
  const completeness = useMemo(() => {
    const fields = [
      'name', 'avatar', 'intro', 'details', 'email', 'techStack',
      'interests', 'github', 'linkedin', 'personalHomepage',
    ];
    const filled = fields.filter((field) => isFilled(profile[field])).length;
    return Math.round((filled / fields.length) * 100);
  }, [profile]);

  /** 联系方式与社交链接（过滤掉未填写的占位值） */
  const contacts = useMemo(
    () => CONTACT_CONFIG
      .map((item) => ({ ...item, value: profile[item.key] }))
      .filter((item) => isFilled(item.value)),
    [profile],
  );

  /** 打开编辑弹窗，并把当前资料回填到表单 */
  const openEdit = () => {
    form.setFieldsValue({
      name: profile.name === defaultAboutInfoTemplate.name ? '' : profile.name,
      avatar: profile.avatar,
      email: profile.email === defaultAboutInfoTemplate.email ? '' : profile.email,
      intro: profile.intro,
      details: profile.details,
      techStack: toTagList(profile.techStack),
      interests: toTagList(profile.interests),
      github: profile.github === '#' ? '' : profile.github,
      linkedin: profile.linkedin === '#' ? '' : profile.linkedin,
      personalHomepage: profile.personalHomepage === '#' ? '' : profile.personalHomepage,
    });
    setEditOpen(true);
  };

  /** 提交资料更新 */
  const handleSave = async (values) => {
    setSaving(true);
    try {
      await updateProfile({
        name: values.name.trim(),
        avatar: values.avatar?.trim() || defaultAboutInfoTemplate.avatar,
        email: values.email.trim(),
        intro: values.intro?.trim() || defaultAboutInfoTemplate.intro,
        details: values.details?.trim() || defaultAboutInfoTemplate.details,
        techStack: (values.techStack || []).join(', ') || '暂无',
        interests: (values.interests || []).join(', ') || '暂无',
        github: values.github?.trim() || '#',
        linkedin: values.linkedin?.trim() || '#',
        personalHomepage: values.personalHomepage?.trim() || '#',
      });
      message.success('个人资料已更新');
      setEditOpen(false);
    } catch (error) {
      message.error(error.message || '资料保存失败，请稍后重试');
    } finally {
      setSaving(false);
    }
  };

  /** 自定义头像地址校验 */
  const validateAvatar = (_, value) => {
    if (value && !isValidAvatarUrl(value)) {
      return Promise.reject(new Error('请输入 http(s) 链接、以 / 开头的站内路径，或留空使用默认头像'));
    }
    return Promise.resolve();
  };

  /** 自定义个人链接校验（允许留空） */
  const validateProfileUrl = (_, value) => {
    if (value && !isValidProfileUrl(value)) {
      return Promise.reject(new Error('请输入 http(s):// 开头的完整链接'));
    }
    return Promise.resolve();
  };

  const statItems = [
    { icon: <FileTextOutlined />, label: '我的文章', value: stats.postCount, unit: '篇', tone: 'indigo' },
    { icon: <FontSizeOutlined />, label: '累计字数', value: stats.totalWords.toLocaleString('zh-CN'), unit: '字', tone: 'sky' },
    { icon: <AppstoreOutlined />, label: '覆盖分类', value: stats.categoryCount, unit: '个', tone: 'pink' },
    { icon: <CalendarOutlined />, label: '加入天数', value: stats.joinedDays, unit: '天', tone: 'emerald' },
  ];

  return (
    <div className="page-container about-page">
      {/* 页面标题 */}
      <header className="page-head about-head">
        <div>
          <span className="page-badge"><UserOutlined /> 个人中心</span>
          <h1>我的主页</h1>
          <p>管理个人资料，回顾由你写下的每一篇文章。</p>
        </div>
        <Button type="primary" size="large" icon={<EditOutlined />} onClick={openEdit}>
          编辑资料
        </Button>
      </header>

      {/* 个人资料卡片 */}
      <section className="about-profile-card">
        <div className="about-profile-cover" aria-hidden="true">
          <span className="about-cover-shape shape-one" />
          <span className="about-cover-shape shape-two" />
        </div>
        <div className="about-profile-body">
          <div className="about-avatar-wrap">
            <Avatar
              size={104}
              src={resolveAssetUrl(profile.avatar)}
              icon={<UserOutlined />}
              alt={`${profile.name} 的头像`}
              onError={() => {
                // 头像地址失效时回退到默认头像，避免出现破图
                if (profile.avatar !== defaultAboutInfoTemplate.avatar) {
                  updateProfile({ avatar: defaultAboutInfoTemplate.avatar }).catch(() => {});
                }
                return false;
              }}
            />
          </div>

          <div className="about-profile-main">
            <div className="about-name-row">
              <h2>{profile.name}</h2>
              <Tag color={currentUser?.role === 'admin' ? 'gold' : 'blue'}>
                {ROLE_LABELS[currentUser?.role] || '普通用户'}
              </Tag>
            </div>
            <p className="about-username">
              @{currentUser?.username}
              <span className="about-username-dot">·</span>
              {dayjs(currentUser?.joinedAt).isValid()
                ? `${formatDate(currentUser.joinedAt)} 加入`
                : '加入时间未知'}
            </p>
            <p className="about-intro">{profile.intro}</p>
            <p className="about-details">{profile.details}</p>

            <div className="about-contact">
              {contacts.length === 0 ? (
                <span className="about-contact-empty">还没有填写联系方式，点击右上角「编辑资料」补充吧</span>
              ) : (
                contacts.map((item) => (
                  item.isEmail ? (
                    <a key={item.key} href={`mailto:${item.value}`} className="about-contact-item">
                      {item.icon}<span>{item.label}</span>
                    </a>
                  ) : (
                    <a
                      key={item.key}
                      href={item.value}
                      className="about-contact-item"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {item.icon}<span>{item.label}</span>
                    </a>
                  )
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 统计卡片 */}
      <div className="about-stats">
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

      {/* 文章列表与侧栏 */}
      <div className="about-layout">
        <section className="about-posts" aria-labelledby="my-posts-title">
          <div className="section-head">
            <div>
              <h2 id="my-posts-title">我的文章</h2>
              <p>共 {myPosts.length} 篇，累计阅读约 {stats.totalMinutes} 分钟</p>
            </div>
            <Button icon={<EditOutlined />} onClick={() => navigate('/write')}>写新文章</Button>
          </div>

          {myPosts.length === 0 ? (
            <Empty
              className="post-empty"
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="你还没有发布文章，写一篇记录当下的想法吧"
            >
              <Button type="primary" onClick={() => navigate('/write')}>开始写作</Button>
            </Empty>
          ) : (
            <div className="post-grid">
              {myPosts.map((post) => <PostCard key={post.id} post={post} />)}
            </div>
          )}
        </section>

        <aside className="about-sidebar">
          <Card title="资料完整度" className="about-side-card">
            <div className="completeness">
              <Progress
                type="circle"
                percent={completeness}
                size={108}
                strokeColor={{ '0%': '#6366f1', '100%': '#ec4899' }}
              />
              <p>
                {completeness >= 80
                  ? '资料很完整，读者更容易认识你。'
                  : completeness >= 40
                    ? '再补充一些爱好或链接，让主页更有个性。'
                    : '资料还比较少，花一分钟完善一下吧。'}
              </p>
            </div>
          </Card>

          <Card title="技能栈" className="about-side-card">
            {toTagList(profile.techStack).length > 0 ? (
              <div className="about-tags">
                {toTagList(profile.techStack).map((tag) => (
                  <Tag key={tag} color="geekblue">{tag}</Tag>
                ))}
              </div>
            ) : (
              <p className="about-side-empty">还没有填写技能栈</p>
            )}
          </Card>

          <Card title="兴趣爱好" className="about-side-card">
            {toTagList(profile.interests).length > 0 ? (
              <div className="about-tags">
                {toTagList(profile.interests).map((tag) => (
                  <Tag key={tag} color="magenta">{tag}</Tag>
                ))}
              </div>
            ) : (
              <p className="about-side-empty">还没有填写兴趣爱好</p>
            )}
          </Card>

          <Card title="账号信息" className="about-side-card">
            <dl className="about-facts">
              <div>
                <dt>用户名</dt>
                <dd>@{currentUser?.username}</dd>
              </div>
              <div>
                <dt>角色</dt>
                <dd>{ROLE_LABELS[currentUser?.role] || '普通用户'}</dd>
              </div>
              <div>
                <dt>注册时间</dt>
                <dd>{dayjs(currentUser?.joinedAt).isValid() ? formatDate(currentUser.joinedAt) : '未知'}</dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>

      {/* 编辑资料弹窗 */}
      <Modal
        title={<span><EditOutlined /> 编辑个人资料</span>}
        open={editOpen}
        width={720}
        okText="保存资料"
        cancelText="取消"
        confirmLoading={saving}
        onOk={() => form.submit()}
        onCancel={() => setEditOpen(false)}
        forceRender
        mask={{ closable: !saving }}
      >
        <Form
          form={form}
          layout="vertical"
          requiredMark="optional"
          onFinish={handleSave}
          className="profile-form"
        >
          <div className="profile-form-grid">
            <Form.Item
              name="name"
              label="昵称"
              rules={[
                { required: true, message: '请输入昵称' },
                { min: 2, max: 20, message: '昵称长度需在 2-20 个字符之间' },
                { whitespace: true, message: '昵称不能全是空格' },
              ]}
            >
              <Input placeholder="展示在文章和主页上的名字" maxLength={20} showCount />
            </Form.Item>
            <Form.Item
              name="email"
              label="邮箱"
              rules={[
                { required: true, message: '请输入邮箱' },
                { type: 'email', message: '邮箱格式不正确' },
              ]}
            >
              <Input placeholder="name@example.com" />
            </Form.Item>
          </div>

          <Form.Item
            name="avatar"
            label="头像地址"
            extra="支持 http(s) 图片链接、以 / 开头的站内路径；留空使用默认头像"
            rules={[{ validator: validateAvatar }]}
          >
            <Input placeholder="/avatars/default.svg 或 https://example.com/avatar.png" />
          </Form.Item>

          <Form.Item
            name="intro"
            label="一句话简介"
            rules={[{ max: 60, message: '简介最多 60 个字符' }]}
          >
            <Input placeholder="用一句话介绍自己" maxLength={60} showCount />
          </Form.Item>

          <Form.Item
            name="details"
            label="详细介绍"
            rules={[{ max: 300, message: '详细介绍最多 300 个字符' }]}
          >
            <Input.TextArea rows={3} placeholder="聊聊你的经历、关注的方向或想说的话" maxLength={300} showCount />
          </Form.Item>

          <div className="profile-form-grid">
            <Form.Item
              name="techStack"
              label="技能栈"
              rules={[{ type: 'array', max: 12, message: '最多添加 12 个技能' }]}
            >
              <Select
                mode="tags"
                placeholder="输入后回车，或用逗号分隔"
                options={TECH_SUGGESTIONS.map((item) => ({ value: item, label: item }))}
                tokenSeparators={[',', '，']}
                maxTagCount="responsive"
              />
            </Form.Item>
            <Form.Item
              name="interests"
              label="兴趣爱好"
              rules={[{ type: 'array', max: 12, message: '最多添加 12 个兴趣' }]}
            >
              <Select
                mode="tags"
                placeholder="输入后回车，或用逗号分隔"
                options={INTEREST_SUGGESTIONS.map((item) => ({ value: item, label: item }))}
                tokenSeparators={[',', '，']}
                maxTagCount="responsive"
              />
            </Form.Item>
          </div>

          <div className="profile-form-grid">
            <Form.Item
              name="github"
              label="GitHub"
              rules={[{ validator: validateProfileUrl }]}
            >
              <Input placeholder="https://github.com/your-name" />
            </Form.Item>
            <Form.Item
              name="linkedin"
              label="LinkedIn"
              rules={[{ validator: validateProfileUrl }]}
            >
              <Input placeholder="https://www.linkedin.com/in/your-name" />
            </Form.Item>
            <Form.Item
              name="personalHomepage"
              label="个人主页"
              rules={[{ validator: validateProfileUrl }]}
            >
              <Input placeholder="https://your-site.com" />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
