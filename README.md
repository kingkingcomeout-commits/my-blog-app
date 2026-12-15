# 墨记 Blog

> 基于 **React 19 + Ant Design 6 + Vite** 构建的前后端分离风格单页博客系统（Mock 数据版）。

墨记 Blog 以“记录思考、沉淀成长”为主题，实现了用户管理、文章管理、归档统计、富文本写作、路由权限等核心业务流程。所有数据操作均在浏览器端完成：接口层（`src/api`）模拟异步请求与权限校验，数据通过 `localStorage` 持久化，刷新页面后仍可保留。

---

## 一、功能清单

### 1. 基础架构与界面

- Vite 8 + React 19 函数组件与 Hooks，无类组件。
- Ant Design 6 组件库、`@ant-design/icons` 图标与中文语言包。
- 全站统一布局：吸顶导航 Header、Footer、内容区、滚动复位。
- 响应式设计：桌面 / 平板 / 手机三档断点，移动端使用抽屉导航。
- 暗色 / 亮色主题切换，主题偏好持久化。
- 独立设计的 404 页面与 403 无权限页面。

### 2. 用户与认证

- Mock 用户数据（5 个演示账号），支持登录、注册、退出登录。
- 用户名、昵称、邮箱、密码、确认密码、用户协议等表单校验。
- 登录状态持久化：默认写入 `localStorage`，取消“保持登录”后写入 `sessionStorage`。
- 使用 React Context API（`AuthContext`）集中管理当前用户与用户列表。
- 个人资料编辑：昵称、头像、邮箱、简介、详细介绍、技能、兴趣、社交链接。
- 资料完整度统计与“我的文章 / 累计字数 / 覆盖分类 / 加入天数”统计。

### 3. 文章管理

- Mock 文章数据（14 篇），字段包含标题、作者、日期、分类、标签、摘要、富文本正文。
- 文章卡片列表、分类筛选、多标签筛选、关键词全文搜索、排序、分页（每页 6 篇）。
- 搜索会匹配标题、摘要、正文纯文本、分类、标签和作者信息。
- 文章详情页：富文本展示、作者信息、阅读时长、相关推荐、编辑 / 删除入口。
- 发布、编辑、删除文章，支持 1 个分类 + 1~5 个标签；摘要留空时自动截取正文。
- 权限控制：仅作者本人或管理员可编辑、删除文章；管理员可管理全部文章。

### 4. 写作与富文本

- 基于 `contentEditable` 的自研富文本编辑器，不引入重量级第三方编辑器。
- 支持正文 / 标题 / 引用 / 代码块、加粗、斜体、下划线、删除线、有序 / 无序列表、链接、图片、分割线、撤销 / 重做、清除格式。
- 链接与图片插入弹窗，带 URL 校验与安全处理。
- 粘贴内容仅保留纯文本，避免带入外部样式与脚本。
- 实时预览、字数统计、预计阅读时间。
- 发布前与渲染前均使用 DOMPurify 白名单清洗 HTML。

### 5. 归档与数据可视化

- 文章按“年 → 月”分组时间线展示，可按年份筛选。
- 年度发文数量柱状图、分类分布环形图（Recharts）。
- 统计卡片：文章总数、累计字数、归档月份数、覆盖分类数。
- 每次增删改文章后，归档、个人中心、首页统计实时更新。

### 6. 权限与路由

- React Router 7 路由管理与嵌套布局。
- `PrivateRoute` 保护 `/archive`、`/about`、`/write`、`/write/:id`。
- 未登录用户访问受保护页面时跳转登录页，登录成功后返回原访问页面。
- 管理员角色校验：普通用户访问 `/admin` 显示 403。
- 管理后台：用户列表、搜索、调整角色、角色互斥与“不能修改自己角色”保护、恢复演示数据。

### 7. 其它细节

- 跨标签页同步：监听 `storage` 事件，一个标签页修改文章后其它标签页自动刷新。
- 文章字数、预计阅读时长、日期格式化等工具函数统一封装。
- 仅生产环境注册 Service Worker，开发环境不缓存热更新资源。
- 每个模块均有中文文件头注释、JSDoc 与关键逻辑注释，便于答辩讲解与二次开发。

---

## 二、加分项完成情况

