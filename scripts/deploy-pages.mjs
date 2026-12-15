/**
 * 将 dist/ 发布到 GitHub Pages 的 gh-pages 分支
 * ---------------------------------------------------------------------------
 * 说明：
 *   - Pages 站点为项目站点，地址是 https://<owner>.github.io/<repo>/
 *   - 仓库 Settings → Pages 的 Source 需选 “Deploy from a branch”，分支 gh-pages，目录 /（root）
 *   - 本脚本只发布构建产物，不包含源码历史；每次发布会在临时目录生成一个独立的 gh-pages 提交并强制推送
 *   - 先执行 `npm run build:pages`（或直接执行 `npm run deploy:pages` 完成构建+发布）
 *
 * 依赖本地 git 身份与对 origin 的推送权限；GitHub 认证沿用本机现有凭据。
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

function runGit(args, options = {}) {
  const result = spawnSync('git', args, { stdio: 'inherit', ...options });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function readGit(args, fallback = '') {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  return result.status === 0 ? result.stdout.trim() : fallback;
}

/**
 * 递归复制目录内容（逐文件复制）。
 * 这里不用 fs.cpSync：在 Windows + Node 24 环境下 cpSync 会触发 0xC0000409 崩溃。
 */
function copyDirectory(source, target) {
  mkdirSync(target, { recursive: true });
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const from = join(source, entry.name);
    const to = join(target, entry.name);
    if (entry.isDirectory()) copyDirectory(from, to);
    else copyFileSync(from, to);
  }
}

const distDir = resolve('dist');
if (!existsSync(join(distDir, 'index.html'))) {
  console.error('未找到 dist/index.html，请先执行 npm run build:pages');
  process.exit(1);
}

const remote = readGit(['remote', 'get-url', 'origin']);
if (!remote) {
  console.error('当前仓库未配置 origin 远程地址');
  process.exit(1);
}

const authorName = readGit(['config', '--get', 'user.name'], 'github-pages');
const authorEmail = readGit(['config', '--get', 'user.email'], 'github-pages@users.noreply.github.com');
const sslBackend = readGit(['config', '--get', 'http.sslBackend']);
const pushArgs = [
  ...(sslBackend ? ['-c', `http.sslBackend=${sslBackend}`] : []),
  'push',
  '--force',
  'origin',
  'gh-pages',
];

const tempDir = mkdtempSync(join(tmpdir(), 'moji-blog-gh-pages-'));
try {
  copyDirectory(distDir, tempDir);
  runGit(['init', '-b', 'gh-pages'], { cwd: tempDir });
  runGit(['add', '-A'], { cwd: tempDir });
  runGit(['commit', '-m', `deploy: ${new Date().toISOString()}`], {
    cwd: tempDir,
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: authorName,
      GIT_AUTHOR_EMAIL: authorEmail,
      GIT_COMMITTER_NAME: authorName,
      GIT_COMMITTER_EMAIL: authorEmail,
    },
  });
  runGit(['remote', 'add', 'origin', remote], { cwd: tempDir });
  runGit(pushArgs, { cwd: tempDir });
  console.log('已发布到 gh-pages 分支');
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
