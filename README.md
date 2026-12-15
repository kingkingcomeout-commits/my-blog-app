# 墨记 Blog

> 基于 **React 19 + Ant Design 6 + Vite** 构建的博客系统，数据通过课程提供的 **mockAPI** 云端接口读写。

墨记 Blog 以“记录思考、沉淀成长”为主题，实现了用户管理、文章管理、归档统计、富文本写作、路由权限等核心业务流程。与纯本地 Mock 不同，本项目的账号、文章与个人资料保存在 mockAPI 云端，换设备或清理浏览器缓存后数据仍然存在；页面通过 React Context、自定义 Hooks 和统一 API 层访问云端数据。

---

## 一、功能清单

### 1. 基础架构与界面

- Vite 8 + React 19 函数组件与 Hooks，无类组件。
- Ant Design 6 组件库、`@ant-design/icons` 图标与中文语言包。
- 全站统一布局：吸顶导航 Header、Footer、内容区、滚动复位。
- 响应式设计：桌面 / 平板 / 手机三档断点，移动端使用抽屉导航。
- 暗色 / 亮色主题切换，主题偏好持久化。
- 独立设计的 404 页面与 403 无权限页面。
- 云端数据加载门（DataGate）：首次加载显示 Loading，读取失败提供原因与重试按钮。

### 2. 用户与认证

- 账号数据来自 mockAPI `/users` 资源，支持登录、注册、退出登录。
- 用户名、昵称、邮箱、密码、确认密码、用户协议等表单校验。
- 登录状态持久化：默认写入 `localStorage`，取消“保持登录”后写入 `sessionStorage`。
- 使用 React Context API（`AuthContext`）集中管理当前用户、用户列表及加载状态。
- 个人资料编辑：昵称、头像、邮箱、简介、详细介绍、技能、兴趣、社交链接。
- 资料完整度统计与“我的文章 / 累计字数 / 覆盖分类 / 加入天数”统计。
- 历史 mockAPI 数据兼容：自动过滤缺少用户名/密码的 Faker 残留记录，并按 id 去重。

### 3. 文章管理

- 文章数据来自 mockAPI `/posts` 资源，字段包含标题、作者、日期、分类、标签、摘要、正文。
- 文章卡片列表、分类筛选、多标签筛选、关键词全文搜索、排序、分页（每页 6 篇）。
- 搜索会匹配标题、摘要、正文纯文本、分类、标签和作者信息。
- 文章详情页：Markdown 正文渲染为安全 HTML、作者信息、阅读时长、相关推荐、编辑 / 删除入口。
- 发布、编辑、删除文章，支持 1 个分类 + 1~5 个标签；摘要留空时自动截取正文。
- 权限控制：仅作者本人或管理员可编辑、删除文章；管理员可管理全部文章。
- 兼容云端旧文章：缺少分类时按标签/标题推断，缺少 `authorId` 时按作者用户名匹配，缺少 `updatedAt` 时回退发布时间。

### 4. 写作与富文本

- 基于 `contentEditable` 的自研富文本编辑器，不引入重量级第三方编辑器。
- 支持正文 / 标题 / 引用 / 代码块、加粗、斜体、下划线、删除线、有序 / 无序列表、链接、图片、分割线、撤销 / 重做、清除格式。
- 链接与图片插入弹窗，带 URL 校验与安全处理。
- 粘贴内容仅保留纯文本，避免带入外部样式与脚本。
- 实时预览、字数统计、预计阅读时间。
- 发布前与渲染前均使用 DOMPurify 白名单清洗 HTML。
- 正文在云端按 Markdown 保存：读写时通过 `marked` / `turndown` 与页面 HTML 双向转换。

### 5. 归档与数据可视化

- 文章按“年 → 月”分组时间线展示，可按年份筛选。
- 年度发文数量柱状图、分类分布环形图（Recharts）。
- 统计卡片：文章总数、累计字数、归档月份数、覆盖分类数。
- 每次增删改文章后，首页、归档、个人中心统计同步更新（Context 状态共享）。

### 6. 权限与路由

- React Router 7 路由管理与嵌套布局。
- `PrivateRoute` 保护 `/archive`、`/about`、`/write`、`/write/:id`。
- 未登录用户访问受保护页面时跳转登录页，登录成功后返回原访问页面。
- 管理员角色校验：普通用户访问 `/admin` 显示 403。
- 管理后台：用户列表、搜索、调整角色、角色互斥与“不能修改自己角色”保护、刷新云端数据。

### 7. 其它细节

