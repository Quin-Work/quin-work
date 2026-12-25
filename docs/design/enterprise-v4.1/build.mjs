import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { desktopScreens } from './screens-desktop.mjs';
import { adminScreens } from './screens-admin.mjs';
import { mobileScreens } from './screens-mobile.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const genDir = path.join(__dirname, 'generated');
const pngLight = path.join(__dirname, 'png', 'light');
const pngDark = path.join(__dirname, 'png', 'dark');
const pngSheets = path.join(__dirname, 'png', 'sheets');
for (const d of [genDir, pngLight, pngDark, pngSheets]) fs.mkdirSync(d, { recursive: true });

const all = [...desktopScreens, ...adminScreens, ...mobileScreens];
for (const s of all) fs.writeFileSync(path.join(genDir, `${s.id}.html`), s.html, 'utf8');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  args: ['--allow-file-access-from-files', '--disable-dev-shm-usage'],
});

const checks = [];
for (const s of all) {
  const page = await browser.newPage({ viewport: s.viewport, deviceScaleFactor: 1 });
  for (const theme of ['light', 'dark']) {
    await page.goto(`${pathToFileURL(path.join(genDir, `${s.id}.html`)).href}?theme=${theme}`, { waitUntil: 'load' });
    await page.waitForTimeout(60);
    const outFile = path.join(theme === 'light' ? pngLight : pngDark, `${s.id}${theme === 'dark' ? '-dark' : ''}.png`);
    await page.screenshot({ path: outFile });
    if (theme === 'light') {
      const metrics = await page.evaluate(() => {
        const boxes = {};
        for (const sel of ['.tl-inner', '.timeline', '.a-detail-body', '.a-grid', '.m-content', '.sp-body']) {
          const el = document.querySelector(sel);
          if (el) boxes[sel] = { ch: el.clientHeight, sh: el.scrollHeight, cw: el.clientWidth, sw: el.scrollWidth };
        }
        let overflowX = 0;
        for (const el of document.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) overflowX++;
        }
        return { innerWidth: window.innerWidth, innerHeight: window.innerHeight, docW: document.documentElement.scrollWidth, docH: document.documentElement.scrollHeight, overflowX, boxes };
      });
      checks.push({ id: s.id, ...metrics });
    }
  }
  await page.close();
  console.log('captured', s.id);
}

