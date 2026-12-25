import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { desktopScreens } from './screens-desktop.mjs';
import { mobileScreens } from './screens-mobile.mjs';
import { adminScreens } from './screens-admin.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const genDir = path.join(__dirname, 'generated');
const pngLight = path.join(__dirname, 'png', 'light');
const pngDark = path.join(__dirname, 'png', 'dark');
const pngSheets = path.join(__dirname, 'png', 'sheets');
for (const d of [genDir, pngLight, pngDark, pngSheets]) fs.mkdirSync(d, { recursive: true });

const all = [
  ...desktopScreens.map((s) => ({ ...s, group: 'desktop', viewport: { width: 1440, height: 900 } })),
  ...mobileScreens.map((s) => ({ ...s, group: 'mobile', viewport: { width: 430, height: 900 } })),
  ...adminScreens.map((s) => ({ ...s, group: 'admin', viewport: { width: 1440, height: 900 } })),
];

// Write standalone HTML files
for (const s of all) {
  fs.writeFileSync(path.join(genDir, `${s.id}.html`), s.html, 'utf8');
}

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
        const pick = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          return {
            clientWidth: el.clientWidth,
            scrollWidth: el.scrollWidth,
            clientHeight: el.clientHeight,
            scrollHeight: el.scrollHeight,
            overflowX: el.scrollWidth > el.clientWidth + 2,
            overflowY: el.scrollHeight > el.clientHeight + 2,
          };
        };
        const overflow = [];
        for (const el of document.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          if (r.right > window.innerWidth + 2 || r.left < -2) {
            overflow.push({ tag: el.tagName, cls: String(el.className).slice(0, 60), left: Math.round(r.left), right: Math.round(r.right) });
          }
        }
        return {
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight,
          docScrollWidth: document.documentElement.scrollWidth,
          docScrollHeight: document.documentElement.scrollHeight,
          content: pick('.content'),
          adminContent: pick('.admin-content'),
          phoneBody: pick('.phone .body'),
          horizontalOverflowCount: overflow.length,
          sampleOverflow: overflow.slice(0, 5),
        };
      });
      checks.push({ id: s.id, group: s.group, theme, metrics });
    }
  }
  await page.close();
  console.log('captured', s.id);
}