- 除 `teacher` 演示账号外，注册的新用户默认是普通用户，不能在前端提权。
- 文章字数、预计阅读时长、日期格式化等工具函数统一封装。
- 仅生产环境注册 Service Worker，开发环境不缓存热更新资源。
- Service Worker 对 mockAPI 的 GET 请求做网络优先缓存，断网时可阅读已缓存数据。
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
| PWA | 已完成 | `manifest.webmanifest` + `sw.js`：可安装、首次访问即缓存构建产物与 mockAPI 用户/文章数据、SPA 路由离线回退、离线读 / 在线写 |
| 角色权限（扩展） | 已完成 | 管理员后台调整用户角色、403 页面、编辑 / 删除权限校验 |

---

## 三、演示账号

| 昵称 | 用户名 | 密码 | 角色 |
| --- | --- | --- | --- |
| teacher 老师 | `teacher` | `demo123456` | 管理员（无显式 role 时按用户名兜底） |

> 登录页提供演示账号按钮，点击即可自动填入。云端接口中可能还存在其他课程成员或测试账号，本页面不会主动列出它们的密码；如需体验普通用户，请在注册页自行创建账号。mockAPI 是公开接口，密码以明文保存，**仅用于课程演示**。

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
| Markdown 渲染 | marked | ^18.4.1 | 云端 Markdown → 页面 HTML |
| HTML → Markdown | turndown | ^7.2.5 | 富文本保存时转换为 Markdown |
| HTML 安全 | DOMPurify | ^3.5.1 | 富文本白名单清洗，防止 XSS |
| 代码检查 | Oxlint | ^1.97.0 | `npm run lint`，当前 0 error / 0 warning |
| 样式 | 原生 CSS + CSS 变量 | — | 主题、布局、组件与响应式，共 6 个样式文件 |

数据层：mockAPI 云端 REST 接口；登录会话与主题偏好保存在浏览器 `localStorage` / `sessionStorage`。

---

## 五、快速开始

### 环境要求

- Node.js `^20.19.0` 或 `>=22.12.0`（本项目在 Node 24.9.0 下开发验证）
- npm 10+（或 pnpm / yarn，命令对应调整即可）
- 可访问 mockAPI 的网络环境（页面必须联网读写数据）

### 安装与运行

```bash
# 1. 克隆仓库（或直接进入本地项目目录）
git clone https://github.com/kingkingcomeout-commits/my-blog-app.git
cd my-blog-app

# 2. 安装依赖
npm install

# 3. 启动开发服务器（默认 http://localhost:5173）
npm run dev

# 4. 生产构建（根路径部署，输出到 dist/）
npm run build

# 5. 本地预览生产构建（默认 http://localhost:4173）
npm run preview

# 6. GitHub Pages 专用构建（base=/my-blog-app/，自动生成 404.html 与 .nojekyll）
npm run build:pages

# 7. 构建并发布到 gh-pages 分支（需要本机 git 对 origin 有推送权限）
npm run deploy:pages

# 8. 代码检查
npm run lint
```

### API 地址配置

默认地址已写在 `src/api/blogApi.js` 中，与课程指南的项目一致。如需切换自己的 mockAPI 项目：

```bash
# 复制示例配置
cp .env.example .env

# 编辑 .env，末尾不要带斜杠
VITE_MOCK_API_BASE_URL=https://你的项目地址.mockapi.io
```

修改环境变量后需要重新执行 `npm run build` 或重启开发服务器。Service Worker 会自动缓存任意 `*.mockapi.io` 的 GET 数据，无需改源码。

### 构建与检查结果（本地验证记录）

- `npm run lint`：0 warnings，0 errors。
- `npm run build`：构建成功；产物 JS 约 1.8 MB（gzip 约 559 KB），CSS 约 46 KB（gzip 约 9 KB）。
- `npm run build:pages`：构建成功，资源前缀为 `/my-blog-app/`，生成 `dist/404.html` 与 `dist/.nojekyll`；`npm run deploy:pages` 会把构建产物发布到 `gh-pages` 分支，由 GitHub Pages 提供访问。
- 构建时 Vite 会给出“部分 chunk 超过 500 kB”的提示，这是 Ant Design / Recharts 体积导致的性能建议，不影响运行；后续可通过路由懒加载或手动分包优化。

---

## 六、项目结构

