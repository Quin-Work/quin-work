import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const LOGO = fs.readFileSync(path.join(__dirname, 'logo-data.txt'), 'utf8').trim();

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 9 9 0 0 1-3.8-.8L3 21l1.8-5a8.3 8.3 0 0 1-.8-3.7A8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5Z"/><path d="M8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
  bookOpen: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2Z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7Z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  sparkles: '<path d="m12 3-1.2 3.6L7 8l3.8 1.4L12 13l1.2-3.6L17 8l-3.8-1.4Z"/><path d="m19 14-.8 2.2L16 17l2.2.8L19 20l.8-2.2L22 17l-2.2-.8Z"/><path d="m5 14-.7 1.8L2.5 16.5l1.8.7L5 19l.7-1.8 1.8-.7-1.8-.7Z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M8 4h8"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/><path d="M9 18h6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.6 3 7.8 7.5 9 4.5-1.2 7.5-4.4 7.5-9V6Z"/><path d="m9 12 2 2 4-4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1h.2a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.5 1Z"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.3 2.3 4.7-4.8"/>',
  circle: '<circle cx="12" cy="12" r="8"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  chevronLeft: '<path d="m15 6-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  graph: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="7" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="m8.2 7.2 7.6-.3M7.4 8.2l3.5 7.7M16.5 9l-3.4 6.8"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 8.8-8.8M16 7l3 3M13.5 9.5l2.5 2.5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  building: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h2a2 2 0 0 1 2 2v10M2 21h20"/><path d="M8 7h4M8 11h4M8 15h4"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  alert: '<path d="M10.3 3.7 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z"/><path d="M12 9v5M12 17h.01"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
  filter: '<path d="M4 5h16l-6 7v6l-4 2v-8Z"/>',
  sidePanel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  play: '<path d="m8 5 11 7-11 7Z"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.7-3.5L3 10M3 4v6h6M4 13a8 8 0 0 0 14.7 3.5L21 14M21 20v-6h-6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  command: '<path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3Z"/>',
  paperclip: '<path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L15 3a3.5 3.5 0 0 1 5 5l-9.5 9.5a2 2 0 0 1-3-3L16 6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2A5 5 0 0 0 12 20l1.1-1.1"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.3 10.8 7.4-4.3M8.3 13.2l7.4 4.3"/>',
  code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6M14 4l-4 16"/>',
  terminal: '<path d="m4 17 6-6-6-6M12 19h8"/>',
  git: '<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="9" r="2.5"/><path d="M6 7.5v9M18 11.5c0 4-5 3-8 5.5"/>',
  layers: '<path d="m12 2 9 5-9 5-9-5Z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  message: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12Z"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="0.7"/><circle cx="4" cy="12" r="0.7"/><circle cx="4" cy="18" r="0.7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.2 1.9c-.9.7-1.7 1.2-1.7 2.6M12 17h.01"/>',
  external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  network: '<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v4M5 16v-2a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2"/>',
  flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7.5 14h9"/>',
  listChecks: '<path d="m3 7 2 2 4-4M3 17l2 2 4-4M13 6h8M13 12h8M13 18h8"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
  inbox: '<path d="M4 4h16l2 11a2 2 0 0 1-2 2h-4l-2 3h-4l-2-3H4a2 2 0 0 1-2-2Z"/><path d="M4 13h5l1 2h4l1-2h5"/>',
  pie: '<path d="M21 12a9 9 0 1 1-9-9v9Z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15Z"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  cpu: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/>',
  cloud: '<path d="M17.5 19a4.5 4.5 0 0 0 .5-9 7 7 0 0 0-13.4 2A4.5 4.5 0 0 0 6 19Z"/>',
  wifi: '<path d="M2 8.5a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8.5 15.5a5.7 5.7 0 0 1 7 0M12 19h.01"/>',
  thumbUp: '<path d="M7 10v11H3V10ZM7 10l4-8a2.2 2.2 0 0 1 3 2l-1.5 4H19a2 2 0 0 1 2 2.3l-1.3 7.2A2 2 0 0 1 17.7 21H7"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  branch: '<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 7.5v9M18 10.5c0 4-7 2.5-12 6"/>',
  quote: '<path d="M9 11H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v5c0 4-2 6-5 7M19 11h-4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v5c0 4-2 6-5 7"/>',
  dot: '<circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  loader: '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M21 3v6h-6"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>',
  plug: '<path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0ZM12 17v5"/>',
  minus: '<path d="M5 12h14"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4Z"/>',
  gridFour: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
};

