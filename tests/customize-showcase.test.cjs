const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const productDir = path.join(__dirname, '../product');
const html = fs.readFileSync(path.join(productDir, 'index.html'), 'utf8');
assert.doesNotMatch(html, /download-checks|app-capture|data-showcase-try/);
assert.doesNotMatch(html, /<section[^>]+id="updates"|class="updates-history"|class="milestone-update"/);
assert.ok(html.includes('href="../updates/" target="_blank" rel="noopener">更新日志'));
const arm64 = [...html.matchAll(/data-download-arch="arm64"[^>]*href="([^"]+)"/g)];
assert.equal(arm64.length, 3);
const githubArm64 = arm64.filter(m => m[1].startsWith('https://github.com/'));
assert.equal(githubArm64.length, 3);
assert.ok(githubArm64.every(m => /\/v1\.0\.5\/Qiuqiu-1\.0\.5-macOS-arm64\.dmg$/.test(m[1])));
assert.match(html, /<dt>官网版<\/dt><dd>1\.0\.5<\/dd>/);
assert.ok(html.includes('<dt>官网版发布日期</dt><dd>2026-12-04</dd>'));
assert.match(html, /直接选择本机 Codex 自定义宠物/);
assert.match(html, /9 类动作/);
assert.match(html, /保存后应用到桌面，并同步聊天头像/);
assert.doesNotMatch(html, /<iframe\b|<video\b/);
for (const type of ['notes','quota','chat']) assert.ok(html.includes(`data-product-native="${type}"`));
assert.ok(html.includes('data-native-customize'));
assert.ok(html.includes('data-native-appearance'));
assert.ok(html.includes('data-daily-demo="hydration"'));
for (const title of ['calendar-title','hydration-title']) assert.ok(html.includes(`id="${title}"`));
const home = fs.readFileSync(path.join(productDir, '../index.html'), 'utf8');
const homeDownloads = [...home.matchAll(/href="(https:\/\/github\.com\/dreamcall520\/emotion-ball-desktop-pet\/releases\/download\/[^\"]+)"/g)];
assert.equal(homeDownloads.length, 5);
assert.ok(homeDownloads.every(m => /\/v1\.0\.5\/Qiuqiu-1\.0\.5-macOS-(?:arm64|x64)\.dmg$/.test(m[1])));
assert.match(home, /1\.0\.5 · Apple 芯片/);
assert.match(html, /v1\.0\.5\/Qiuqiu-1\.0\.5-macOS-x64\.dmg/);
assert.doesNotMatch(home + html, /探索版|v0\.4\.16\/Qiuqiu/);
assert.match(html, /正式 DMG 已通过 Apple 公证/);
assert.match(html, /<strong>打开「球球桌宠」<\/strong>/);
assert.match(html, /下载并打开 DMG/);
assert.match(html, /双击挂载磁盘镜像/);
assert.doesNotMatch(html + home, /-share\.zip|下载 ZIP/);
assert.doesNotMatch(html, /class="install-list"|codex-pet-row|可操作演示 ·/);
assert.match(html, /assets\/qiuqiu-installer-1\.0\.5\.png/);
assert.doesNotMatch(html, /幻彩云|圆角方|尚不包含此功能/);
for (const ref of html.matchAll(/(?:src|href)="([^"#][^"]+)"/g)) {
  const file = ref[1].split(/[?#]/)[0];
  if (!/^https?:/.test(file)) assert.ok(fs.existsSync(path.join(productDir, file)), `missing ${file}`);
}
console.log('Functionality page: retained demos, moved history, release downloads and local resources passed');

for (const page of [html,home]) {
  assert.doesNotMatch(page,/share\.weiyun\.com\/Sl1kBZju/);
  assert.match(page,/analytics\.js\?v=20261203-seo/);
}
assert.match(html,/Intel 芯片版/);
assert.doesNotMatch(html,/构建候选|尚未在真实 Intel Mac 上验收|尚待实机验收|检查未通过|检查超时/);

// Primary actions download the official DMG; App Store remains a secondary route.
for (const page of [html, home]) {
  const primary = [...page.matchAll(/<a[^>]*class="[^"]*(?:button-primary|download-button)[^"]*"[^>]*data-download-arch="arm64"[^>]*href="([^"]+)"[^>]*>/g)];
  assert.equal(primary.length, page === html ? 3 : 1);
  assert.ok(primary.every(m => m[1] === 'https://github.com/dreamcall520/emotion-ball-desktop-pet/releases/download/v1.0.5/Qiuqiu-1.0.5-macOS-arm64.dmg' && !m[0].includes('target="_blank"')));
  const stores = [...page.matchAll(/<a[^>]*data-store-position="[^"]+"[^>]*href="([^"]+)"[^>]*>/g)];
  assert.equal(stores.length, 3);
  assert.ok(stores.every(m => m[1] === 'https://apps.apple.com/cn/app/%E7%90%83%E7%90%83%E6%A1%8C%E5%AE%A0/id6829348954?mt=12'));
  assert.match(page, /安装指南/);
  assert.doesNotMatch(page, /自动加速|免登录下载|不限速/);
}

// Official DMG links produce native downloads.
for (const page of [home, html]) {
  const fallback = [...page.matchAll(/<a[^>]*href="https:\/\/github\.com\/dreamcall520\/emotion-ball-desktop-pet\/releases\/download\/[^" ]+arm64\.dmg"[^>]*>[\s\S]*?<\/a>/g)];
  assert.equal(fallback.length, 3);
  assert.ok(fallback.every(m => !m[0].includes('target="_blank"') && !m[0].includes('↗')));
  assert.doesNotMatch(page, /<span>[^<]*微云分享页/);
}

const install = html.match(/<section class="install-section[\s\S]*?<\/section>/)[0];
assert.doesNotMatch(install, /<details|Intel 旧版安装说明|Windows 试用版安装|常用功能入口/);
assert.doesNotMatch(html + home, /share\.weiyun\.com\/6WH6LkRl|Mac App Store 优先/);
assert.match(home, /<a class="download-button[^>]+>[\s\S]*?下载 macOS 版<\/a>/);
assert.match(home, /class="other-download" data-store-position="hero"/);