```text
my-blog-app/
├─ scripts/build-pages.mjs       # Pages 子路径构建脚本（404.html / .nojekyll）
├─ scripts/deploy-pages.mjs      # 把 dist/ 发布到 gh-pages 分支
├─ public/
│  ├─ avatars/                 # 6 个 SVG 演示头像
│  ├─ icons/                   # PWA 图标（192 / 512 / apple-touch-icon）
│  ├─ favicon.svg
│  ├─ manifest.webmanifest     # PWA 清单
│  ├─ sw.js                    # Service Worker（静态资源 + mockAPI GET 缓存）
│  └─ _redirects               # Netlify SPA 路由回退
├─ src/
│  ├─ api/
│  │  ├─ blogApi.js            # mockAPI fetch 封装与超时/错误处理
│  │  ├─ mockData.js           # 个人资料默认模板（不再有本地用户/文章种子）
│  │  ├─ authApi.js            # 云端用户规范化、登录、注册、资料更新、角色调整
│  │  └─ postApi.js            # 云端文章读取、Markdown/HTML 转换、增删改与权限校验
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
│  │  ├─ AuthContext.jsx       # 认证状态 Provider（异步加载用户）
│  │  ├─ PostContext.jsx       # 文章数据 Provider（异步加载文章）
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
│  ├─ styles/                  # 明暗主题、基础、布局、组件、页面、响应式
│  ├─ utils/
│  │  ├─ storage.js            # 会话/主题本地存储封装
│  │  ├─ permissions.js        # 角色与文章管理权限判断
│  │  ├─ format.js             # 日期、字数、摘要、阅读时长
│  │  ├─ sanitize.js           # DOMPurify 清洗与富文本判空
│  │  ├─ validators.js         # 用户名 / 密码 / 邮箱 / URL 正则
│  │  └─ constants.js          # 应用名、分类、标签、演示账号常量
│  ├─ App.jsx                  # Provider 组装、DataGate 与路由表
│  └─ main.jsx                 # 应用入口、样式引入、SW 注册
├─ .env.example                # mockAPI 地址配置示例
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

未登录访问受保护页面时，`PrivateRoute` 会跳转到 `/auth`，并通过 `location.state.from` 记录原地址；登录成功后自动返回。角色不足（例如普通用户访问 `/admin`）会显示 403 无权限页面。初始用户/文章加载完成前由 `DataGate` 显示 Loading，避免刷新时把已登录用户误跳到登录页。

---

## 八、mockAPI 数据层

### 数据流

```text
页面组件
   │  调用
   ▼
Context（AuthContext / PostContext / ThemeContext）
   │  异步调用
   ▼
业务 API 层（authApi.js / postApi.js）
   │  fetch 封装、字段规范化、权限校验
   ▼
blogApi.js（request / timeout / error）
   │  HTTP
   ▼
mockAPI 云端 REST 接口
   ├─ /users
   └─ /posts
