/**
 * 登录 / 注册页面
 * ---------------------------------------------------------------------------
 * - 使用 Ant Design Form 做输入校验
 * - 登录成功后回到用户原本想访问的页面（location.state.from）
 * - 提供演示账号一键填入，方便课程设计演示
 * - 注册成功后自动登录
 */
import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  App,
  Avatar,
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  Space,
  Tabs,
  Tag,
} from 'antd';
import {
  BarChartOutlined,
  EditOutlined,
  FolderOpenOutlined,
  LockOutlined,
  LoginOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
  SmileOutlined,
  UserAddOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useAuth } from '../hooks/useAuth';
import { usePageTitle } from '../hooks/usePageTitle';
import { APP_NAME, DEMO_ACCOUNTS, ROLE_LABELS } from '../utils/constants';
import { resolveAssetUrl } from '../utils/assets';
import {
  EMAIL_PATTERN,
  PASSWORD_PATTERN,
  USERNAME_PATTERN,
} from '../utils/validators';

const AUTH_FEATURES = [
  { icon: <EditOutlined />, title: '富文本写作', desc: '支持标题、列表、引用、代码块与图片插入' },
  { icon: <FolderOpenOutlined />, title: '归档与统计', desc: '按年月自动归档，图表呈现写作轨迹' },
  { icon: <BarChartOutlined />, title: '数据洞察', desc: '分类分布、年度产出与阅读时长一目了然' },
  { icon: <SafetyCertificateOutlined />, title: '权限隔离', desc: '私有路由保护，管理员可调整用户角色' },
];