// Contact sheets
const sheetHtml = (title, items, cols, cardW, imgH, dark = false) => {
  const rows = Math.ceil(items.length / cols);
  const gap = 18;
  const pad = 26;
  const w = pad * 2 + cols * cardW + (cols - 1) * gap;
  const cellH = 30 + imgH + 22;
  const h = 76 + rows * cellH + (rows - 1) * gap + pad;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%}
    body{font-family:"Segoe UI","Microsoft YaHei",sans-serif;background:${dark ? '#0f1114' : '#eef0f3'};color:${dark ? '#e8eaed' : '#111827'};padding:${pad}px}
    .head{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:18px}
    h1{margin:0;font-size:25px;letter-spacing:-.02em}.sub{font-size:12px;opacity:.6;margin-top:5px}
    .badge{border:1px solid ${dark ? 'rgba(255,255,255,.16)' : '#d1d5db'};border-radius:999px;padding:7px 12px;font-size:11px;opacity:.75;background:${dark ? 'rgba(255,255,255,.05)' : '#fff'}}
    .grid{display:grid;grid-template-columns:repeat(${cols},${cardW}px);gap:${gap}px}
    .item{background:${dark ? '#171a1f' : '#fff'};border:1px solid ${dark ? 'rgba(255,255,255,.1)' : '#dfe3e8'};border-radius:13px;padding:10px;box-shadow:0 6px 18px rgba(15,23,42,.06)}
    .label{display:flex;align-items:center;justify-content:space-between;font-size:11.5px;font-weight:600;padding:2px 2px 8px;color:${dark ? '#dfe3e8' : '#374151'}}
    .label span{font-weight:500;opacity:.55;font-size:10px}
    img{display:block;width:100%;height:${imgH}px;object-fit:cover;object-position:top center;border-radius:8px;border:1px solid ${dark ? 'rgba(255,255,255,.1)' : '#e5e7eb'}}
  </style></head><body>
    <div class="head"><div><h1>${title}</h1><div class="sub">Quin Work v4.0 · 企业级智能体平台 UI / UX 设计稿</div></div><div class="badge">${dark ? 'Dark theme' : 'Light theme'} · ${items.length} screens</div></div>
    <div class="grid">${items.map((it) => `<div class="item"><div class="label">${it.title}<span>${it.id}</span></div><img src="${pathToFileURL(it.path).href}"></div>`).join('')}</div>
  </body></html>`;
  return { html, width: w, height: h };
};

const sheets = [
  {
    file: 'sheet-desktop.png',
    spec: sheetHtml('桌面端工作台 · 8 个核心界面', desktopScreens.map((s) => ({ id: s.id, title: s.title.replace('桌面端 · ', ''), path: path.join(pngLight, `${s.id}.png`) })), 4, 456, 285),
  },
  {
    file: 'sheet-admin.png',
    spec: sheetHtml('企业管理后台 · 8 个治理界面', adminScreens.map((s) => ({ id: s.id, title: s.title.replace('管理后台 · ', ''), path: path.join(pngLight, `${s.id}.png`) })), 4, 456, 285),
  },
  {
    file: 'sheet-mobile.png',
    spec: sheetHtml('原生移动端 · 4 个核心界面', mobileScreens.map((s) => ({ id: s.id, title: s.title.replace('原生移动端 · ', ''), path: path.join(pngLight, `${s.id}.png`) })), 4, 320, 668),
  },
  {
    file: 'sheet-dark.png',
    spec: sheetHtml('关键界面 · 暗色主题', [
      { id: 'd01-home', title: '桌面端 · 首页指挥中心', path: path.join(pngDark, 'd01-home-dark.png') },
      { id: 'd02-session', title: '桌面端 · 任务会话', path: path.join(pngDark, 'd02-session-dark.png') },
      { id: 'd03-research', title: '桌面端 · 深度研究', path: path.join(pngDark, 'd03-research-dark.png') },
      { id: 'a01-overview', title: '管理后台 · 总览', path: path.join(pngDark, 'a01-overview-dark.png') },
    ], 4, 456, 285, true),
  },
];

for (const { file, spec } of sheets) {
  const sheetPath = path.join(genDir, file.replace('.png', '.html'));
  fs.writeFileSync(sheetPath, spec.html, 'utf8');
  const page = await browser.newPage({ viewport: { width: spec.width, height: spec.height }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(sheetPath).href, { waitUntil: 'load' });
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(pngSheets, file) });
  await page.close();
  console.log('sheet', file, `${spec.width}x${spec.height}`);
}

// Index gallery
const indexHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>Quin Work v4.0 UI 设计总览</title><style>
body{margin:0;padding:36px;font-family:"Segoe UI","Microsoft YaHei",sans-serif;background:#f4f5f7;color:#171717}
h1{font-size:28px;margin:0 0 6px;letter-spacing:-.02em}.sub{font-size:13px;color:#666;margin-bottom:24px}
h2{font-size:18px;margin:32px 0 12px}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.card{background:#fff;border:1px solid #e2e5e9;border-radius:12px;padding:10px;box-shadow:0 4px 14px rgba(15,23,42,.04)}
.card b{display:block;font-size:12px;margin-bottom:8px}.card img{width:100%;display:block;border-radius:7px;border:1px solid #e5e7eb}
a{color:inherit;text-decoration:none}.links{font-size:11px;color:#6b7280;margin-top:8px;display:flex;gap:10px}.links a{text-decoration:underline}
</style></head><body><h1>Quin Work v4.0 · 企业级智能体平台 UI 设计总览</h1><div class="sub">桌面端工作台 / 原生移动端 / 企业管理后台 · 浅色与暗色主题</div>
${[['桌面端工作台', desktopScreens], ['原生移动端', mobileScreens], ['企业管理后台', adminScreens]].map(([title, items]) => `<h2>${title}</h2><div class="grid">${items.map((s) => `<div class="card"><b>${s.title}</b><a href="generated/${s.id}.html" target="_blank"><img src="png/light/${s.id}.png"></a><div class="links"><a href="generated/${s.id}.html?theme=light" target="_blank">浅色 HTML</a><a href="generated/${s.id}.html?theme=dark" target="_blank">暗色 HTML</a></div></div>`).join('')}</div>`).join('')}
</body></html>`;
fs.writeFileSync(path.join(__dirname, 'index.html'), indexHtml, 'utf8');

await browser.close();

const report = { createdAt: new Date().toISOString(), counts: { total: all.length, desktop: desktopScreens.length, mobile: mobileScreens.length, admin: adminScreens.length }, checks };
fs.writeFileSync(path.join(__dirname, 'layout-report.json'), JSON.stringify(report, null, 2), 'utf8');
const issues = checks.filter((c) => c.metrics.docScrollWidth > c.metrics.innerWidth + 2 || c.metrics.horizontalOverflowCount > 0 || (c.metrics.content && c.metrics.content.overflowY) || (c.metrics.adminContent && c.metrics.adminContent.overflowY) || (c.metrics.phoneBody && c.metrics.phoneBody.overflowY));
console.log('layout issues:', issues.map((i) => `${i.id}: docW=${i.metrics.docScrollWidth}/${i.metrics.innerWidth}, overflowX=${i.metrics.horizontalOverflowCount}, contentY=${JSON.stringify(i.metrics.content || i.metrics.adminContent || i.metrics.phoneBody)}`).join('\n') || 'none');