| 加分项 | 完成情况 | 实现位置 / 说明 |
| --- | --- | --- |
| 响应式设计 | 已完成 | `src/styles/responsive.css`，1080 / 960 / 820 / 700 / 540px 断点，移动端抽屉导航 |
| 暗色主题切换 | 已完成 | `ThemeContext` + CSS 变量 + Ant Design 暗色算法，支持持久化 |
| 图表统计 | 已完成 | `Archive.jsx` 使用 Recharts：年度柱状图 + 分类环形图 |
| 搜索优化 | 已完成 | 关键词在 URL 中同步、300ms 防抖、全文搜索、分类 / 标签组合筛选、排序、分页 |
| 动画效果 | 已完成 | 卡片悬浮、页面过渡、Hero 光晕、暗色切换过渡、图表动画、`prefers-reduced-motion` 适配 |
| PWA | 已完成 | `manifest.webmanifest` + `sw.js`：可安装、离线访问、SPA 路由离线回退 |
| 角色权限（扩展） | 已完成 | 管理员后台调整用户角色、403 页面、编辑 / 删除权限校验 |

> 查阅“完成功能”时，以上七个阶段要求全部覆盖；此外还额外实现了管理员后台、跨标签页同步、富文本预览、相关推荐等功能。

---

## 三、演示账号

| 昵称 | 用户名 | 密码 | 角色 |
| --- | --- | --- | --- |
| 洛克 | `admin` | `Admin@123` | 管理员 |
| 小北 | `demo` | `Demo@123` | 普通用户 |
| pigStar | `pigStar` | `PigStar@123` | 普通用户 |
| 林晚 | `luna` | `Luna@123` | 普通用户 |
| 陈默 | `chen` | `Chen@123` | 普通用户 |

> 登录页提供“演示账号”列表，点击任一账号即可自动填入；所有账号与密码仅用于课程设计演示，密码以明文 Mock 形式保存在浏览器本地。

---

## 四、技术栈

| 分类 | 技术 / 库 | 版本 | 用途 |
| --- | --- | --- | --- |
| 构建工具 | Vite | ^8.4.3 | 开发服务器、HMR、生产构建 |
| 前端框架 | React / React DOM | ^19.3.1 | 函数组件、Hooks、Context |
| 路由 | React Router DOM | ^7.18.7 | 路由、嵌套布局、导航守卫 |
| UI 组件库 | Ant Design / @ant-design/icons | ^6.7.4 / ^6.3.4 | 表单、表格、弹窗、消息提示等 |
| 图表 | Recharts | ^3.11.3 | 归档统计图表 |
| 日期处理 | dayjs | ^1.11.23 | 日期格式化与分组 |
| HTML 安全 | DOMPurify | ^3.5.1 | 富文本白名单清洗，防止 XSS |
| 代码检查 | Oxlint | ^1.97.0 | `npm run lint`，当前 0 error / 0 warning |
| 样式 | 原生 CSS + CSS 变量 | — | 主题、布局、组件与响应式，共 6 个样式文件 |

数据层：Mock JS 对象 + `localStorage` / `sessionStorage`，无后端服务与数据库。

---

## 五、快速开始

### 环境要求

- Node.js `^20.19.0` 或 `>=22.12.0`（本项目在 Node 24.9.0 下开发验证）
- npm 10+（或 pnpm / yarn，命令对应调整即可）

### 安装与运行

```bash
# 1. 克隆仓库（或直接进入本地项目目录）
git clone https://github.com/kingkingcomeout-commits/my-blog-app.git
cd my-blog-app

# 2. 安装依赖
npm install

# 3. 启动开发服务器（默认 http://localhost:5173）
npm run dev

# 4. 生产构建（输出到 dist/）
npm run build

# 5. 本地预览生产构建（默认 http://localhost:4173）
npm run preview

# 6. 代码检查
npm run lint
```

### 构建与检查结果（本地验证记录）

- `npm run lint`：0 warnings，0 errors（36 个文件）。
- `npm run build`：构建成功；产物 JS 约 1.75 MB（gzip 约 547 KB），CSS 约 45.6 KB（gzip 约 8.8 KB）。
- 构建时 Vite 会给出“部分 chunk 超过 500 kB”的提示，这是 Ant Design / Recharts 体积导致的性能建议，不影响运行；后续可通过路由懒加载或手动分包优化。

---

## 六、项目结构