```

浏览器本地只保存两类状态：登录会话（`my_blog_session_v1`）与主题偏好（`my_blog_theme_v1`）。用户与文章以云端为唯一数据源。

### mockAPI 资源与字段

| 资源 | 云端字段 | 本项目规范化后 |
| --- | --- | --- |
| `/posts` | `id`、`title`、`author`、`date`、`tags[]`、`summary`、`content`（Markdown）；可扩展 `category`、`authorId`、`updatedAt` | 补齐分类、作者 id、更新时间；`content` 转成安全 HTML 供页面渲染 |
| `/users` | `id`、`username`、`password`、`aboutInfo{}`；可扩展 `role`、`joinedAt` 及平铺资料字段 | 展平 `aboutInfo`，补齐默认头像/昵称，默认角色 `user`，`teacher` 无显式角色时视为管理员 |

接口行为：

- 所有请求经过 `blogApi.js`：15 秒超时、检查 `response.ok`、统一错误提示。
- 文章写入时 HTML → Markdown；读取时 Markdown → HTML，并用 DOMPurify 清洗。
- 编辑/删除文章会先读取云端原记录，再在 API 层校验“作者本人或管理员”。
- 编辑个人资料与修改角色会合并完整云端记录后 PUT，避免 `password`、`createdAt` 等字段丢失。
- 管理后台的“刷新云端数据”按钮会同时重新拉取用户和文章。

### 本地存储键

| 键名 | 存储位置 | 内容 |
| --- | --- | --- |
| `my_blog_session_v1` | localStorage 或 sessionStorage | 当前登录会话（`userId`、`loginAt`） |
| `my_blog_theme_v1` | localStorage | 主题模式（`light` / `dark`） |

> 管理后台不再提供“恢复演示数据”（那会清空云端共享数据）；如需重新加载最新数据，点击“刷新云端数据”。

---

## 九、部署指南

本项目是纯静态 SPA，构建产物在 `dist/`，可部署到任意静态托管平台。由于使用 `BrowserRouter`，需要配置“所有路径回退到 `index.html`”。接口请求直接访问 mockAPI，无需额外后端服务；但部署站点必须能够访问互联网。

当前课程版本已部署到 **GitHub Pages**：

- 在线博客：**https://kingkingcomeout-commits.github.io/my-blog-app/**
- 部署方式：仓库 Settings → Pages 的 Source 选择 “Deploy from a branch”，分支 `gh-pages`、目录 `/`（根目录）。本地执行 `npm run deploy:pages`，脚本会先以 `--base=/my-blog-app/` 构建，再创建一个独立的临时仓库把 `dist/` 推到 `gh-pages` 分支。
- 子路径适配：`scripts/build-pages.mjs` 以 `--base=/my-blog-app/` 构建；`BrowserRouter` 使用 `import.meta.env.BASE_URL` 作为 `basename`；运行时代码中的本地头像路径统一通过 `src/utils/assets.js` 解析；`public/sw.js` 根据 Service Worker scope 计算预缓存与离线回退路径；`dist/404.html` 保证深链接刷新可用。
- 更新流程：修改代码后先 `git push origin main` 提交源码，再执行 `npm run deploy:pages` 更新站点；若更换了仓库名或部署路径，需要同步修改 `scripts/build-pages.mjs` 中的 `--base` 与 `src/utils/assets.js` 的用法。

### Vercel

1. 将仓库推送到 GitHub / Gitee 后，在 Vercel 中 Import Project。
2. Framework Preset 选择 Vite；Build Command 为 `npm run build`，Output Directory 为 `dist`。
3. 如更换了 mockAPI 项目，在 Environment Variables 中设置 `VITE_MOCK_API_BASE_URL`。
4. 项目已包含 `vercel.json`，会自动把其它路径重写到 `/index.html`。
5. 部署完成后，把访问地址填入报告 4.1 节与 README 的在线博客位置。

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
- PWA 依赖 HTTPS 或 localhost；Service Worker 仅在 `npm run build` 后的生产环境注册，开发环境不会注册。部署到 GitHub Pages 时请使用 `npm run build:pages`，否则子路径下的资源与路由会不正确。
- Service Worker 安装时会从 `index.html` 解析并预缓存当前构建的 JS/CSS，首次访问完成后还会主动缓存当前用户与文章列表，因此第一次打开后断网刷新也能阅读；后续的 GET 响应继续走网络优先缓存。**离线只能读取缓存数据，发布 / 编辑 / 删除 / 登录 / 注册等写操作必须联网**。
- 发布新版本时请修改 `public/sw.js` 顶部的 `CACHE_VERSION`（如 `moji-blog-v3`），以便旧缓存被清理，用户能拿到新资源。

---

## 十、已知限制与后续改进

1. mockAPI 是公开接口，任何人都可能读写或删除其中的数据；本项目的前端权限校验不能替代真实后端鉴权，密码明文保存仅用于课程演示。
2. 云端初始数据包含 mockAPI 自动生成的 Faker 记录与部分不规范数据；本项目会过滤缺少用户名/密码的用户，并按 id 去重，但无法清理不属于本站点的历史测试文章。
3. 用户头像可能使用外部链接，如果第三方图片地址失效，头像会显示为默认占位；正式环境应使用对象存储或本地头像。
4. 富文本编辑器基于 `document.execCommand`，现代浏览器可用但属于已废弃 API；生产项目可替换为 TipTap、Lexical、Quill 等。
5. 生产包体积较大，后续可引入路由级懒加载、`manualChunks` 拆分 Ant Design / Recharts，降低首屏体积。
6. 当前仅支持单级角色（管理员 / 普通用户）；可进一步扩展成细粒度权限或文章审核流程。
7. 图片插入使用 URL 方式，未包含本地图片上传与对象存储；真实项目应接入后端上传接口。
8. 若 API 地址更换为自己的 mockAPI 项目，需要同步准备对应资源结构；旧文章的字段兼容由本项目 API 层负责。

---

## 十一、课程设计信息

- 课程名称：软件开发基础课程设计
- 课设题目：博客系统的设计与开发
- 源码仓库：https://github.com/kingkingcomeout-commits/my-blog-app
- 数据服务：课程指南提供的 mockAPI 云端项目（地址见 `.env.example`）
- 在线博客：https://kingkingcomeout-commits.github.io/my-blog-app/

> 详细的课程设计报告、任务书与答辩记录表随课程提交材料提交；提交用的源码压缩包按“学号-姓名-react课程设计”格式命名。
