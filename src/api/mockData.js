/**
 * Mock 初始数据
 * ---------------------------------------------------------------------------
 * 课程设计要求使用 Mock 数据模拟后端接口。这里准备了：
 *   - 5 个演示用户（含 1 个管理员、4 个普通用户）
 *   - 14 篇初始文章（覆盖多个分类、标签与年月，便于展示分页与归档）
 *   - 个人中心的默认资料模板
 *
 * 重要说明：
 *   1. 数据只会在 localStorage 中不存在时写入，之后用户的新增/修改/删除都会持久化。
 *   2. 密码以明文形式保存在 Mock 用户表中，仅用于前端演示；真实项目必须由后端加盐哈希后保存。
 *   3. 文章 content 字段为富文本 HTML，渲染前会统一经过 DOMPurify 清洗。
 */

/** 「我的」页面默认资料模板（字段与课程设计要求保持一致） */
export const defaultAboutInfoTemplate = {
  name: '未设置昵称',
  avatar: '/avatars/default.svg',
  intro: '这个人很神秘，什么也没留下。',
  details: '欢迎来到我的博客！请登录后完善您的个人信息！',
  email: '未设置邮箱',
  techStack: '暂无',
  interests: '暂无',
  github: '#',
  linkedin: '#',
  personalHomepage: '#',
};

/**
 * 初始用户。password 仅用于 Mock 登录校验；role 为 admin 的用户拥有管理权限。
 * 所有头像均使用 public/avatars 下的本地资源，离线环境也能正常显示。
 */
export const DEFAULT_USERS = [
  {
    id: 'u_admin',
    username: 'admin',
    password: 'Admin@123',
    role: 'admin',
    joinedAt: '2024-01-01 09:00:00',
    name: '洛克',
    avatar: '/avatars/admin.svg',
    intro: '一名喜欢把想法写下来的前端开发者。',
    details: '这里是「墨记」，记录前端工程、设计思考与生活片段。博主负责本文档类需求的整理与实现。',
    email: 'admin@blog.local',
    techStack: 'React, JavaScript, Ant Design, CSS',
    interests: '摄影, 阅读, 咖啡, 骑行',
    github: 'https://github.com/',
    linkedin: 'https://www.linkedin.com/',
    personalHomepage: '#',
  },
  {
    id: 'u_demo',
    username: 'demo',
    password: 'Demo@123',
    role: 'user',
    joinedAt: '2025-03-12 14:20:00',
    name: '小北',
    avatar: '/avatars/demo.svg',
    intro: '正在学习前端工程化的普通学习者。',
    details: '喜欢把学习笔记整理成文章，也喜欢研究各种让开发更省力的小工具。',
    email: 'demo@blog.local',
    techStack: 'React, Vite, JavaScript',
    interests: '效率工具, 桌游, 电影',
    github: 'https://github.com/',
    linkedin: '#',
    personalHomepage: '#',
  },
  {
    id: 'u_pigstar',
    username: 'pigStar',
    password: 'PigStar@123',
    role: 'user',
    joinedAt: '2025-01-08 10:05:00',
    name: 'pigStar',
    avatar: '/avatars/pigstar.svg',
    intro: '前端爱好者，热爱美食与代码。',
    details: '在城市里寻找好吃的，也在代码里寻找优雅的写法。',
    email: 'pigstar@blog.local',
    techStack: 'React, Ant Design, CSS',
    interests: '美食, 城市漫步, 摄影',
    github: 'https://github.com/',
    linkedin: '#',
    personalHomepage: '#',
  },
  {
    id: 'u_luna',
    username: 'luna',
    password: 'Luna@123',
    role: 'user',
    joinedAt: '2025-04-21 19:30:00',
    name: '林晚',
    avatar: '/avatars/luna.svg',
    intro: '白天写代码，晚上看星星。',
    details: '关注交互与数据可视化，希望用图表把复杂的信息讲清楚。',
    email: 'luna@blog.local',
    techStack: 'React, Recharts, 数据可视化',
    interests: '天文, 手绘, 旅行',
    github: 'https://github.com/',
    linkedin: 'https://www.linkedin.com/',
    personalHomepage: '#',
  },
  {
    id: 'u_chen',
    username: 'chen',
    password: 'Chen@123',
    role: 'user',
    joinedAt: '2025-05-30 08:45:00',
    name: '陈默',
    avatar: '/avatars/chen.svg',
    intro: '阅读、记录、慢慢生长。',
    details: '相信长期主义，习惯用文字整理读过的书和走过的路。',
    email: 'chen@blog.local',
    techStack: 'React, 设计, 写作',
    interests: '读书, 徒步, 手冲咖啡',
    github: '#',
    linkedin: '#',
    personalHomepage: '#',
  },
];