// Comparison sheets
async function makeSheet({ file, title, items, cols, width, height, dark = false, imageW, imageH = 560 }) {
  const pad = 28;
  const gap = 20;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%}
    body{font-family:"Segoe UI","Microsoft YaHei",sans-serif;background:${dark ? '#111' : '#eef0f3'};color:${dark ? '#e8e8e8' : '#171717'};padding:${pad}px}
    .head{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:16px}
    h1{margin:0;font-size:22px;font-weight:600;letter-spacing:-.02em}.sub{font-size:12px;color:${dark ? '#999' : '#666'};margin-top:4px}
    .badge{border:1px solid ${dark ? '#333' : '#d5d9df'};border-radius:4px;padding:6px 10px;font-size:11px;color:${dark ? '#aaa' : '#555'};background:${dark ? '#191919' : '#fff'}}
    .grid{display:grid;grid-template-columns:repeat(${cols},${imageW}px);gap:${gap}px}
    .card{background:${dark ? '#1b1b1b' : '#fff'};border:1px solid ${dark ? '#303030' : '#dfe3e8'};border-radius:6px;padding:9px}
    .lab{display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:600;padding:1px 2px 8px;color:${dark ? '#ddd' : '#333'}.lab span{font-weight:400;color:${dark ? '#888' : '#888'}}
    img{display:block;width:100%;height:${imageH}px;object-fit:cover;object-position:top left;border-radius:4px;border:1px solid ${dark ? '#333' : '#e5e7eb'}}
  </style></head><body><div class="head"><div><h1>${title}</h1><div class="sub">Quin Work v4.1 · 按现有 Quin Work 设计语言修订</div></div><div class="badge">${dark ? 'Dark' : 'Light'} / 实际界面比例</div></div><div class="grid">${items.map(it => `<div class="card"><div class="lab">${it.title}<span>${it.theme === 'dark' ? '暗色' : '浅色'}</span></div><img src="${pathToFileURL(it.path).href}"></div>`).join('')}</div></body></html>`;
  const htmlPath = path.join(genDir, file.replace('.png', '.html'));
  fs.writeFileSync(htmlPath, html, 'utf8');
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  await page.waitForTimeout(80);
  await page.screenshot({ path: path.join(pngSheets, file) });
  await page.close();
  console.log('sheet', file);
}

await makeSheet({
  file: 'sheet-desktop.png', title: '桌面端 · 现有 Quin Work 工作台增强', cols: 2, width: 1900, height: 650, imageW: 912, imageH: 560,
  items: [
    { title: '浅色主题', theme: 'light', path: path.join(pngLight, 'desktop-workbench.png') },
    { title: '暗色主题', theme: 'dark', path: path.join(pngDark, 'desktop-workbench-dark.png') },
  ],
});
await makeSheet({
  file: 'sheet-admin.png', title: '企业管理后台 · 成员与权限', cols: 2, width: 1900, height: 650, imageW: 912, imageH: 560,
  items: [
    { title: '浅色主题', theme: 'light', path: path.join(pngLight, 'admin-console.png') },
    { title: '暗色主题', theme: 'dark', path: path.join(pngDark, 'admin-console-dark.png') },
  ],
});
await makeSheet({
  file: 'sheet-mobile.png', title: '原生移动端 · 任务 / 执行 / 审批', cols: 3, width: 1300, height: 700, imageW: 385, imageH: 590,
  items: [
    { title: '任务（浅色）', theme: 'light', path: path.join(pngLight, 'mobile-tasks.png') },
    { title: '任务执行（浅色）', theme: 'light', path: path.join(pngLight, 'mobile-run.png') },
    { title: '审批详情（浅色）', theme: 'light', path: path.join(pngLight, 'mobile-approval.png') },
  ],
});

// Review index
const surfaces = [
  ['桌面端工作台（基于现有 Quin Work 综合加强）', [
    ['desktop-workbench', '浅色', 'png/light/desktop-workbench.png'],
    ['desktop-workbench-dark', '暗色', 'png/dark/desktop-workbench-dark.png'],
  ]],
  ['企业管理后台（统一后台，单屏）', [
    ['admin-console', '浅色', 'png/light/admin-console.png'],
    ['admin-console-dark', '暗色', 'png/dark/admin-console-dark.png'],
  ]],
  ['原生移动端（iOS / Android / HarmonyOS 共用规范）', [
    ['mobile-tasks', '任务 · 浅色', 'png/light/mobile-tasks.png'],
    ['mobile-run', '执行 · 浅色', 'png/light/mobile-run.png'],
    ['mobile-approval', '审批 · 浅色', 'png/light/mobile-approval.png'],
    ['mobile-tasks-dark', '任务 · 暗色', 'png/dark/mobile-tasks-dark.png'],
    ['mobile-run-dark', '执行 · 暗色', 'png/dark/mobile-run-dark.png'],
    ['mobile-approval-dark', '审批 · 暗色', 'png/dark/mobile-approval-dark.png'],
  ]],
];
const reviewHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>Quin Work v4.1 UI 修订预览</title><style>
body{margin:0;padding:28px 32px 60px;font-family:"Segoe UI","Microsoft YaHei",sans-serif;background:#f4f5f6;color:#1f2329}
h1{font-size:22px;margin:0 0 4px;font-weight:650}.sub{font-size:13px;color:#646a73;margin-bottom:22px}
h2{font-size:15px;margin:28px 0 10px;font-weight:600}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:14px}
.card{background:#fff;border:1px solid #dfe3e8;border-radius:6px;padding:9px}.card .l{font-size:12px;font-weight:600;margin-bottom:7px;display:flex;justify-content:space-between}.card .l span{font-weight:400;color:#8f959e}
img{display:block;width:100%;border-radius:3px;border:1px solid #e5e7eb}.mobile-grid{grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}
a{color:inherit;text-decoration:none}.links{display:flex;gap:10px;font-size:11px;color:#646a73;margin-top:7px}.links a{text-decoration:underline}
</style></head><body><h1>Quin Work v4.1 · UI 修订预览</h1><div class="sub">按现有 Quin Work 设计语言修订；桌面端为现有工作台增强，不重新设计；管理后台仅保留一个统一控制台；原生移动端为 3 个核心页。</div>
${surfaces.map(([title, items]) => `<h2>${title}</h2><div class="grid ${title.includes('移动端') ? 'mobile-grid' : ''}">${items.map(([id, label, src]) => `<div class="card"><div class="l">${label}<span>${id}</span></div><a href="generated/${id.replace('-dark','')}.html${id.endsWith('-dark') ? '?theme=dark' : ''}" target="_blank"><img src="${src}"></a><div class="links"><a href="generated/${id.replace('-dark','')}.html${id.endsWith('-dark') ? '?theme=dark' : ''}" target="_blank">打开可交互 HTML</a><a href="${src}" target="_blank">原图</a></div></div>`).join('')}</div>`).join('')}
</body></html>`;
fs.writeFileSync(path.join(__dirname, 'review.html'), reviewHtml, 'utf8');
await browser.close();
fs.writeFileSync(path.join(__dirname, 'layout-report.json'), JSON.stringify({ checks }, null, 2), 'utf8');
const problems = checks.filter(c => c.overflowX > 0 || c.docW > c.innerWidth + 1 || Object.entries(c.boxes).some(([k, b]) => (k === '.tl-inner' || k === '.a-detail-body') && b.sh > b.ch + 2));
console.log('layout problems:', problems.length ? JSON.stringify(problems, null, 2) : 'none');
console.log('checks:', JSON.stringify(checks.map(c => ({ id: c.id, boxes: c.boxes })), null, 2));