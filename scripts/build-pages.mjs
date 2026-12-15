/**
 * GitHub Pages 专用构建脚本
 * ---------------------------------------------------------------------------
 * Pages 的项目站点地址为 https://<owner>.github.io/<repo>/，因此构建时需要：
 *   1. 使用 --base=/my-blog-app/，让 Vite 改写 HTML/CSS/JS 中的资源路径；
 *   2. 把 index.html 复制为 404.html，使 BrowserRouter 深链接（如 /post/1）
 *      在 GitHub Pages 上刷新时仍能回到单页应用；
 *   3. 写入 .nojekyll，避免 Pages 的 Jekyll 处理忽略以下划线开头的文件。
 *
 * 该脚本只负责构建；真正的发布会由 scripts/deploy-pages.mjs 把 dist/ 推到 gh-pages 分支。
 */
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  readdirSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * 递归删除目录。
 * 在 Windows + Node 24 下，fs.rmSync 对路径中含中文的目录可能静默失败，
 * 导致历史构建的旧 JS/CSS 残留在 dist 中；这里改用手动逐文件删除。
 */
function removeDirectory(target) {
  if (!existsSync(target)) return;
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    const child = join(target, entry.name);
    if (entry.isDirectory()) removeDirectory(child);
    else unlinkSync(child);
  }
  rmdirSync(target);
}

const viteBin = resolve('node_modules/vite/bin/vite.js');

// 先清空 dist，避免历史构建的旧 JS/CSS 残留（旧资源可能被直接访问，且不应混入新站点）
removeDirectory(resolve('dist'));

const result = spawnSync(process.execPath, [viteBin, 'build', '--base=/my-blog-app/'], {
  stdio: 'inherit',
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

copyFileSync(resolve('dist/index.html'), resolve('dist/404.html'));
writeFileSync(resolve('dist/.nojekyll'), '');
console.log('GitHub Pages 构建完成：base=/my-blog-app/，已生成 dist/404.html 与 dist/.nojekyll');
