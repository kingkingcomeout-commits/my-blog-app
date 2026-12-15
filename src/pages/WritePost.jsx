/**
 * 写文章 / 编辑文章页面
 * ---------------------------------------------------------------------------
 * 同一套表单组件复用于“发布”和“编辑”两种场景：
 *   - /write          新建文章
 *   - /write/:id      编辑已有文章（仅作者本人或管理员）
 *
 * 表单字段：标题、分类、标签（1-5 个）、摘要（可选）和富文本正文。
 */
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  App,
  Avatar,
  Button,
  Card,
  Form,
  Input,
  Result,
  Select,
} from 'antd';
import {
  ArrowLeftOutlined,
  BulbOutlined,
  CalendarOutlined,
  SaveOutlined,
  SendOutlined,
  UserOutlined,
} from '@ant-design/icons';
import RichTextEditor from '../components/RichTextEditor';
import { useAuth } from '../hooks/useAuth';
import { usePageTitle } from '../hooks/usePageTitle';
import { usePosts } from '../hooks/usePosts';
import {
  CATEGORY_OPTIONS,
  PRESET_TAGS,
  ROLE_LABELS,
} from '../utils/constants';
import { formatDateTime } from '../utils/format';
import { canManagePost } from '../utils/permissions';
import { isRichTextEmpty } from '../utils/sanitize';
import { resolveAssetUrl } from '../utils/assets';

const DEFAULT_FORM_VALUES = {
  title: '',
  category: undefined,
  tags: [],
  summary: '',
  content: '',
};

export default function WritePost() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { posts } = usePosts();

  usePageTitle(isEdit ? '编辑文章' : '写文章');

  const post = isEdit ? posts.find((item) => item.id === id) : null;
  const canManage = Boolean(post && canManagePost(post, currentUser));

  // 编辑页：文章不存在
  if (isEdit && !post) {
    return (
      <div className="page-container">
        <Result
          status="404"
          title="文章不存在"
          subTitle="这篇文章可能已被删除，或者链接地址有误。"
          extra={(
            <Button type="primary" onClick={() => navigate('/')}>返回首页</Button>
          )}
        />
      </div>
    );
  }

  // 编辑页：非作者且非管理员无权编辑
  if (isEdit && post && !canManage) {
    return (
      <div className="page-container">
        <Result
          status="403"
          title="无权编辑"
          subTitle="你只能编辑自己发布的文章，管理员可以编辑所有文章。"
          extra={(
            <Button type="primary" onClick={() => navigate(`/post/${post.id}`)}>
              返回文章详情
            </Button>
          )}
        />
      </div>
    );
  }

  // 只有通过权限校验后才挂载编辑器。
  // 这样 Form.useForm() 始终有对应的 <Form>，不会出现实例未连接的控制台警告。
  return <PostEditor post={post} isEdit={isEdit} />;
}