```text
my-blog-app/
├─ public/
│  ├─ avatars/                 # 6 个 SVG 演示头像
│  ├─ icons/                   # PWA 图标（192 / 512 / apple-touch-icon）
│  ├─ favicon.svg
│  ├─ manifest.webmanifest     # PWA 清单
│  ├─ sw.js                    # Service Worker
│  └─ _redirects               # Netlify SPA 路由回退
├─ src/
│  ├─ api/
│  │  ├─ mockData.js           # 演示用户 / 文章 / 个人资料模板
│  │  ├─ authApi.js            # 登录、注册、资料更新、角色调整
│  │  └─ postApi.js            # 文章查询、发布、编辑、删除与权限校验
│  ├─ components/
│  │  ├─ AppLayout.jsx         # 全站布局
│  │  ├─ Header.jsx            # 顶部导航与用户菜单
│  │  ├─ Footer.jsx            # 页脚
│  │  ├─ PostCard.jsx          # 文章卡片
│  │  ├─ ArchiveItem.jsx       # 归档条目
│  │  ├─ RichTextEditor.jsx    # 富文本编辑器
│  │  ├─ PrivateRoute.jsx      # 登录 / 角色守卫
│  │  └─ ScrollToTop.jsx       # 路由切换滚动复位
│  ├─ context/
│  │  ├─ contexts.js           # Context 对象集中定义
│  │  ├─ AuthContext.jsx       # 认证状态 Provider
│  │  ├─ PostContext.jsx       # 文章数据 Provider
│  │  └─ ThemeContext.jsx      # 主题 Provider
│  ├─ hooks/
│  │  ├─ useAuth.js / usePosts.js / useTheme.js
│  │  └─ usePageTitle.js       # 动态页面标题
│  ├─ pages/
│  │  ├─ Home.jsx              # 首页：搜索 / 筛选 / 分页
│  │  ├─ PostDetail.jsx        # 文章详情
│  │  ├─ Auth.jsx              # 登录 / 注册
│  │  ├─ WritePost.jsx         # 发布 / 编辑文章
│  │  ├─ Archive.jsx           # 归档统计
│  │  ├─ About.jsx             # 个人中心
│  │  ├─ Admin.jsx             # 管理后台
│  │  └─ NotFound.jsx          # 404
│  ├─ styles/
│  │  ├─ theme.css             # 明暗主题 CSS 变量
│  │  ├─ base.css              # 重置、通用类、富文本 prose
│  │  ├─ layout.css            # Header / Footer / 布局
│  │  ├─ components.css        # 卡片、归档、编辑器等组件
│  │  ├─ pages.css             # 各页面专属样式
│  │  └─ responsive.css        # 响应式断点
│  ├─ utils/
│  │  ├─ storage.js            # 本地存储封装
│  │  ├─ format.js             # 日期、字数、摘要、阅读时长
│  │  ├─ sanitize.js           # DOMPurify 清洗与富文本判空
│  │  ├─ validators.js         # 用户名 / 密码 / 邮箱 / URL 正则
│  │  └─ constants.js          # 应用名、分类、标签、排序常量
│  ├─ App.jsx                  # Provider 组装与路由表
│  └─ main.jsx                 # 应用入口、样式引入、SW 注册
├─ index.html
├─ package.json
├─ vite.config.js
├─ vercel.json                 # Vercel SPA 重写配置
├─ .gitignore
└─ README.md
```

---

## 七、路由与权限

| 路径 | 页面 | 访问权限 | 说明 |
| --- | --- | --- | --- |
| `/` | Home | 公开 | 首页、搜索、筛选、分页 |
| `/post/:id` | PostDetail | 公开 | 文章详情、相关推荐 |
| `/auth` | Auth | 公开 | 登录 / 注册 |
| `/archive` | Archive | 需登录 | 归档时间线与统计图表 |
| `/about` | About | 需登录 | 个人资料与我的文章 |
| `/write` | WritePost | 需登录 | 发布新文章 |
| `/write/:id` | WritePost | 需登录 | 编辑文章（仅作者或管理员） |
| `/admin` | Admin | 需管理员 | 用户与角色管理 |
| `*` | NotFound | 公开 | 404 页面 |

未登录访问受保护页面时，`PrivateRoute` 会跳转到 `/auth`，并通过 `location.state.from` 记录原地址；登录成功后自动返回。角色不足（例如普通用户访问 `/admin`）会显示 403 无权限页面，而不是空白或误跳转。