/**
 * 初始文章列表。
 * 字段说明：
 *   id       文章唯一标识，用于路由 /post/:id
 *   author   作者用户名（与用户表 username 对应）
 *   authorId 作者 id，用于权限判断（本人或管理员才能编辑/删除）
 *   date     首次发布时间，格式 YYYY-MM-DD HH:mm:ss
 *   updatedAt 最近修改时间，可为空
 *   category 文章分类（单选）
 *   tags     标签数组（多选）
 *   summary  列表页摘要
 *   content  富文本正文（HTML）
 */
export const DEFAULT_POSTS = [
  {
    id: 'post_react19_hooks',
    title: 'React 19 函数组件与 Hooks 实战笔记',
    author: 'admin',
    authorId: 'u_admin',
    date: '2026-12-12 09:30:00',
    updatedAt: '2026-12-12 09:30:00',
    category: '前端',
    tags: ['React', 'Hooks', 'JavaScript'],
    summary:
      '函数组件与 Hooks 已经成为 React 的主流写法。本文结合博客系统中的真实代码，整理状态边界划分、副作用清理与自定义 Hook 的实践要点。',
    content: `
      <p>React 19 继续强化了函数组件与 Hooks 的心智模型：组件就是接收 props 并返回界面的函数，而状态与副作用则通过 Hooks 声明。本文整理我在这个博客系统中的实践要点。</p>
      <h2>一、先划分状态边界</h2>
      <p>登录会话、文章列表、主题偏好是三类生命周期完全不同的状态。把它们分别交给 <strong>AuthContext</strong>、<strong>PostContext</strong> 与 <strong>ThemeContext</strong> 管理，组件只需要关心自己用到的部分，代码会清爽很多。</p>
      <ul>
        <li>AuthContext：当前登录用户、用户列表、登录注册与退出；</li>
        <li>PostContext：文章集合以及新增、编辑、删除操作；</li>
        <li>ThemeContext：深色 / 浅色主题，并同步写入 localStorage。</li>
      </ul>
      <h2>二、useEffect 一定要写清理函数</h2>
      <p>监听浏览器事件时，如果忘记清理，组件反复挂载后就会留下多个监听器。下面这段代码监听其他标签页对文章数据的修改：</p>
      <pre><code>useEffect(() =&gt; {
  const onStorage = (event) =&gt; {
    if (event.key === 'my_blog_posts_v1') refreshPosts();
  };
  window.addEventListener('storage', onStorage);
  return () =&gt; window.removeEventListener('storage', onStorage);
}, [refreshPosts]);</code></pre>
      <blockquote>好的 Hooks 代码不是「用满所有 Hooks」，而是让每一段状态都有清晰的所有者。</blockquote>
      <h2>三、自定义 Hook 复用逻辑</h2>
      <p>把读写状态、表单校验等重复逻辑抽成自定义 Hook，页面组件就只剩下布局与交互，可读性和可测试性都会更好。</p>
      <p>最后提醒：Hooks 只能在函数组件顶层或自定义 Hook 中调用，不能放进条件语句或循环里，这是保证调用顺序一致的前提。</p>
    `,
  },
  {
    id: 'post_antd_form',
    title: 'Ant Design 6 表单校验的十个实用技巧',
    author: 'pigStar',
    authorId: 'u_pigstar',
    date: '2026-12-05 14:10:00',
    updatedAt: '2026-12-06 10:20:00',
    category: '前端',
    tags: ['Ant Design', 'React', '表单'],
    summary:
      '从用户名规则、密码强度、确认密码联动到异步提交态，梳理 Ant Design Form 在登录注册与写文章场景中的常用校验写法。',
    content: `
      <p>表单是博客系统里交互最密集的部分：登录、注册、个人资料编辑、文章发布都依赖它。Ant Design 的 Form 组件把字段收集、校验和提交串成了一条清晰的链路。</p>
      <h2>规则写在 rules 里</h2>
      <p>用户名可以这样约束：必填、3 到 16 位、只允许字母数字下划线。密码则要求同时包含字母和数字：</p>
      <pre><code>&lt;Form.Item
  name="password"
  rules={[
    { required: true, message: '请输入密码' },
    { pattern: /^(?=.*[A-Za-z])(?=.*\\d).{6,20}$/, message: '密码需为 6-20 位并包含字母和数字' },
  ]}
&gt;
  &lt;Input.Password placeholder="请输入密码" /&gt;
&lt;/Form.Item&gt;</code></pre>
      <h2>确认密码的联动校验</h2>
      <p>确认密码字段需要依赖 password 字段，并在 dependencies 中声明，这样密码变化时它会自动重新校验：</p>
      <ul>
        <li>使用 getFieldValue('password') 取原密码；</li>
        <li>校验函数返回 Promise.resolve 或 Promise.reject；</li>
        <li>调用 form.validateFields 时只校验当前表单。</li>
      </ul>
      <h2>提交态与错误提示</h2>
      <p>按钮绑定 loading 防止重复提交；接口失败时用 Ant Design App 提供的 message 显示错误。注意在 React 19 中推荐使用 App.useApp() 获取 message，而不是直接使用静态方法。</p>
      <blockquote>校验规则尽量与后端保持一致，前端校验是体验，不是安全边界。</blockquote>
      <p>把这些细节处理好，表单就能既好用又不容易出错。</p>
    `,
  },
  {
    id: 'post_router_guard',
    title: '从零理解 React Router 7 的嵌套路由与权限守卫',
    author: 'admin',
    authorId: 'u_admin',
    date: '2026-11-28 20:00:00',
    updatedAt: '2026-11-28 20:00:00',
    category: '前端',
    tags: ['React Router', '权限', '前端'],
    summary:
      '路由不只是页面地址表，更是权限控制的第一道关口。本文讲解布局路由、PrivateRoute 封装以及未登录重定向回原页面的实现。',
    content: `
      <p>在单页应用中，路由决定了用户能看到哪个页面。如果不做保护，未登录用户输入 /write 也能直接进入写作页，因此需要路由守卫。</p>
      <h2>用布局路由承载公共区域</h2>
      <p>把 Header、Footer 放进一个布局组件，用 Outlet 渲染子页面，这样每个页面不需要重复写导航：</p>
      <pre><code>&lt;Route element={&lt;AppLayout /&gt;}&gt;
  &lt;Route index element={&lt;Home /&gt;} /&gt;
  &lt;Route path="post/:id" element={&lt;PostDetail /&gt;} /&gt;
  &lt;Route path="write" element={
    &lt;PrivateRoute&gt;&lt;WritePost /&gt;&lt;/PrivateRoute&gt;
  } /&gt;
&lt;/Route&gt;</code></pre>
      <h2>PrivateRoute 做什么</h2>
      <ol>
        <li>读取 AuthContext 中的当前用户；</li>
        <li>未登录时使用 Navigate 跳转到登录页，并在 state 中记录原地址；</li>
        <li>需要特定角色时继续校验，例如管理员页仅 admin 可见；</li>
        <li>校验通过后直接渲染 children。</li>
      </ol>
      <h2>登录后回到原页面</h2>
      <p>登录页从 location.state.from 读取来处，登录成功后 navigate(from, { replace: true })，用户就能回到刚才想访问的页面，而不是被统一送回首页。</p>
      <blockquote>路由守卫是前端交互层的保护，真正的数据安全仍应由后端接口负责。</blockquote>
    `,
  },
  {
    id: 'post_context_auth',
    title: '用 Context API 管理登录状态：一份可复用的实现',
    author: 'luna',
    authorId: 'u_luna',
    date: '2026-11-15 11:20:00',
    updatedAt: '2026-11-15 11:20:00',
    category: '前端',
    tags: ['React', 'Context', '状态管理'],
    summary:
      '状态管理不一定需要引入额外库。用 Context API 配合 useState 和 localStorage，就能实现清晰、可持久化的全局登录状态。',
    content: `
      <p>博客系统中有多处需要知道「谁登录了」：页眉显示用户名、写文章页判断权限、个人中心展示资料。逐层传递 props 非常繁琐，Context 正是为此而生。</p>
      <h2>三个核心动作</h2>
      <ul>
        <li><strong>login</strong>：校验账号密码，保存会话并更新 currentUser；</li>
        <li><strong>logout</strong>：清空会话与状态；</li>
        <li><strong>updateProfile</strong>：编辑个人资料后同步刷新当前用户。</li>
      </ul>
      <h2>持久化与会话恢复</h2>
      <p>用户勾选「记住我」时，把会话写入 localStorage；否则写入 sessionStorage。应用启动时读取会话并根据 userId 找到用户，实现刷新页面不掉线。</p>
      <pre><code>const [currentUser, setCurrentUser] = useState(() =&gt; {
  const session = readSession();
  if (!session) return null;
  return authApi.findById(session.userId) || null;
});</code></pre>
      <h2>不要把密码暴露给界面</h2>
      <p>用户表中包含 Mock 密码，但对外返回的用户对象需要剔除 password 字段。Context 只保存脱敏后的用户信息，页面永远不会拿到密码。</p>
      <p>Context 的 value 使用 useMemo 缓存，避免父组件每次渲染都让所有消费者重新渲染。</p>
    `,
  },
  {
    id: 'post_archive_design',
    title: '归档页设计：让时间成为内容的索引',
    author: 'chen',
    authorId: 'u_chen',
    date: '2026-10-30 16:45:00',
    updatedAt: '2026-10-30 16:45:00',
    category: '设计',
    tags: ['设计', '归档', '交互'],
    summary:
      '按年、月聚合文章，配合时间线与统计图表，既能让读者快速定位旧文，也能直观看到自己的写作节奏。',
    content: `
      <p>文章越来越多之后，单纯按时间倒序的列表就不够用了。归档页的价值在于把内容放回时间轴，让读者按月份快速定位。</p>
      <h2>分组逻辑</h2>
      <p>先按年份分组，再按月份分组，年份与月份都倒序排列。每天的文章使用 ArchiveItem 展示标题、时间、标签和摘要，点击进入详情。</p>
      <h2>为什么选择时间线</h2>
      <p>Ant Design 的 Timeline 组件天然适合表达时间顺序。每个月份是一个节点，节点内容是该月的文章列表。为了在手机上也能正常阅读，标签区域使用响应式布局自动换行。</p>
      <h2>加入统计图表</h2>
      <ul>
        <li>近十二个月发布数量柱状图：观察写作节奏；</li>
        <li>分类占比饼图：了解内容结构；</li>
        <li>顶部统计卡片：文章总数、分类数、标签数等。</li>
      </ul>
      <blockquote>好的归档页不仅是「旧文章列表」，更是一份写作档案。</blockquote>
      <p>当数据为空时，用 Empty 组件给出明确提示，并提供写文章的入口。</p>
    `,
  },
  {
    id: 'post_mock_api',
    title: 'Mock 数据层设计：让前端开发摆脱等待',
    author: 'demo',
    authorId: 'u_demo',
    date: '2026-10-12 09:15:00',
    updatedAt: '2026-10-12 09:15:00',
    category: '工程化',
    tags: ['Mock', '工程化', 'JavaScript'],
    summary:
      '把数据访问集中到 api 目录，模拟异步接口与权限错误，页面只依赖约定好的返回结构。未来接入真实后端时只需替换实现。',
    content: `
      <p>课程设计不需要真实后端，但这不意味着前端代码可以把数据到处乱放。把数据访问收敛到 api 层，能显著提升项目的可维护性。</p>
      <h2>目录与职责</h2>
      <ul>
        <li><strong>mockData.js</strong>：初始用户、文章、默认资料模板；</li>
        <li><strong>authApi.js</strong>：登录、注册、资料更新、角色管理；</li>
        <li><strong>postApi.js</strong>：文章列表、详情、新增、编辑、删除与权限校验。</li>
      </ul>
      <h2>模拟异步接口</h2>
      <p>每个方法都返回 Promise，并使用 delay 模拟网络延迟，页面因此需要认真处理 loading 与异常提示，这与真实后端的行为一致。</p>
      <pre><code>export async function login({ username, password }) {
  await delay(280);
  const user = findUser(username);
  if (!user || user.password !== password) {
    throw new Error('用户名或密码错误');
  }
  return sanitizeUser(user);
}</code></pre>
      <h2>接入真实后端时怎么办</h2>
      <p>保持函数签名不变，把内部实现替换成 fetch 请求即可。Context 与页面组件无需改动，这正是分层带来的好处。</p>
      <p>同时要记住：Mock 数据保存在浏览器，任何用户都能通过开发者工具修改，所以它只适用于教学演示。</p>
    `,
  },
  {
    id: 'post_recharts',
    title: '用 Recharts 画出清晰的文章统计图',
    author: 'luna',
    authorId: 'u_luna',
    date: '2026-09-20 15:30:00',
    updatedAt: '2026-09-20 15:30:00',
    category: '数据可视化',
    tags: ['Recharts', '图表', 'React'],
    summary:
      '柱状图展示发布趋势，饼图展示分类占比。结合 Ant Design 的栅格与主题变量，让图表在浅色和深色模式下都保持可读。',
    content: `
      <p>很多博客会在归档页放这样一句话：「用数据看见自己的写作节奏」。Recharts 基于组件声明图表，和 React 的写法非常契合。</p>
      <h2>趋势图：近十二个月</h2>
      <p>先生成连续的十二个月份，再统计每月文章数量。即便某个月没有文章，也要补 0，否则横轴会缺失月份。</p>
      <pre><code>const data = lastMonths.map((month) =&gt; ({
  label: month.format('YY/MM'),
  count: posts.filter((p) =&gt; dayjs(p.date).format('YYYY-MM') === month.format('YYYY-MM')).length,
}));</code></pre>
      <h2>占比图：分类分布</h2>
      <p>按分类聚合文章数量，使用 PieChart 与 Cell 为每个分类着色。颜色与文章卡片的分类主题保持一致，形成统一的视觉语言。</p>
      <ul>
        <li>外层包裹 ResponsiveContainer，宽度随容器自适应；</li>
        <li>深色模式切换坐标轴、网格与文字颜色；</li>
        <li>数据为空时显示空状态，避免出现空白画布。</li>
      </ul>
      <blockquote>图表的目标不是炫技，而是让读者三秒钟内看懂信息。</blockquote>
    `,
  },
  {
    id: 'post_vite_build',
    title: 'Vite 8 项目搭建与生产构建清单',
    author: 'pigStar',
    authorId: 'u_pigstar',
    date: '2026-08-18 10:00:00',
    updatedAt: '2026-08-18 10:00:00',
    category: '工程化',
    tags: ['Vite', '工程化', '构建'],
    summary:
      '从 create-vite 初始化到 npm run build，总结依赖安装、目录组织、环境变量、构建产物检查与 SPA 部署的注意事项。',
    content: `
      <p>Vite 以原生 ESM 提供开发服务器，冷启动速度非常快。下面是我在本项目中使用的搭建与构建流程。</p>
      <h2>初始化与依赖</h2>
      <pre><code>npm create vite@latest my-blog-app -- --template react
cd my-blog-app
npm install
npm install antd @ant-design/icons react-router-dom recharts dompurify dayjs</code></pre>
      <h2>目录约定</h2>
      <ul>
        <li>pages：路由对应的页面组件；</li>
        <li>components：可复用的展示与交互组件；</li>
        <li>context / hooks：全局状态与可复用逻辑；</li>
        <li>api / utils：Mock 数据、格式化与校验工具。</li>
      </ul>
      <h2>生产构建</h2>
      <p>执行 npm run build 生成 dist 目录。单页应用部署到静态服务器时，需要把所有未知路径回退到 index.html，否则刷新 /post/xxx 会得到 404。项目已经附带 Vercel 与 Netlify 的配置文件。</p>
      <blockquote>构建成功只是第一步，还要在浏览器里真实走一遍核心流程。</blockquote>
    `,
  },
  {
    id: 'post_rich_editor',
    title: '富文本编辑器选型：contentEditable 的取舍',
    author: 'admin',
    authorId: 'u_admin',
    date: '2026-06-06 13:40:00',
    updatedAt: '2026-06-06 13:40:00',
    category: '前端',
    tags: ['富文本', 'React', '编辑器'],
    summary:
      '不引入重型编辑器，也能基于 contentEditable 实现带工具栏的富文本输入。本文说明它的优点、局限，以及为什么要配合 DOMPurify。',
    content: `
      <p>写文章页面需要支持加粗、标题、列表、引用、代码块等格式。引入完整富文本框架当然可以，但体积和配置成本都不低，因此我选择封装一个轻量组件。</p>
      <h2>基本思路</h2>
      <p>使用一个设置 contentEditable 的 div 作为编辑区域，工具栏按钮调用 document.execCommand 对选区应用格式，输入时通过 onInput 把 innerHTML 回传给表单。</p>
      <ul>
        <li>受控与非受控要折中：只在值确实变化时同步 innerHTML，避免光标跳动；</li>
        <li>粘贴内容先清洗再插入，阻止外部样式污染；</li>
        <li>预览页使用 DOMPurify 清洗后渲染。</li>
      </ul>
      <h2>需要接受的局限</h2>
      <p>execCommand 已被标记为过时，不同浏览器的行为存在差异；复杂排版（表格、图片拖拽）也不如专业编辑器完善。对课程设计而言，这个取舍是合理的。</p>
      <p>如果项目继续演进，可以把该组件替换为 TipTap 或 Slate，只要保持 value / onChange 接口不变，页面无需修改。</p>
    `,
  },
  {
    id: 'post_wuhan_food',
    title: '武汉美食打卡全攻略：在烟火气里吃透江湖味',
    author: 'pigStar',
    authorId: 'u_pigstar',
    date: '2025-12-26 15:53:42',
    updatedAt: '2025-12-26 15:53:42',
    category: '生活',
    tags: ['武汉', '美食', '攻略'],
    summary:
      '武汉的美食，从来都藏在市井烟火里。热干面的芝麻酱香飘满老巷，糊汤粉的鲜气裹着油条钻进鼻腔，小龙虾的麻辣在夏夜的排档里沸腾。',
    content: `
      <p>武汉的美食，从来都藏在市井烟火里。热干面的芝麻酱香飘满老巷，糊汤粉的鲜气裹着油条钻进鼻腔，小龙虾的麻辣在夏夜的排档里沸腾——这座被长江与汉水滋养的城市，连美食都带着江湖的豪爽与鲜活。</p>
      <h2>过早：从一碗热干面开始</h2>
      <p>清晨的武汉是被芝麻酱叫醒的。碱水面焯水后拌上浓稠的芝麻酱、萝卜丁和葱花，再配一碗蛋酒，是很多武汉人一天的开场。</p>
      <ul>
        <li><strong>热干面</strong>：重点在「拌」，趁热快速拌匀才香；</li>
        <li><strong>三鲜豆皮</strong>：外皮金黄酥脆，里面是糯米与香菇肉丁；</li>
        <li><strong>糊汤粉</strong>：配油条是灵魂吃法。</li>
      </ul>
      <h2>正餐与夜宵</h2>
      <p>夏天的小龙虾、秋天的藕汤、街头的烧烤，都是武汉人餐桌上的常客。粮道街、万松园、江汉路附近的小巷都值得慢慢逛。</p>
      <blockquote>在武汉，认真吃一顿早餐，就是对这座城市最直接的问候。</blockquote>
      <p>无论是匆忙的「过早」，还是夜宵摊上的热闹喧嚣，都值得你一一打卡。</p>
    `,
  },
  {
    id: 'post_yangtze_sunset',
    title: '在长江边看一场日落',
    author: 'luna',
    authorId: 'u_luna',
    date: '2025-10-03 18:20:00',
    updatedAt: '2025-10-03 18:20:00',
    category: '随笔',
    tags: ['旅行', '摄影', '随笔'],
    summary:
      '傍晚六点，江面被夕阳染成橘色，轮渡慢慢驶过。没有必须完成的任务，只是坐着，看光一点点收拢。',
    content: `
      <p>那天下午下了小雨，临近傍晚云层忽然散开，江面被夕阳染成橘色。我们沿着江滩慢慢走，风里有潮湿的水汽。</p>
      <h2>等待的意义</h2>
      <p>太阳落下去的速度比想象中快。十分钟前它还挂在桥塔旁边，转眼就只剩余晖。人们安静下来，举起手机，又放下手机，用眼睛记住它。</p>
      <ul>
        <li>提前半小时到，能看到光线变化最丰富的阶段；</li>
        <li>江风较大，带一件薄外套；</li>
        <li>如果拍人像，让人物背对夕阳，轮廓会很好看。</li>
      </ul>
      <p>轮渡从远处驶过，汽笛声被风拉长。那一刻忽然觉得，旅行不一定要去很远的地方，认真看一场日落也很好。</p>
      <blockquote>光会走，但看过的光会留在记忆里。</blockquote>
    `,
  },
  {
    id: 'post_reading_2025',
    title: '我的 2025 上半年读书清单',
    author: 'chen',
    authorId: 'u_chen',
    date: '2025-06-15 21:10:00',
    updatedAt: '2025-06-15 21:10:00',
    category: '读书',
    tags: ['读书', '笔记', '成长'],
    summary:
      '上半年读完十二本书，技术书、散文和小说都有。挑出三本印象最深的，记录它们改变我看待问题的方式。',
    content: `
      <p>上半年给自己定下的目标是每月一本，最后读完了十二本。比起数量，更重要的是有几本书真正改变了我看待问题的方式。</p>
      <h2>印象最深的三本</h2>
      <ol>
        <li><strong>《置身事内》</strong>：把复杂的宏观问题讲得具体，让我学会从结构而非情绪出发看问题。</li>
        <li><strong>《代码整洁之道》</strong>：命名、函数长度、注释的取舍，都是写代码时每天会遇到的选择。</li>
        <li><strong>《我与地坛》</strong>：在平静的文字里读到力量，适合在疲惫的时候重读。</li>
      </ol>
      <h2>一点方法</h2>
      <p>读完之后写三句话：这本书讲了什么、我记住了什么、我准备改变什么。哪怕只有三句话，也比合上书就忘强。</p>
      <blockquote>读书不是为了记住所有内容，而是为了在需要的时候，多一种理解世界的方式。</blockquote>
      <p>下半年想读得更慢一些，把几本好书重读一遍。</p>
    `,
  },
  {
    id: 'post_year_review',
    title: '年终总结：把生活过成自己的作品',
    author: 'admin',
    authorId: 'u_admin',
    date: '2024-12-31 22:00:00',
    updatedAt: '2024-12-31 22:00:00',
    category: '随笔',
    tags: ['年度总结', '随笔', '成长'],
    summary:
      '又一年过去。翻看这一年的文章和照片，发现真正重要的不是完成了多少件事，而是有没有认真对待那些普通的日子。',
    content: `
      <p>又一年过去。翻看这一年的文章和照片，发现真正重要的不是完成了多少件事，而是有没有认真对待那些普通的日子。</p>
      <h2>做到了什么</h2>
      <ul>
        <li>坚持记录，每个月至少写一篇文章；</li>
        <li>学会了一个新的前端框架，并完成了两个小项目；</li>
        <li>开始规律运动，把熬夜的时间慢慢往前挪。</li>
      </ul>
      <h2>还需要改进什么</h2>
      <p>焦虑的时候容易同时开始太多事情，结果每件都做得不够深入。新的一年想更专注一点，把一件事做完，再开始下一件。</p>
      <blockquote>生活没有标准答案，但认真过过的每一天，都会留下痕迹。</blockquote>
      <p>感谢这一年遇到的人和事。新的一年，继续写下去。</p>
    `,
  },
  {
    id: 'post_css_grid',
    title: 'CSS 现代布局速查：Grid 与 Container Queries',
    author: 'demo',
    authorId: 'u_demo',
    date: '2024-08-20 10:30:00',
    updatedAt: '2024-08-20 10:30:00',
    category: '前端',
    tags: ['CSS', '布局', '前端'],
    summary:
      '从等高的卡片网格到根据容器宽度自适应的组件，整理 Grid 与容器查询在实际项目中最常用的写法。',
    content: `
      <p>博客首页的文章卡片需要在不同屏幕宽度下显示 1 到 3 列，同时保持卡片等高。用 CSS Grid 可以很优雅地实现。</p>
      <h2>自适应卡片网格</h2>
      <pre><code>.post-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
}</code></pre>
      <p>auto-fill 会自动计算能放下多少列，minmax 保证每列最小 280px，剩余空间平均分配。</p>
      <h2>容器查询</h2>
      <p>媒体查询关注视口宽度，而容器查询关注组件所在容器的宽度。对于可复用的卡片组件，容器查询能真正做到「在哪里显示，就适应哪里」。</p>
      <ul>
        <li>给父容器设置 container-type: inline-size；</li>
        <li>使用 @container 编写组件内部样式；</li>
        <li>为不支持的环境保留简单的媒体查询降级。</li>
      </ul>
      <blockquote>布局技术的进步，本质上是让我们离「组件独立」更近一步。</blockquote>
    `,
  },
];