export function icon(name, size = 16, cls = '') {
  const body = ICONS[name] ?? ICONS.circle;
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function avatar(text, color = '#0f766e', size = '') {
  return `<span class="avatar ${size}" style="--av:${color}">${text}</span>`;
}

export function badge(text, tone = '', dot = false) {
  return `<span class="badge ${tone ? `badge-${tone}` : ''}">${dot ? '<i class="bdot"></i>' : ''}${text}</span>`;
}

export function kbd(text) {
  return `<span class="kbd">${text}</span>`;
}

export function progress(pct, tone = '') {
  return `<span class="progress ${tone ? `progress-${tone}` : ''}"><span style="width:${pct}%"></span></span>`;
}

export function sparkline(values, color = 'var(--brand)', w = 120, h = 34) {
  const max = Math.max(...values), min = Math.min(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * (w - 4) + 2;
    const y = h - 3 - ((v - min) / span) * (h - 8);
    return [x, y];
  });
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${w - 2} ${h - 2} L2 ${h - 2} Z`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" class="spark" aria-hidden="true"><path d="${area}" fill="color-mix(in oklab, ${color} 14%, transparent)"/><path d="${line}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export function barChart(values, labels, color = 'var(--brand)', w = 300, h = 104) {
  const max = Math.max(...values) || 1;
  const gap = 10;
  const bw = (w - gap * (values.length - 1)) / values.length;
  return `<div class="barchart" style="--bw:${bw}px;height:${h}px;width:${w}px">
    ${values.map((v, i) => `<div class="bar-col"><div class="bar" style="height:${Math.max(6, (v / max) * (h - 26))}px;background:${color};opacity:${0.35 + 0.65 * (i / (values.length - 1))}"></div><span>${labels[i] ?? ''}</span></div>`).join('')}
  </div>`;
}

export function donut(pct, color = 'var(--brand)', size = 64, label = '') {
  const r = 26, c = 2 * Math.PI * r;
  return `<div class="donut" style="width:${size}px;height:${size}px">
    <svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--border)" stroke-width="7"/>
      <circle cx="32" cy="32" r="${r}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(pct / 100) * c} ${c}" transform="rotate(-90 32 32)"/>
    </svg>
    <span class="donut-label">${label || `${pct}%`}</span>
  </div>`;
}
export const CSS = `
:root{
  --font: "Segoe UI","Microsoft YaHei","PingFang SC","Noto Sans SC",system-ui,sans-serif;
  --mono: "Cascadia Code","JetBrains Mono",Consolas,"Microsoft YaHei",monospace;
  --ui: 14px;
  --bg:#fafafa; --sidebar:#f4f4f5; --panel:#ffffff; --panel2:#f7f7f8; --panel3:#f1f2f3;
  --hover:rgba(10,10,10,.045); --selected:rgba(10,10,10,.075);
  --fg:#171717; --fg2:#525252; --fg3:#8a8a8a; --fg4:#b0b0b0; --fg-inv:#fafafa;
  --border:rgba(10,10,10,.09); --border2:rgba(10,10,10,.16); --line:rgba(10,10,10,.065);
  --primary:#0a0a0a; --primary-fg:#fafafa;
  --brand:#0284c7; --brand2:#38bdf8; --brand-bg:rgba(56,189,248,.14); --brand-line:rgba(56,189,248,.42);
  --green:#15803d; --green-bg:rgba(22,163,74,.10); --green-line:rgba(22,163,74,.25);
  --amber:#b45309; --amber-bg:rgba(245,158,11,.13); --amber-line:rgba(245,158,11,.3);
  --red:#b91c1c; --red-bg:rgba(239,68,68,.10); --red-line:rgba(239,68,68,.24);
  --violet:#6d28d9; --violet-bg:rgba(124,58,237,.10); --violet-line:rgba(124,58,237,.24);
  --teal:#0f766e; --teal-bg:rgba(15,118,110,.10); --teal-line:rgba(15,118,110,.24);
  --shadow:0 1px 2px rgba(0,0,0,.035),0 8px 22px rgba(0,0,0,.035);
  --radius:12px; --radius-sm:8px; --radius-lg:16px;
  color-scheme:light;
}
:root[data-theme="dark"]{
  color-scheme:dark;
  --bg:#171717; --sidebar:#1a1a1a; --panel:#232323; --panel2:#1f1f1f; --panel3:#292929;
  --hover:rgba(255,255,255,.07); --selected:rgba(255,255,255,.10);
  --fg:#ececec; --fg2:#a8a8a8; --fg3:#777; --fg4:#555; --fg-inv:#171717;
  --border:rgba(250,250,250,.10); --border2:rgba(250,250,250,.20); --line:rgba(250,250,250,.075);
  --primary:#fafafa; --primary-fg:#171717;
  --brand:#38bdf8; --brand2:#38bdf8; --brand-bg:rgba(56,189,248,.14); --brand-line:rgba(56,189,248,.38);
  --green:#4ade80; --green-bg:rgba(74,222,128,.12); --green-line:rgba(74,222,128,.26);
  --amber:#fbbf24; --amber-bg:rgba(251,191,36,.13); --amber-line:rgba(251,191,36,.28);
  --red:#f87171; --red-bg:rgba(248,113,113,.12); --red-line:rgba(248,113,113,.28);
  --violet:#c4b5fd; --violet-bg:rgba(167,139,250,.14); --violet-line:rgba(167,139,250,.28);
  --teal:#5eead4; --teal-bg:rgba(94,234,212,.11); --teal-line:rgba(94,234,212,.24);
  --shadow:0 1px 2px rgba(0,0,0,.3),0 12px 30px rgba(0,0,0,.26);
}
*{box-sizing:border-box}
html,body{margin:0;width:100%;height:100%;background:var(--bg);color:var(--fg);font-family:var(--font);font-size:var(--ui);line-height:1.45;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
body{overflow:hidden}
button,input,textarea{font:inherit;color:inherit}
button{cursor:pointer;background:none;border:0;padding:0}
a{color:inherit;text-decoration:none}
.ic{flex:none;display:block}
.mono{font-family:var(--mono);font-size:12px}
.fg2{color:var(--fg2)}.fg3{color:var(--fg3)}.sm{font-size:12px}.xs{font-size:11px}.lg{font-size:16px}
.row{display:flex;align-items:center}.between{display:flex;align-items:center;justify-content:space-between}.gap4{gap:4px}.gap6{gap:6px}.gap8{gap:8px}.gap10{gap:10px}.gap12{gap:12px}.gap16{gap:16px}
.grow{flex:1;min-width:0}.truncate{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mt2{margin-top:2px}.mt4{margin-top:4px}.mt6{margin-top:6px}.mt8{margin-top:8px}.mt10{margin-top:10px}.mt12{margin-top:12px}.mt16{margin-top:16px}.mt20{margin-top:20px}
.strong{font-weight:600}.medium{font-weight:500}.muted{color:var(--fg2)}
.title{font-size:14px;font-weight:600;letter-spacing:-.01em}
.h1{font-size:23px;font-weight:650;letter-spacing:-.025em;line-height:1.25}
.h2{font-size:18px;font-weight:650;letter-spacing:-.015em;line-height:1.3}
.sub{font-size:12px;color:var(--fg2)}
.eyebrow{font-size:11px;color:var(--fg3);font-weight:600;letter-spacing:.04em}
.hr{height:1px;background:var(--border);margin:12px 0}
.spacer{flex:1}
.btn{height:32px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 12px;border-radius:8px;font-size:13px;font-weight:500;border:1px solid transparent;white-space:nowrap;transition:.15s}
.btn-primary{background:var(--primary);color:var(--primary-fg)}
.btn-outline{background:var(--panel);border-color:var(--border);color:var(--fg)}
.btn-soft{background:var(--panel2);border-color:var(--border);color:var(--fg2)}
.btn-ghost{color:var(--fg2)}
.btn-brand{background:var(--brand-bg);color:var(--brand);border-color:var(--brand-line)}
.btn.sm{height:28px;padding:0 9px;font-size:12px;border-radius:7px}
.btn.icon{width:30px;padding:0}
.btn.icon.sm{width:26px}
.btn .ic{width:14px;height:14px}
.badge{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 7px;border-radius:999px;font-size:10.5px;font-weight:600;background:var(--panel3);color:var(--fg2);border:1px solid var(--border);white-space:nowrap;line-height:1}
.badge-green{background:var(--green-bg);color:var(--green);border-color:var(--green-line)}
.badge-amber{background:var(--amber-bg);color:var(--amber);border-color:var(--amber-line)}
.badge-red{background:var(--red-bg);color:var(--red);border-color:var(--red-line)}
.badge-violet{background:var(--violet-bg);color:var(--violet);border-color:var(--violet-line)}
.badge-teal{background:var(--teal-bg);color:var(--teal);border-color:var(--teal-line)}
.badge-brand{background:var(--brand-bg);color:var(--brand);border-color:var(--brand-line)}
.badge-plain{background:transparent;border-color:transparent;color:var(--fg2);padding:0}
.bdot{width:5px;height:5px;border-radius:50%;background:currentColor;display:inline-block}
.avatar{width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:700;color:#fff;background:var(--av,#0f766e);flex:none;letter-spacing:.01em}
.avatar.sm{width:22px;height:22px;font-size:9.5px}.avatar.lg{width:34px;height:34px;font-size:12px}
.kbd{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 5px;border:1px solid var(--border);border-bottom-color:var(--border2);border-radius:5px;background:var(--panel);color:var(--fg3);font-size:10.5px;font-family:var(--mono)}
.progress{display:block;width:100%;height:5px;border-radius:999px;background:var(--panel3);overflow:hidden}
.progress>span{display:block;height:100%;border-radius:inherit;background:var(--fg);opacity:.75}
.progress-green>span{background:var(--green);opacity:1}.progress-brand>span{background:var(--brand);opacity:1}.progress-amber>span{background:var(--amber);opacity:1}
.card{background:var(--panel);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow)}
.card.flat{box-shadow:none}
.pad{padding:16px}.pad12{padding:12px}.pad10{padding:10px}
.divider{height:1px;background:var(--border)}
.chip{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border-radius:7px;border:1px solid var(--border);background:var(--panel);font-size:12px;color:var(--fg2)}
.dot{width:6px;height:6px;border-radius:50%;flex:none;display:inline-block}
.dot-green{background:var(--green)}.dot-amber{background:var(--amber)}.dot-red{background:var(--red)}.dot-brand{background:var(--brand)}.dot-violet{background:var(--violet)}.dot-teal{background:var(--teal)}.dot-muted{background:var(--fg4)}
.input{width:100%;height:36px;border:1px solid var(--border);background:var(--panel);border-radius:10px;padding:0 11px;font-size:13px;color:var(--fg);outline:none}
.input::placeholder{color:var(--fg3)}
.search{display:flex;align-items:center;gap:7px;height:30px;padding:0 9px;border:1px solid var(--border);background:var(--panel);border-radius:8px;color:var(--fg3);font-size:12px}
.search .ic{width:13px;height:13px}
.tab{height:30px;display:inline-flex;align-items:center;gap:6px;padding:0 10px;border-radius:7px;font-size:12px;color:var(--fg2);font-weight:500}
.tab.active{background:var(--selected);color:var(--fg);font-weight:600}
.tabs{display:flex;align-items:center;gap:4px}
.list-item{display:flex;align-items:center;gap:9px;min-height:34px;padding:6px 9px;border-radius:8px;color:var(--fg2);font-size:13px}
.list-item .ic{width:15px;height:15px;color:var(--fg3)}
.list-item.active{background:var(--selected);color:var(--fg);font-weight:600}
.list-item.active .ic{color:var(--fg)}
.table{width:100%;border-collapse:collapse;font-size:12.5px}
.table th{text-align:left;font-weight:600;font-size:11px;color:var(--fg3);padding:9px 10px;border-bottom:1px solid var(--border);white-space:nowrap;background:var(--panel2)}
.table td{padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:middle}
.table tr:last-child td{border-bottom:0}
.table tr:hover td{background:var(--hover)}.spark{display:block}
.barchart{display:flex;align-items:flex-end;gap:10px}
.bar-col{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end}
.bar{width:100%;border-radius:5px 5px 2px 2px;min-width:10px}
.bar-col span{font-size:10px;color:var(--fg3)}
.donut{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none}
.donut-label{position:absolute;font-size:12px;font-weight:700;color:var(--fg)}
.cite{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:5px;background:var(--teal-bg);color:var(--teal);font-size:10.5px;font-weight:700;vertical-align:1px;margin:0 2px}
.cite.ext{background:var(--brand-bg);color:var(--brand)}
.cite.wiki{background:var(--violet-bg);color:var(--violet)}
.cite.graph{background:var(--amber-bg);color:var(--amber)}
.mono-box{background:var(--panel2);border:1px solid var(--border);border-radius:9px;padding:10px 12px;font-family:var(--mono);font-size:11.5px;line-height:1.65;color:var(--fg2)}
.tag{font-size:10.5px;color:var(--fg3);border:1px solid var(--border);border-radius:5px;padding:1px 5px;background:var(--panel2)}
.status-line{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--fg2)}
.scroll{overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--border2) transparent}
.scroll::-webkit-scrollbar{width:6px;height:6px}.scroll::-webkit-scrollbar-thumb{background:var(--border2);border-radius:999px}
.app{width:100vw;height:100vh;display:flex;flex-direction:column;overflow:hidden;background:var(--bg)}
.titlebar{height:38px;flex:none;background:var(--sidebar);border-bottom:1px solid var(--border);display:flex;align-items:center;padding:0 8px 0 12px;gap:10px;user-select:none}
.titlebar .brand{display:flex;align-items:center;gap:8px;padding-right:10px;border-right:1px solid var(--border);height:20px}
.titlebar .brand img{width:20px;height:20px;border-radius:5px}
.titlebar .brand b{font-size:12px;letter-spacing:-.01em}
.titlebar .cmd{height:26px;width:340px;margin-left:auto;margin-right:auto;display:flex;align-items:center;gap:7px;padding:0 8px;border:1px solid var(--border);border-radius:7px;background:var(--panel);color:var(--fg3);font-size:11.5px}
.titlebar .cmd .kbd{margin-left:auto;height:18px;min-width:18px;font-size:10px}
.titlebar .right{display:flex;align-items:center;gap:8px}
.win-controls{display:flex;align-items:center;gap:2px;margin-left:4px}
.win-controls span{width:26px;height:24px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;color:var(--fg2)}
.win-controls span:hover{background:var(--hover)}
.shell{flex:1;min-height:0;display:flex}
.sidebar{width:244px;flex:none;background:var(--sidebar);border-right:1px solid var(--border);display:flex;flex-direction:column;padding:10px 9px 9px;gap:8px;min-height:0}
.ws-switch{display:flex;align-items:center;gap:9px;padding:7px 8px;border:1px solid var(--border);border-radius:10px;background:var(--panel);box-shadow:0 1px 1px rgba(0,0,0,.025)}
.ws-logo{width:26px;height:26px;border-radius:7px;background:var(--fg);color:var(--bg);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;letter-spacing:-.03em}
.ws-meta{min-width:0;flex:1}.ws-meta b{display:block;font-size:12px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ws-meta span{display:block;font-size:10.5px;color:var(--fg3);line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.new-task{height:34px;display:flex;align-items:center;justify-content:center;gap:6px;background:var(--primary);color:var(--primary-fg);border-radius:8px;font-size:12.5px;font-weight:600;flex:none}
.side-scroll{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding-top:2px}
.side-label{font-size:10.5px;font-weight:600;color:var(--fg3);padding:4px 8px 2px;letter-spacing:.03em}
.side-group{display:flex;flex-direction:column;gap:1px}
.proj{display:flex;align-items:center;gap:7px;padding:3px 8px;border-radius:6px;font-size:11.5px;color:var(--fg2)}
.proj .cnt{margin-left:auto;font-size:10px;color:var(--fg3)}
.side-bottom{flex:none;display:flex;flex-direction:column;gap:7px;border-top:1px solid var(--border);padding-top:9px}
.plan-card{border:1px solid var(--border);background:var(--panel);border-radius:10px;padding:9px 10px}
.plan-card .top{display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:600;margin-bottom:6px}
.user-row{display:flex;align-items:center;gap:8px;padding:2px 4px}
.user-row b{display:block;font-size:11.5px;line-height:1.3}.user-row span{display:block;font-size:10px;color:var(--fg3);line-height:1.3}
.main{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;background:var(--bg)}
.topbar{height:54px;flex:none;display:flex;align-items:center;gap:12px;padding:0 22px;border-bottom:1px solid var(--border)}
.crumb{display:flex;align-items:center;gap:7px;font-size:12.5px;color:var(--fg2)}.crumb b{color:var(--fg);font-weight:600}
.content{flex:1;min-height:0;overflow:hidden;padding:18px 22px}
.context{width:322px;flex:none;border-left:1px solid var(--border);background:var(--bg);display:flex;flex-direction:column;min-height:0;padding:16px 16px 14px;gap:12px}
.context h3{margin:0;font-size:12px;font-weight:650;color:var(--fg)}
.panel-block{background:var(--panel);border:1px solid var(--border);border-radius:11px;overflow:hidden}
.panel-head{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid var(--line)}
.panel-head b{font-size:12px}.panel-head span{font-size:10.5px;color:var(--fg3)}
.panel-body{padding:10px 12px}
.grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.grid4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.kpi{display:flex;flex-direction:column;gap:8px;padding:14px 15px;background:var(--panel);border:1px solid var(--border);border-radius:12px;min-width:0}
.kpi .lbl{font-size:11px;color:var(--fg3);display:flex;align-items:center;justify-content:space-between}
.kpi .val{font-size:23px;font-weight:650;letter-spacing:-.03em;line-height:1.1}
.kpi .foot{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:var(--fg3)}
.kpi .up{color:var(--green);font-weight:600}.kpi .down{color:var(--red);font-weight:600}
.muted-card{background:var(--panel2);border:1px solid var(--line);border-radius:10px}
.pill-tabs{display:inline-flex;align-items:center;gap:2px;padding:3px;background:var(--panel3);border:1px solid var(--border);border-radius:9px}
.pill-tabs .tab{height:26px;padding:0 10px;font-size:11.5px;border-radius:6px}
.pill-tabs .tab.active{background:var(--panel);box-shadow:0 1px 2px rgba(0,0,0,.06)}
.empty-copy{font-size:12px;line-height:1.65;color:var(--fg2)}
.copy{font-size:12.5px;line-height:1.7;color:var(--fg2)}
.copy b{color:var(--fg);font-weight:600}
.doc-title{font-size:22px;font-weight:650;letter-spacing:-.02em;line-height:1.3;color:var(--fg)}
.doc-sub{font-size:12.5px;color:var(--fg2);line-height:1.65}
.footer-note{font-size:11px;color:var(--fg3);line-height:1.55}
.mobile-stage{width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;background:#e9ebee}
:root[data-theme="dark"] .mobile-stage{background:#0b0b0c}
.phone{width:390px;height:844px;border-radius:46px;background:var(--bg);overflow:hidden;position:relative;box-shadow:0 24px 60px rgba(0,0,0,.22);border:1px solid var(--border2);display:flex;flex-direction:column}
.phone .status{height:42px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:10px 22px 0;font-size:11.5px;font-weight:650;color:var(--fg)}
.phone .status .right{display:flex;align-items:center;gap:5px}
.phone .appbar{flex:none;padding:4px 16px 10px;display:flex;align-items:center;gap:10px}
.phone .appbar .title{font-size:16px;font-weight:650;letter-spacing:-.01em}
.phone .appbar .sub{font-size:11px}
.phone .body{flex:1;min-height:0;overflow-y:auto;padding:4px 14px 12px;display:flex;flex-direction:column;gap:12px}
.phone .tabbar{height:70px;flex:none;border-top:1px solid var(--border);background:var(--panel);display:flex;align-items:flex-start;justify-content:space-around;padding:8px 8px 0}
.pnav{width:62px;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:9.5px;color:var(--fg3);font-weight:500;padding-top:3px}
.pnav .ic{width:20px;height:20px}
.pnav.active{color:var(--brand)}
.pnav.active .ic{stroke-width:2}
.m-card{background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:12px;box-shadow:0 1px 2px rgba(0,0,0,.03)}
.m-ask{background:var(--panel);border:1px solid var(--border2);border-radius:16px;padding:12px 13px;box-shadow:var(--shadow)}
.m-ask .ph{font-size:13px;color:var(--fg3);line-height:1.6;min-height:42px}
.m-chips{display:flex;flex-wrap:wrap;gap:6px}
.m-chip{height:28px;display:inline-flex;align-items:center;gap:5px;padding:0 9px;border:1px solid var(--border);border-radius:999px;background:var(--panel);font-size:11px;color:var(--fg2)}
.m-tx{font-size:13px;line-height:1.65;color:var(--fg2)}
.m-tx b{color:var(--fg);font-weight:600}
.m-heading{font-size:13px;font-weight:650;color:var(--fg)}
.sheet{position:absolute;left:10px;right:10px;bottom:10px;background:var(--panel);border:1px solid var(--border2);border-radius:20px;box-shadow:0 16px 40px rgba(0,0,0,.18);padding:12px}
.m-footer{flex:none;border-top:1px solid var(--border);background:var(--panel);padding:10px 14px 14px;display:flex;flex-direction:column;gap:8px}
.m-composer{display:flex;align-items:center;gap:8px;border:1px solid var(--border2);border-radius:16px;background:var(--panel);padding:8px 10px}
.m-composer .ph{flex:1;font-size:12.5px;color:var(--fg3)}
.m-toolbar{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--fg3)}
.m-divider{height:1px;background:var(--border);margin:2px 0}
.admin-layout{display:flex;height:calc(100vh - 38px)}
.admin-side{width:216px;flex:none;background:var(--sidebar);border-right:1px solid var(--border);padding:12px 9px;display:flex;flex-direction:column;gap:4px}
.admin-logo{display:flex;align-items:center;gap:9px;padding:4px 8px 12px}
.admin-logo img{width:26px;height:26px;border-radius:7px}
.admin-logo b{display:block;font-size:12.5px;line-height:1.25}.admin-logo span{display:block;font-size:10px;color:var(--fg3)}
.admin-group-label{font-size:10px;font-weight:650;color:var(--fg3);letter-spacing:.04em;padding:11px 9px 4px}
.admin-main{flex:1;min-width:0;display:flex;flex-direction:column}
.admin-top{height:54px;flex:none;display:flex;align-items:center;gap:12px;padding:0 22px;border-bottom:1px solid var(--border)}
.admin-content{flex:1;min-height:0;overflow:hidden;padding:18px 22px;display:flex;flex-direction:column;gap:14px}
.admin-title{display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
.admin-title h1{margin:0;font-size:21px;font-weight:650;letter-spacing:-.025em;line-height:1.25}
.admin-title p{margin:3px 0 0;font-size:12px;color:var(--fg2)}
.health{display:flex;align-items:center;gap:9px;padding:10px 11px;border:1px solid var(--border);border-radius:10px;background:var(--panel)}
.health .dot{width:8px;height:8px}
.editor-preview{border:1px solid var(--border);border-radius:10px;overflow:hidden;background:#fff;color:#171717}
:root[data-theme="dark"] .editor-preview{background:#1c1c1c;color:#ececec}
.slide{aspect-ratio:16/9;background:linear-gradient(145deg,#101418,#1d2733);color:#eef4fb;padding:22px 28px;display:flex;flex-direction:column;position:relative;overflow:hidden}
.slide.light{background:linear-gradient(145deg,#f7f9fc,#e9eef6);color:#17202a}
.slide .accent{position:absolute;right:-42px;bottom:-52px;width:210px;height:210px;border-radius:50%;background:radial-gradient(circle at 35% 35%,rgba(56,189,248,.42),rgba(15,118,110,.06) 70%,transparent 72%)}
.slide h4{margin:0;font-size:22px;letter-spacing:-.02em;font-weight:650;line-height:1.25}
.slide .kicker{font-size:9px;letter-spacing:.16em;color:#7dd3fc;font-weight:700;text-transform:uppercase}
.slide.light .kicker{color:#0369a1}
.slide .body-line{height:7px;border-radius:4px;background:rgba(255,255,255,.18);margin-top:9px}
.slide.light .body-line{background:rgba(15,23,42,.12)}
.slide .foot{position:absolute;left:28px;right:28px;bottom:18px;display:flex;justify-content:space-between;font-size:8px;letter-spacing:.08em;opacity:.55}
`;
export function page({ title, body, theme = 'light', pageClass = '' }) {
  return `<!doctype html>
<html lang="zh-CN" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>${CSS}</style>
</head>
<body class="${pageClass}">
<script>
  const q = new URLSearchParams(location.search);
  if (q.get('theme')) document.documentElement.dataset.theme = q.get('theme');
</script>
${body}
</body>
</html>`;
}

export function titlebar({ search = '搜索任务、知识、智能体…', model = '自动模型', avatarText = '林', avatarColor = '#0f766e' } = {}) {
  return `<div class="titlebar">
    <div class="brand"><img src="${LOGO}" alt=""><b>Quin Work</b></div>
    <span class="badge badge-plain">字节示例科技 · 企业工作区</span>
    <div class="cmd">${icon('search', 13)}<span>${search}</span><span class="kbd">⌘ K</span></div>
    <div class="right">
      <span class="chip" style="height:24px;font-size:10.5px">${icon('sparkles', 12)} ${model}</span>
      <button class="btn icon sm btn-ghost">${icon('bell', 14)}</button>
      ${avatar(avatarText, avatarColor, 'sm')}
      <div class="win-controls">
        <span>${icon('home', 11)}</span><span>${icon('menu', 11)}</span><span>${icon('x', 11)}</span>
      </div>
    </div>
  </div>`;
}

export function desktopSidebar({ active = 'home', projects = true, pendingApprovals = 2, usage = 68 } = {}) {
  const nav = [
    ['home', '首页', null],
    ['chat', '任务', null],
    ['folder', '项目', null],
    ['book', '知识中心', 'RAG · Wiki · 图谱'],
    ['flask', '深度研究', null],
    ['file', '产物', null],
    ['bot', '智能体', null],
    ['zap', '自动化', null],
    ['inbox', '收件箱', pendingApprovals ? String(pendingApprovals) : null],
  ];
  const projectList = [
    ['Q4 华东区续约', '#38bdf8', 12],
    ['2026 产品战略', '#7c3aed', 8],
    ['合规与审计准备', '#0f766e', 5],
    ['客户成功知识库', '#d97706', 3],
  ];
  return `<aside class="sidebar">
    <div class="ws-switch">
      <span class="ws-logo">Q</span>
      <div class="ws-meta"><b>字节示例科技</b><span>企业工作区 · 华东区</span></div>
      ${icon('chevronDown', 14)}
    </div>
    <button class="new-task">${icon('plus', 14)} 新建任务</button>
    <div class="side-scroll scroll">
      <div class="side-group">
        ${nav.map(([ic, label, extra]) => `<div class="list-item ${active === ic ? 'active' : ''}">${icon(ic, 15)}<span>${label}</span>${extra && typeof extra === 'number' ? `<span class="badge badge-amber" style="margin-left:auto;height:18px;padding:0 6px">${extra}</span>` : extra ? `<span class="xs fg3" style="margin-left:auto">${extra}</span>` : ''}</div>`).join('')}
      </div>
      ${projects ? `<div>
        <div class="side-label">项目</div>
        <div class="side-group">
          ${projectList.map(([name, color, count]) => `<div class="proj"><i class="dot" style="background:${color}"></i><span class="truncate">${name}</span><span class="cnt">${count}</span></div>`).join('')}
          <div class="proj" style="color:var(--fg3)">${icon('plus', 12)}<span>新建项目</span></div>
        </div>
      </div>` : ''}
      <div>
        <div class="side-label">团队空间</div>
        <div class="side-group">
          <div class="proj">${icon('users', 13)}<span>产品与研发</span><span class="cnt">24</span></div>
          <div class="proj">${icon('share', 13)}<span>共享给我</span><span class="cnt">7</span></div>
        </div>
      </div>
    </div>
    <div class="side-bottom">
      <div class="plan-card">
        <div class="top"><span>本月用量</span><span class="fg3">企业版</span></div>
        ${progress(usage, 'brand')}
        <div class="row between xs fg3" style="margin-top:6px"><span>${(usage * 0.82).toFixed(0)}M / 120M tokens</span><span>剩余 22 天</span></div>
      </div>
      <div class="user-row">
        ${avatar('林', '#0f766e')}
        <div class="grow"><b>林知远</b><span>产品负责人 · 管理员</span></div>
        ${icon('settings', 15)}
      </div>
    </div>
  </aside>`;
}

export function desktopFrame({ active = 'home', topbar = '', body = '', context = '', contentClass = '', sidebarOpts = {} }) {
  return `<div class="app">
    ${titlebar()}
    <div class="shell">
      ${desktopSidebar({ active, ...sidebarOpts })}
      <main class="main">
        ${topbar}
        <div class="content ${contentClass}">${body}</div>
      </main>
      ${context ? `<aside class="context">${context}</aside>` : ''}
    </div>
  </div>`;
}

export function topbar({ title, sub, crumbs = [], actions = '' }) {
  return `<div class="topbar">
    <div class="grow">
      ${crumbs.length ? `<div class="crumb">${crumbs.map((c, i) => `${i ? icon('chevronRight', 12) : ''}${i === crumbs.length - 1 ? `<b>${c}</b>` : `<span>${c}</span>`}`).join('')}</div>` : `<div class="row gap8"><b class="title">${title}</b>${sub ? `<span class="sub">${sub}</span>` : ''}</div>`}
    </div>
    <div class="row gap8">${actions}</div>
  </div>`;
}
export function mobileFrame({ body = '', tab = 'home', statusTime = '9:41', title = '', sub = '', actions = '', footer = '', hideTabs = false }) {
  const tabs = [
    ['home', '首页', 'home'],
    ['tasks', '任务', 'chat'],
    ['inbox', '审批', 'inbox'],
    ['knowledge', '知识', 'book'],
    ['me', '我的', 'user'],
  ];
  return `<div class="mobile-stage"><div class="phone">
    <div class="status"><span>${statusTime}</span><div class="right"><span>5G</span>${icon('wifi', 12)}<span>92%</span></div></div>
    ${title ? `<div class="appbar"><div class="grow"><div class="title">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="row gap6">${actions || `<button class="btn icon btn-ghost">${icon('more', 18)}</button>`}</div></div>` : ''}
    <div class="body scroll">${body}</div>
    ${footer ? `<div class="m-footer">${footer}</div>` : hideTabs ? '' : `<div class="tabbar">${tabs.map(([key, label, ic]) => `<div class="pnav ${tab === key ? 'active' : ''}">${icon(ic, 20)}<span>${label}</span></div>`).join('')}</div>`}
  </div></div>`;
}

export function adminSidebar({ active = 'overview' } = {}) {
  const groups = [
    ['工作台', [['overview', '总览', 'pie'], ['runtime', '运行与健康', 'activity']]],
    ['组织与身份', [['org', '组织与成员', 'users'], ['identity', 'SSO 与 SCIM', 'key'], ['devices', '设备与信任', 'phone']]],
    ['知识与模型', [['knowledge', '知识治理', 'book'], ['models', '模型网关', 'sparkles']]],
    ['能力与治理', [['agents', '智能体与能力', 'bot'], ['automations', '自动化与审批', 'zap'], ['audit', '审计与安全', 'shield']]],
    ['平台', [['usage', '用量与成本', 'chart'], ['settings', '设置与许可', 'settings']]],
  ];
  return `<aside class="admin-side">
    <div class="admin-logo"><img src="${LOGO}" alt=""><div><b>Quin Work Admin</b><span>企业管理控制台</span></div></div>
    <div class="ws-switch" style="margin-bottom:6px"><span class="ws-logo">Q</span><div class="ws-meta"><b>字节示例科技</b><span>生产环境 · 华东 1</span></div>${icon('chevronDown', 14)}</div>
    ${groups.map(([label, items]) => `<div class="admin-group-label">${label}</div>${items.map(([key, name, ic]) => `<div class="list-item ${active === key ? 'active' : ''}">${icon(ic, 15)}<span>${name}</span>${key === 'audit' ? '<span class="badge badge-amber" style="margin-left:auto;height:17px;padding:0 5px">3</span>' : ''}</div>`).join('')}`).join('')}
    <div class="spacer"></div>
    <div class="user-row" style="padding:8px 6px"><span class="avatar" style="--av:#6d28d9">周</span><div class="grow"><b>周明远</b><span>平台管理员</span></div>${icon('logout', 15)}</div>
  </aside>`;
}

export function adminFrame({ active = 'overview', title = '', desc = '', actions = '', body = '' }) {
  return `<div class="app">
    ${titlebar({ search: '搜索成员、智能体、知识库、审计事件…', model: '企业控制台' })}
    <div class="admin-layout">
      ${adminSidebar({ active })}
      <div class="admin-main">
        <div class="admin-top">
          <div class="grow"><div class="crumb"><span>管理控制台</span>${icon('chevronRight', 12)}<b>${title}</b></div></div>
          <div class="row gap8"><span class="chip" style="height:26px">${icon('shield', 13)} 合规模式</span><button class="btn icon btn-ghost">${icon('bell', 15)}</button></div>
        </div>
        <div class="admin-content scroll">
          <div class="admin-title"><div><h1>${title}</h1><p>${desc}</p></div><div class="row gap8">${actions}</div></div>
          ${body}
        </div>
      </div>
    </div>
  </div>`;
}

export function fileTile(ext, color, name, meta = '') {
  return `<div class="row gap10"><span style="width:32px;height:36px;border-radius:7px;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:800;letter-spacing:.02em">${ext}</span><div class="grow"><div class="truncate" style="font-size:12.5px;font-weight:550">${name}</div>${meta ? `<div class="xs fg3 mt2">${meta}</div>` : ''}</div></div>`;
}

export function bullet(text, tone = '') {
  return `<div class="row gap8" style="align-items:flex-start"><span class="dot ${tone ? `dot-${tone}` : 'dot-muted'}" style="margin-top:7px"></span><span class="copy grow">${text}</span></div>`;
}

export function miniGraph({ style = '' } = {}) {
  return `<svg viewBox="0 0 280 176" width="100%" height="176" style="${style}" aria-hidden="true">
    <defs>
      <radialGradient id="g1" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#38bdf8" stop-opacity=".32"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="280" height="176" rx="10" fill="var(--panel2)"/>
    <circle cx="140" cy="88" r="78" fill="url(#g1)"/>
    <g stroke="var(--border2)" stroke-width="1.2" opacity=".9">
      <line x1="140" y1="86" x2="74" y2="46"/><line x1="140" y1="86" x2="206" y2="44"/><line x1="140" y1="86" x2="62" y2="126"/><line x1="140" y1="86" x2="212" y2="128"/><line x1="74" y1="46" x2="48" y2="88"/><line x1="206" y1="44" x2="236" y2="78"/><line x1="62" y1="126" x2="106" y2="146"/><line x1="212" y1="128" x2="178" y2="148"/><line x1="74" y1="46" x2="206" y2="44"/>
    </g>
    <g font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="8" fill="var(--fg2)" text-anchor="middle">
      <g><rect x="102" y="70" width="76" height="32" rx="16" fill="#0f766e"/><text x="140" y="89" fill="#fff" font-size="9" font-weight="600">华东区续约</text></g>
      <g><rect x="42" y="30" width="64" height="24" rx="12" fill="var(--panel)" stroke="var(--border2)"/><text x="74" y="45">客户：星海集团</text></g>
      <g><rect x="174" y="28" width="64" height="24" rx="12" fill="var(--panel)" stroke="var(--border2)"/><text x="206" y="43">产品：Quin Pro</text></g>
      <g><rect x="30" y="112" width="64" height="24" rx="12" fill="var(--panel)" stroke="var(--border2)"/><text x="62" y="127">负责人：林知远</text></g>
      <g><rect x="180" y="116" width="64" height="24" rx="12" fill="var(--panel)" stroke="var(--border2)"/><text x="212" y="131">风险：高</text></g>
      <g><rect x="15" y="76" width="54" height="22" rx="11" fill="var(--amber-bg)" stroke="var(--amber-line)"/><text x="42" y="90" fill="var(--amber)">Q4 到期</text></g>
      <g><rect x="218" y="66" width="50" height="22" rx="11" fill="var(--brand-bg)" stroke="var(--brand-line)"/><text x="243" y="80" fill="var(--brand)">竞品对比</text></g>
      <g><rect x="82" y="136" width="52" height="22" rx="11" fill="var(--panel)" stroke="var(--border2)"/><text x="108" y="150">采购合同</text></g>
      <g><rect x="154" y="138" width="52" height="22" rx="11" fill="var(--panel)" stroke="var(--border2)"/><text x="180" y="152">会议纪要</text></g>
    </g>
  </svg>`;
}