/** 文章表单主体：仅在权限校验通过后挂载 */
function PostEditor({ post, isEdit }) {
  const id = post?.id;
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { createPost, updatePost } = usePosts();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  // 进入编辑页或切换文章时，把文章内容回填到表单
  useEffect(() => {
    if (!isEdit) {
      form.setFieldsValue(DEFAULT_FORM_VALUES);
      return;
    }
    if (!post) return;
    form.setFieldsValue({
      title: post.title || '',
      category: post.category,
      tags: post.tags || [],
      summary: post.summary || '',
      content: post.content || '',
    });
  }, [isEdit, post, form]);

  /** 取消并返回 */
  const handleCancel = () => {
    if (isEdit && post) navigate(`/post/${post.id}`);
    else navigate('/');
  };

  /** 提交表单：根据模式调用发布或更新接口 */
  const handleFinish = async (values) => {
    if (!currentUser) {
      message.warning('请先登录后再写作');
      navigate('/auth', { state: { from: { pathname: isEdit ? `/write/${id}` : '/write' } } });
      return;
    }

    const payload = {
      title: values.title.trim(),
      category: values.category,
      tags: values.tags || [],
      summary: values.summary?.trim() || '',
      content: values.content || '',
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await updatePost(id, payload, currentUser);
        message.success('文章已更新');
        navigate(`/post/${id}`, { replace: true });
      } else {
        const created = await createPost(payload, currentUser);
        message.success('文章发布成功');
        navigate(`/post/${created.id}`, { replace: true });
      }
    } catch (error) {
      message.error(error.message || '保存失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container write-page">
      {/* 页面标题栏 */}
      <div className="write-head">
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          className="write-back-btn"
          onClick={handleCancel}
        >
          返回
        </Button>
        <div>
          <h1>{isEdit ? '编辑文章' : '发布新文章'}</h1>
          <p>
            {isEdit
              ? '修改标题、分类、标签或正文内容，保存后将立即更新。'
              : '记录你的思考与经验，发布后会出现在首页文章列表中。'}
          </p>
        </div>
      </div>

      <div className="write-layout">
        {/* 左侧表单 */}
        <Card className="write-form-card">
          <Form
            form={form}
            layout="vertical"
            initialValues={DEFAULT_FORM_VALUES}
            onFinish={handleFinish}
            scrollToFirstError
            requiredMark="optional"
          >
            <Form.Item
              name="title"
              label="文章标题"
              rules={[
                { required: true, message: '请输入文章标题' },
                { min: 2, max: 80, message: '标题长度需为 2-80 个字符' },
              ]}
            >
              <Input
                size="large"
                placeholder="给你的文章起一个清晰、有吸引力的标题"
                maxLength={80}
                showCount
                allowClear
              />
            </Form.Item>

            <div className="write-form-row">
              <Form.Item
                name="category"
                label="文章分类"
                rules={[{ required: true, message: '请选择文章分类' }]}
              >
                <Select
                  size="large"
                  placeholder="请选择文章分类"
                  options={CATEGORY_OPTIONS}
                  showSearch
                  optionFilterProp="label"
                />
              </Form.Item>

              <Form.Item
                name="tags"
                label="文章标签"
                required
                tooltip="最多 5 个标签，可直接输入新标签后回车"
                rules={[
                  {
                    validator: (_, value) => {
                      const tags = Array.isArray(value) ? value : [];
                      if (tags.length === 0) return Promise.reject(new Error('请至少添加一个标签'));
                      if (tags.length > 5) return Promise.reject(new Error('最多添加 5 个标签'));
                      if (tags.some((tag) => String(tag).trim().length > 12)) {
                        return Promise.reject(new Error('单个标签不超过 12 个字符'));
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <Select
                  size="large"
                  mode="tags"
                  placeholder="选择或输入标签，回车确认"
                  options={PRESET_TAGS.map((tag) => ({ label: tag, value: tag }))}
                  tokenSeparators={[',', '，']}
                  maxTagCount="responsive"
                />
              </Form.Item>
            </div>

            <Form.Item
              name="summary"
              label="文章摘要"
              tooltip="留空时会自动从正文中截取前 120 字"
            >
              <Input.TextArea
                rows={3}
                maxLength={200}
                showCount
                placeholder="用一两句话概括文章内容，留空将自动从正文提取"
              />
            </Form.Item>

            <Form.Item
              name="content"
              label="正文内容"
              required
              className="write-content-item"
              rules={[
                {
                  validator: (_, value) => (isRichTextEmpty(value)
                    ? Promise.reject(new Error('文章内容不能为空'))
                    : Promise.resolve()),
                },
              ]}
            >
              <RichTextEditor placeholder="从这里开始写正文…支持标题、列表、引用、链接和图片" />
            </Form.Item>

            <div className="write-actions">
              <Button size="large" onClick={handleCancel} disabled={submitting}>
                取消
              </Button>
              <Button
                size="large"
                type="primary"
                htmlType="submit"
                icon={isEdit ? <SaveOutlined /> : <SendOutlined />}
                loading={submitting}
              >
                {isEdit ? '保存修改' : '发布文章'}
              </Button>
            </div>
          </Form>
        </Card>

        {/* 右侧辅助信息 */}
        <aside className="write-sidebar">
          <Card
            className="write-side-card"
            title={<span><BulbOutlined /> 写作小贴士</span>}
          >
            <ul className="write-tips">
              <li>标题尽量具体，让人一眼知道文章讲什么。</li>
              <li>选择 1 个分类，再添加 1-5 个标签，方便读者筛选。</li>
              <li>正文支持标题、列表、引用、代码块、链接和图片。</li>
              <li>摘要会展示在文章卡片中，留空则自动提取。</li>
              <li>发布后可在文章详情页随时编辑或删除。</li>
            </ul>
          </Card>

          <Card
            className="write-side-card"
            title={<span><UserOutlined /> 当前作者</span>}
          >
            <div className="write-author">
              <Avatar src={resolveAssetUrl(currentUser?.avatar)} size={48}>
                {currentUser?.name?.slice(0, 1)}
              </Avatar>
              <div>
                <strong>{currentUser?.name || currentUser?.username}</strong>
                <span>{ROLE_LABELS[currentUser?.role] || '普通用户'}</span>
              </div>
            </div>
            {isEdit && post && (
              <div className="write-meta">
                <div><CalendarOutlined /> 首次发布：{formatDateTime(post.date)}</div>
                <div>最后更新：{formatDateTime(post.updatedAt || post.date)}</div>
              </div>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