export default function Auth() {
  const { currentUser, isAuthenticated, login, register, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();

  const [activeTab, setActiveTab] = useState(
    location.state?.mode === 'register' ? 'register' : 'login',
  );
  const [loginLoading, setLoginLoading] = useState(false);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [loginForm] = Form.useForm();
  const [registerForm] = Form.useForm();

  usePageTitle(activeTab === 'register' ? '注册' : '登录');

  // 路由跳转时同步页签。
  // 采用 React 推荐的“渲染阶段状态调整”模式：比较本次与上次的 location.key，
  // 只有真正发生了导航才更新页签，避免在 useEffect 中同步 setState 造成多余渲染。
  const [lastLocationKey, setLastLocationKey] = useState(location.key);
  if (location.key !== lastLocationKey) {
    setLastLocationKey(location.key);
    const requestedMode = location.state?.mode;
    if (requestedMode === 'register' || requestedMode === 'login') {
      setActiveTab(requestedMode);
    }
  }

  /** 登录 / 注册成功后的回跳地址 */
  const redirectTarget = useMemo(() => {
    const from = location.state?.from;
    if (from?.pathname && from.pathname !== '/auth') {
      return {
        pathname: from.pathname,
        search: from.search || '',
        hash: from.hash || '',
      };
    }
    return '/';
  }, [location.state]);

  /** 登录提交 */
  const handleLogin = async (values) => {
    setLoginLoading(true);
    try {
      const user = await login({
        username: values.username,
        password: values.password,
        remember: Boolean(values.remember),
      });
      message.success(`欢迎回来，${user.name || user.username}`);
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      message.error(error.message || '登录失败，请稍后重试');
    } finally {
      setLoginLoading(false);
    }
  };

  /** 注册提交 */
  const handleRegister = async (values) => {
    setRegisterLoading(true);
    try {
      const user = await register({
        username: values.username,
        name: values.name,
        email: values.email,
        password: values.password,
      });
      message.success(`注册成功，欢迎你，${user.name}`);
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      message.error(error.message || '注册失败，请稍后重试');
    } finally {
      setRegisterLoading(false);
    }
  };

  /** 一键填入演示账号 */
  const fillDemoAccount = (demo) => {
    loginForm.setFieldsValue({ username: demo.username, password: demo.password });
    message.info(`已填入演示账号：${demo.name}（${ROLE_LABELS[demo.role]}）`);
  };

  /** 已登录状态：展示账号信息与快捷入口 */
  if (isAuthenticated) {
    return (
      <div className="auth-page">
        <Card className="auth-logged-card">
          <Avatar src={resolveAssetUrl(currentUser.avatar)} size={72}>
            {currentUser.name?.slice(0, 1)}
          </Avatar>
          <h2>你好，{currentUser.name || currentUser.username}</h2>
          <p>你已登录 {APP_NAME}，当前角色：{ROLE_LABELS[currentUser.role] || '普通用户'}</p>
          <Space wrap>
            <Button type="primary" onClick={() => navigate('/')}>返回首页</Button>
            <Button onClick={() => navigate('/about')}>个人中心</Button>
            <Button
              danger
              onClick={() => {
                logout();
                message.success('已退出登录');
              }}
            >
              退出登录
            </Button>
          </Space>
          <p className="auth-switch-tip">
            想切换账号？请先退出当前账号后再登录。
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-layout">
        {/* 左侧品牌介绍 */}
        <section className="auth-intro">
          <Link to="/" className="auth-brand">
            <span className="brand-mark"><EditOutlined /></span>
            <strong>{APP_NAME}</strong>
          </Link>
          <h1>欢迎来到，<br />记录思考的地方。</h1>
          <p className="auth-intro-desc">
            登录后即可发布文章、管理个人资料并查看归档统计。
            当前项目的用户与文章通过课程提供的 mockAPI 云端接口保存，需要联网访问。
          </p>
          <ul className="auth-feature-list">
            {AUTH_FEATURES.map((feature) => (
              <li key={feature.title}>
                <span className="auth-feature-icon">{feature.icon}</span>
                <div>
                  <strong>{feature.title}</strong>
                  <span>{feature.desc}</span>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/" className="auth-back-home">← 先随便逛逛首页</Link>
        </section>

        {/* 右侧登录 / 注册卡片 */}
        <section className="auth-card-wrap">
          <Card className="auth-card">
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              centered
              items={[
                {
                  key: 'login',
                  label: '登录',
                  children: (
                    <>
                      <p className="auth-card-tip">登录你的账号，继续写作与整理文章。</p>
                      <Form
                        form={loginForm}
                        layout="vertical"
                        size="large"
                        initialValues={{ remember: true }}
                        onFinish={handleLogin}
                        autoComplete="off"
                      >
                        <Form.Item
                          name="username"
                          label="用户名"
                          rules={[
                            { required: true, message: '请输入用户名' },
                            { pattern: USERNAME_PATTERN, message: '用户名需为 3-16 位字母、数字或下划线' },
                          ]}
                        >
                          <Input
                            prefix={<UserOutlined />}
                            placeholder="请输入用户名"
                            autoComplete="username"
                            allowClear
                          />
                        </Form.Item>
                        <Form.Item
                          name="password"
                          label="密码"
                          rules={[
                            { required: true, message: '请输入密码' },
                            { pattern: PASSWORD_PATTERN, message: '密码需为 6-20 位，且同时包含字母和数字' },
                          ]}
                        >
                          <Input.Password
                            prefix={<LockOutlined />}
                            placeholder="请输入密码"
                            autoComplete="current-password"
                          />
                        </Form.Item>
                        <Form.Item name="remember" valuePropName="checked" className="auth-remember-item">
                          <Checkbox>在此设备保持登录（关闭则仅当前会话有效）</Checkbox>
                        </Form.Item>
                        <Form.Item className="auth-submit-item">
                          <Button
                            type="primary"
                            htmlType="submit"
                            block
                            icon={<LoginOutlined />}
                            loading={loginLoading}
                          >
                            登录
                          </Button>
                        </Form.Item>
                      </Form>

                      <div className="demo-accounts">
                        <div className="demo-accounts-head">
                          <strong>演示账号</strong>
                          <span>点击即可自动填入</span>
                        </div>
                        <div className="demo-account-list">
                          {DEMO_ACCOUNTS.map((demo) => (
                            <button
                              key={demo.id}
                              type="button"
                              className="demo-account"
                              onClick={() => fillDemoAccount(demo)}
                              title={`填入 ${demo.username} 的账号`}
                            >
                              <Avatar src={resolveAssetUrl(demo.avatar)} size={30}>
                                {demo.name?.slice(0, 1)}
                              </Avatar>
                              <span className="demo-account-info">
                                <strong>{demo.name}</strong>
                                <small>{demo.username}</small>
                              </span>
                              <Tag color={demo.role === 'admin' ? 'gold' : 'blue'}>
                                {ROLE_LABELS[demo.role]}
                              </Tag>
                            </button>
                          ))}
                        </div>
                        <p className="demo-accounts-tip">演示账号来自课程提供的 mockAPI 项目，点击即可填入；普通用户可在注册页自行创建账号。</p>
                      </div>
                    </>
                  ),
                },
                {
                  key: 'register',
                  label: '注册',
                  children: (
                    <>
                      <p className="auth-card-tip">创建新账号，开启你的博客写作之旅。</p>
                      <Form
                        form={registerForm}
                        layout="vertical"
                        size="large"
                        onFinish={handleRegister}
                        autoComplete="off"
                      >
                        <Form.Item
                          name="username"
                          label="用户名"
                          rules={[
                            { required: true, message: '请输入用户名' },
                            { pattern: USERNAME_PATTERN, message: '用户名需为 3-16 位字母、数字或下划线' },
                          ]}
                        >
                          <Input
                            prefix={<UserOutlined />}
                            placeholder="3-16 位字母、数字或下划线"
                            autoComplete="username"
                            allowClear
                          />
                        </Form.Item>
                        <Form.Item
                          name="name"
                          label="昵称"
                          rules={[
                            { required: true, message: '请输入昵称' },
                            { min: 2, max: 20, message: '昵称长度需为 2-20 个字符' },
                          ]}
                        >
                          <Input
                            prefix={<SmileOutlined />}
                            placeholder="展示在文章作者处的名字"
                            autoComplete="nickname"
                            allowClear
                          />
                        </Form.Item>
                        <Form.Item
                          name="email"
                          label="邮箱"
                          rules={[
                            { required: true, message: '请输入邮箱' },
                            { pattern: EMAIL_PATTERN, message: '请输入正确的邮箱地址' },
                          ]}
                        >
                          <Input
                            prefix={<MailOutlined />}
                            placeholder="用于展示在个人主页，不会发送邮件"
                            autoComplete="email"
                            allowClear
                          />
                        </Form.Item>
                        <Form.Item
                          name="password"
                          label="密码"
                          rules={[
                            { required: true, message: '请输入密码' },
                            { pattern: PASSWORD_PATTERN, message: '密码需为 6-20 位，且同时包含字母和数字' },
                          ]}
                        >
                          <Input.Password
                            prefix={<LockOutlined />}
                            placeholder="6-20 位，需同时包含字母和数字"
                            autoComplete="new-password"
                          />
                        </Form.Item>
                        <Form.Item
                          name="confirm"
                          label="确认密码"
                          dependencies={['password']}
                          rules={[
                            { required: true, message: '请再次输入密码' },
                            ({ getFieldValue }) => ({
                              validator(_, value) {
                                if (!value || getFieldValue('password') === value) {
                                  return Promise.resolve();
                                }
                                return Promise.reject(new Error('两次输入的密码不一致'));
                              },
                            }),
                          ]}
                        >
                          <Input.Password
                            prefix={<LockOutlined />}
                            placeholder="请再次输入密码"
                            autoComplete="new-password"
                          />
                        </Form.Item>
                        <Form.Item
                          name="agreement"
                          valuePropName="checked"
                          rules={[
                            {
                              validator: (_, value) => (value
                                ? Promise.resolve()
                                : Promise.reject(new Error('请先勾选同意用户协议'))),
                            },
                          ]}
                        >
                          <Checkbox>
                            我已阅读并同意
                            <span className="auth-agreement-link"> 用户协议</span>
                            与
                            <span className="auth-agreement-link"> 隐私政策</span>
                          </Checkbox>
                        </Form.Item>
                        <Form.Item className="auth-submit-item">
                          <Button
                            type="primary"
                            htmlType="submit"
                            block
                            icon={<UserAddOutlined />}
                            loading={registerLoading}
                          >
                            注册并登录
                          </Button>
                        </Form.Item>
                      </Form>
                    </>
                  ),
                },
              ]}
            />
          </Card>
        </section>
      </div>
    </div>
  );
}