---

## 八、Mock 数据与本地持久化

### 数据流

```text
页面组件
   │  调用
   ▼
Context（AuthContext / PostContext / ThemeContext）
   │  调用
   ▼
API 层（authApi.js / postApi.js）
   │  读取 / 写入
   ▼
localStorage / sessionStorage
   │  首次加载时
   ▼
mockData.js（默认用户、文章、个人资料模板）
```

- API 层模拟约 240~260ms 延迟，页面以异步方式调用并展示 loading 状态，便于后续替换为真实接口。
- 所有会修改数据的接口返回前都会重新校验权限与输入，页面层校验只是第一道防线。
- 文章正文在保存前由 `sanitizeHtml()` 清洗，详情页渲染前再次清洗，防止粘贴或手工构造的恶意 HTML 被执行。

### 存储键

| 键名 | 存储位置 | 内容 |
| --- | --- | --- |
| `my_blog_users_v1` | localStorage | 用户列表（含个人资料） |
| `my_blog_posts_v1` | localStorage | 文章列表 |
| `my_blog_session_v1` | localStorage 或 sessionStorage | 当前登录会话 |
| `my_blog_theme_v1` | localStorage | 主题模式（light / dark） |

> 管理员可在“管理后台”点击“恢复演示数据”，一键清空本地数据并回到初始 Mock 状态。也可以在浏览器开发者工具中手动删除上述键名后刷新页面。

---

## 九、部署指南

本项目是纯静态 SPA，构建产物在 `dist/`，可部署到任意静态托管平台。由于使用 `BrowserRouter`，需要配置“所有路径回退到 `index.html`”。

### Vercel

1. 将仓库推送到 GitHub / Gitee 后，在 Vercel 中 Import Project。
2. Framework Preset 选择 Vite；Build Command 为 `npm run build`，Output Directory 为 `dist`。
3. 项目已包含 `vercel.json`，会自动把其它路径重写到 `/index.html`。
4. 部署完成后，把访问地址填入报告 4.1 节与 README 顶部占位处。

### Netlify

1. Build command：`npm run build`；Publish directory：`dist`。
2. `public/_redirects` 会随构建复制到 `dist/`，内容为 `/* /index.html 200`，用于 SPA 回退。

### 自有服务器（Nginx 示例）

```nginx
server {
    listen 80;
    server_name example.com;
    root /var/www/moji-blog/dist;
    index index.html;

    # SPA 路由回退：找不到静态文件时返回 index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 带 hash 的构建产物可长期缓存
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### 其它说明

- 直接双击 `dist/index.html` 无法正常访问（浏览器 `file://` 下路由与模块加载受限），请使用静态服务器或托管平台。
- PWA 依赖 HTTPS 或 localhost；Service Worker 仅在 `npm run build` 后的生产环境注册，开发环境不会注册。
- 发布新版本时请修改 `public/sw.js` 顶部的 `CACHE_VERSION`（如 `moji-blog-v2`），以便旧缓存被清理，用户能拿到新资源。

---

## 十、已知限制与后续改进

1. 本项目为前端课程设计，没有真实后端；用户与文章数据只保存在当前浏览器，换浏览器或清除站点数据后会回到初始状态。
2. Mock 密码以明文保存在本地，仅用于演示登录流程；真实项目应由后端存储加盐哈希并签发 Token。
3. 富文本编辑器基于 `document.execCommand`，现代浏览器可用但属于已废弃 API；生产项目可替换为 TipTap、Lexical、Quill 等。
4. 生产包体积较大，后续可引入路由级懒加载、`manualChunks` 拆分 Ant Design / Recharts，降低首屏体积。
5. 当前仅支持单级角色（管理员 / 普通用户）；可进一步扩展成细粒度权限或文章审核流程。
6. 图片插入使用 URL 方式，未包含本地图片上传与对象存储；真实项目应接入后端上传接口。

---

## 十一、课程设计信息

- 课程名称：软件开发基础课程设计
- 课设题目：博客系统的设计与开发
- 源码仓库：https://github.com/kingkingcomeout-commits/my-blog-app
- 在线博客：`（待部署后填写）`

> 详细的课程设计报告、任务书与答辩记录表随课程提交材料提交；提交用的源码压缩包按“学号-姓名-react课程设计”格式命名。
