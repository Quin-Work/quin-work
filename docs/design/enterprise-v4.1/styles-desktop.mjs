export const BASE_TOKENS = `
:root{
  --font:"Segoe UI","Microsoft YaHei","PingFang SC","Noto Sans SC",system-ui,sans-serif;
  --mono:"Cascadia Code","JetBrains Mono",Consolas,"Microsoft YaHei",monospace;
  --ui:14px; --ui-sm:12px; --ui-xs:10px;
  --bg:#fafafa; --sidebar:#f5f5f5; --panel:#ffffff; --panel2:#f7f7f7;
  --surface:rgba(10,10,10,.03); --hover:rgba(10,10,10,.06); --selected:rgba(10,10,10,.08);
  --fg:#404040; --fg-strong:#171717; --fg2:rgba(64,64,64,.68); --fg3:rgba(64,64,64,.58); --fg4:rgba(64,64,64,.3);
  --border:rgba(10,10,10,.10); --border2:rgba(10,10,10,.16); --border-strong:rgba(10,10,10,.22);
  --primary:#0a0a0a; --primary-fg:#fafafa;
  --brand:#00a6f4; --brand-bg:rgba(0,166,244,.10); --link:#0369a1;
  --green:#15803d; --green-bg:rgba(22,163,74,.10);
  --amber:#b45309; --amber-bg:rgba(245,158,11,.12);
  --red:#b91c1c; --red-bg:rgba(239,68,68,.10);
  --r-xs:2px; --r-sm:4px; --r-md:6px; --r-lg:8px; --r-xl:12px; --r-2xl:16px;
}
:root[data-theme="dark"]{
  --bg:#171717; --sidebar:#1a1a1a; --panel:#262626; --panel2:#1f1f1f;
  --surface:rgba(255,255,255,.04); --hover:rgba(255,255,255,.07); --selected:rgba(255,255,255,.10);
  --fg:#e5e5e5; --fg-strong:#fafafa; --fg2:rgba(229,229,229,.68); --fg3:rgba(229,229,229,.58); --fg4:rgba(229,229,229,.3);
  --border:rgba(250,250,250,.10); --border2:rgba(250,250,250,.16); --border-strong:rgba(250,250,250,.22);
  --primary:#fafafa; --primary-fg:#0a0a0a;
  --brand:#38bdf8; --brand-bg:rgba(56,189,248,.12); --link:#7dd3fc;
  --green:#4ade80; --green-bg:rgba(74,222,128,.12);
  --amber:#fbbf24; --amber-bg:rgba(251,191,36,.12);
  --red:#f87171; --red-bg:rgba(248,113,113,.12);
}
*{box-sizing:border-box}
html,body{margin:0;width:100%;height:100%;background:var(--bg);color:var(--fg);font-family:var(--font);font-size:var(--ui);line-height:1.45;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
body{overflow:hidden}
button,input,textarea{font:inherit;color:inherit}
button{cursor:pointer;background:none;border:0;padding:0}
.ic{display:block;flex:none}
.muted{color:var(--fg2)}.faint{color:var(--fg3)}.strong{color:var(--fg-strong)}
.truncate{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row{display:flex;align-items:center}.between{display:flex;align-items:center;justify-content:space-between}
.grow{flex:1;min-width:0}.spacer{flex:1}
.avatar{width:26px;height:26px;border-radius:50%;background:var(--av,#0f766e);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;flex:none}
.avatar.sm{width:22px;height:22px;font-size:10px}
.avatar.lg{width:38px;height:38px;font-size:13px}
.btn{height:32px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:var(--r-md);padding:0 12px;font-size:13px;font-weight:500;white-space:nowrap;border:1px solid transparent}
.btn.primary{background:var(--primary);color:var(--primary-fg)}
.btn.outline{background:var(--panel);border-color:var(--border);color:var(--fg-strong)}
.btn.ghost{color:var(--fg2)}
.btn.sm{height:28px;padding:0 9px;font-size:12px;border-radius:var(--r-md)}
.btn.icon{width:28px;padding:0}
.btn .ic{width:14px;height:14px}
.tag{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 6px;border-radius:var(--r-sm);border:1px solid var(--border);background:var(--panel2);color:var(--fg2);font-size:10.5px;font-weight:500;white-space:nowrap}
.tag.green{color:var(--green);background:var(--green-bg);border-color:transparent}
.tag.amber{color:var(--amber);background:var(--amber-bg);border-color:transparent}
.tag.red{color:var(--red);background:var(--red-bg);border-color:transparent}
.dot{width:6px;height:6px;border-radius:50%;display:inline-block;flex:none}
.dot.green{background:var(--green)}.dot.amber{background:var(--amber)}.dot.red{background:var(--red)}.dot.muted{background:var(--fg4)}
.progress{height:4px;border-radius:99px;background:var(--surface);overflow:hidden;display:block}
.progress>span{display:block;height:100%;background:var(--primary);opacity:.8;border-radius:inherit}
.scroll{overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--border2) transparent}
.scroll::-webkit-scrollbar{width:6px}.scroll::-webkit-scrollbar-thumb{background:var(--border2);border-radius:99px}
`;

export const DESKTOP_CSS = `
.app{width:100vw;height:100vh;display:flex;flex-direction:column;background:var(--bg);overflow:hidden}
.titlebar{height:40px;flex:none;background:var(--sidebar);border-bottom:1px solid var(--border);display:flex;align-items:center;gap:2px;padding:0 8px 0 6px;user-select:none}
.tb-btn{width:28px;height:28px;border-radius:var(--r-md);display:inline-flex;align-items:center;justify-content:center;color:var(--fg2);flex:none}
.tb-btn:hover{background:var(--hover);color:var(--fg-strong)}
.tb-btn.disabled{color:var(--fg4)}
.tb-menu{display:flex;align-items:center;gap:2px;margin-left:4px}
.tb-menu span{font-size:12px;color:var(--fg2);padding:4px 8px;border-radius:var(--r-sm)}
.tb-update{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:var(--fg2);padding:3px 6px;border-radius:var(--r-sm);margin-left:2px}
.tb-update:hover{background:var(--hover)}
.win-controls{display:flex;align-items:center;gap:2px;margin-left:6px}
.win-controls span{width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;border-radius:var(--r-md);color:var(--fg2)}
.win-controls span:hover{background:var(--hover)}
.win-controls span.close:hover{background:var(--red);color:#fff}
.shell{flex:1;min-height:0;display:flex}
.sidebar{width:256px;flex:none;background:var(--sidebar);border-right:1px solid var(--border);display:flex;flex-direction:column;min-height:0}
.side-top{flex:none;padding:8px 8px 6px;display:flex;flex-direction:column;gap:1px}
.side-btn{height:32px;display:flex;align-items:center;gap:8px;padding:0 10px;border-radius:var(--r-lg);font-size:14px;color:var(--fg);width:100%;text-align:left}
.side-btn:hover{background:var(--hover)}
.side-btn .ic{color:var(--fg2)}
.side-btn .key{margin-left:auto;font-size:10px;color:var(--fg3);font-family:var(--font)}
.side-btn .count{margin-left:auto;font-size:11px;color:var(--fg3)}
.side-sep{height:1px;background:var(--border);margin:6px 12px 0}
.side-main{flex:1;min-height:0;display:flex;flex-direction:column;gap:12px;padding:8px 8px 0}
.side-tools{display:flex;align-items:center;justify-content:space-between;padding:0 8px;height:24px}
.side-tools b{font-size:12px;font-weight:500;color:var(--fg2)}
.side-tools .row{gap:2px;color:var(--fg3)}
.side-tools .tb-btn{width:22px;height:22px}
.proj-group{display:flex;flex-direction:column;gap:1px}
.proj-row{height:28px;display:flex;align-items:center;gap:6px;padding:0 8px;border-radius:var(--r-sm);font-size:13px;color:var(--fg);text-align:left}
.proj-row:hover{background:var(--hover)}
.proj-row .meta{margin-left:auto;font-size:10px;color:var(--fg3)}
.task-row{height:32px;display:flex;align-items:center;gap:8px;padding:0 8px 0 28px;border-radius:var(--r-lg);font-size:13px;color:var(--fg2);position:relative}
.task-row:hover{background:var(--hover);color:var(--fg-strong)}
.task-row.active{background:var(--selected);color:var(--fg-strong);font-weight:500}
.task-row .ic{width:14px;height:14px;color:var(--fg3)}
.task-row .meta{margin-left:auto;font-size:10px;color:var(--fg3)}
.task-row .spin{width:12px;height:12px;border:1.5px solid var(--border-strong);border-top-color:var(--fg2);border-radius:50%;animation:spin 1.2s linear infinite;flex:none}
@keyframes spin{to{transform:rotate(360deg)}}
.side-footer{flex:none;border-top:1px solid var(--border);padding:10px 10px 8px;display:flex;flex-direction:column;gap:8px}
.usage{display:flex;flex-direction:column;gap:5px;padding:0 2px}
.usage .row{justify-content:space-between;font-size:11px;color:var(--fg2)}
.usage .row span:last-child{color:var(--fg3)}
.user-row{display:flex;align-items:center;gap:8px;padding:4px 2px;border-radius:var(--r-lg)}
.user-row:hover{background:var(--hover)}
.user-row .uinfo{flex:1;min-width:0}
.user-row b{display:block;font-size:12.5px;font-weight:500;color:var(--fg-strong);line-height:1.3}
.user-row span{display:block;font-size:11px;color:var(--fg3);line-height:1.3}
.main{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;background:var(--bg)}
.ws-header{height:48px;flex:none;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:8px;padding:0 12px 0 16px;background:var(--bg)}
.ws-title{display:flex;align-items:center;gap:6px;min-width:0;font-size:14px;color:var(--fg2)}
.ws-title .proj{color:var(--fg2);font-size:13px}.ws-title .sep{color:var(--fg4)}
.ws-title b{font-weight:500;color:var(--fg-strong);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ws-meta{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--fg3);margin-left:2px;white-space:nowrap}
.ws-meta .ic{width:13px;height:13px}
.ws-actions{display:flex;align-items:center;gap:2px}
.ws-actions .tb-btn.active{background:var(--selected);color:var(--fg-strong)}
.body{flex:1;min-height:0;display:flex}
.chat-col{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}
.timeline{flex:1;min-height:0;overflow:hidden;padding:20px 28px 0}
.tl-inner{width:100%;max-width:740px;margin:0 auto;display:flex;flex-direction:column;gap:18px}
.user-row-msg{display:flex;justify-content:flex-end}
.user-bubble{max-width:560px;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-xl) var(--r-sm) var(--r-xl) var(--r-xl);padding:10px 13px;font-size:14px;line-height:1.6;color:var(--fg-strong)}
.assistant{display:flex;flex-direction:column;gap:10px}
.as-meta{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--fg3)}
.as-meta b{font-size:13px;font-weight:500;color:var(--fg-strong)}
.plan-block{border-left:2px solid var(--border);padding:1px 0 1px 12px;display:flex;flex-direction:column;gap:6px}
.plan-head{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--fg2)}
.plan-row{display:flex;align-items:flex-start;gap:8px;font-size:13px;color:var(--fg2);line-height:1.45}
.plan-row .ic{width:14px;height:14px;margin-top:2px;color:var(--fg3)}
.plan-row.done .ic{color:var(--green)}
.plan-row.active{color:var(--fg-strong)}
.plan-row.active .spinner{width:13px;height:13px;border:1.5px solid var(--border-strong);border-top-color:var(--fg2);border-radius:50%;margin-top:2px;flex:none;animation:spin 1s linear infinite}
.tool-call{border:1px solid var(--border);border-radius:var(--r-lg);background:var(--panel);padding:7px 10px;display:flex;align-items:center;gap:9px}
.tool-call .ic{width:15px;height:15px;color:var(--fg2)}
.tool-call .tmain{flex:1;min-width:0}
.tool-call .tname{font-size:13px;font-weight:500;color:var(--fg-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tool-call .tsub{font-size:11.5px;color:var(--fg3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.tool-call .tstatus{font-size:11px;color:var(--fg3);white-space:nowrap;display:flex;align-items:center;gap:5px}
.tool-call .tchev{color:var(--fg4)}
.answer{font-size:14px;line-height:1.7;color:var(--fg);display:flex;flex-direction:column;gap:8px}
.answer p{margin:0}
.answer b{color:var(--fg-strong);font-weight:600}
.cite{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;margin:0 1px;border:1px solid var(--border2);border-radius:var(--r-sm);background:var(--panel);font-size:10px;line-height:1;color:var(--fg2);vertical-align:1px;font-family:var(--mono)}
.approval{border:1px solid var(--border-strong);border-radius:var(--r-lg);background:var(--panel);padding:9px 11px;display:flex;flex-direction:column;gap:7px}
.approval .ahead{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:500;color:var(--fg-strong)}
.approval .ahead .ic{width:15px;height:15px;color:var(--amber)}
.approval .ahead .tag{margin-left:auto}
.approval .adesc{font-size:12px;color:var(--fg2);line-height:1.5}
.approval .arow{display:flex;align-items:center;justify-content:space-between;gap:8px}
.artifact{border:1px solid var(--border);border-radius:var(--r-lg);background:var(--panel);padding:8px 10px;display:flex;align-items:center;gap:10px}
.file-icon{width:34px;height:34px;border-radius:var(--r-md);background:var(--panel2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:var(--fg2);letter-spacing:.02em;flex:none}
.artifact .aname{font-size:13px;font-weight:500;color:var(--fg-strong)}
.artifact .ameta{font-size:11.5px;color:var(--fg3);margin-top:1px}
.artifact .aprog{width:120px;margin-top:5px}
.composer-wrap{flex:none;padding:8px 28px 14px;background:var(--bg)}
.composer{max-width:740px;margin:0 auto;border:1px solid var(--border);border-radius:var(--r-xl);background:var(--panel);padding:10px 12px 8px;box-shadow:0 1px 2px rgba(0,0,0,.04)}
.composer .ph{font-size:14px;color:var(--fg3);min-height:26px;line-height:1.5;padding:2px 2px 6px}
.composer .tools{display:flex;align-items:center;gap:2px}
.composer .tools .tb-btn{width:28px;height:28px}
.composer .tright{margin-left:auto;display:flex;align-items:center;gap:4px}
.pill{height:28px;display:inline-flex;align-items:center;gap:5px;padding:0 8px;border-radius:var(--r-md);font-size:12px;color:var(--fg2);white-space:nowrap}
.pill:hover{background:var(--hover)}
.pill .ic{width:13px;height:13px}
.ctx-ring{width:26px;height:26px;position:relative;display:inline-flex;align-items:center;justify-content:center;font-size:8px;font-weight:600;color:var(--fg2);flex:none}
.ctx-ring svg{position:absolute;inset:0;transform:rotate(-90deg)}
.send-btn{width:30px;height:30px;border-radius:var(--r-lg);background:var(--primary);color:var(--primary-fg);display:inline-flex;align-items:center;justify-content:center;flex:none}
.send-btn .ic{width:15px;height:15px}
.side-pane{width:336px;flex:none;border-left:1px solid var(--border);background:var(--panel);display:flex;flex-direction:column;min-height:0}
.sp-tabs{height:36px;flex:none;border-bottom:1px solid var(--border);display:flex;align-items:stretch;padding:0 6px;gap:2px}
.sp-tab{height:36px;display:inline-flex;align-items:center;gap:5px;padding:0 9px;font-size:12px;color:var(--fg3);border-bottom:2px solid transparent;white-space:nowrap}
.sp-tab:hover{color:var(--fg2)}
.sp-tab.active{color:var(--fg-strong);font-weight:500;border-bottom-color:var(--fg-strong)}
.sp-tab .n{font-size:10px;color:var(--fg3)}
.sp-body{flex:1;min-height:0;overflow:hidden;padding:14px 16px;display:flex;flex-direction:column;gap:16px}
.sp-title{font-size:12px;font-weight:500;color:var(--fg2);display:flex;align-items:center;justify-content:space-between}
.source-list{display:flex;flex-direction:column}
.source-item{padding:9px 0;border-bottom:1px solid var(--border);display:flex;align-items:flex-start;gap:8px}
.source-item:last-child{border-bottom:0}
.source-type{width:34px;height:18px;border-radius:var(--r-sm);background:var(--panel2);border:1px solid var(--border);color:var(--fg3);font-size:9.5px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;flex:none;margin-top:1px}
.source-item .stitle{font-size:12.5px;color:var(--fg-strong);line-height:1.4;font-weight:500}
.source-item .smeta{font-size:11px;color:var(--fg3);margin-top:2px;line-height:1.4}
.source-item .sopen{color:var(--fg3);flex:none;margin-top:2px}
.kv{display:flex;flex-direction:column;gap:7px}
.kv-row{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;font-size:12px}
.kv-row span:first-child{color:var(--fg3);white-space:nowrap}
.kv-row span:last-child{color:var(--fg2);text-align:right}
.sp-foot{flex:none;border-top:1px solid var(--border);padding:10px 16px;display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--fg2)}
`;

export function page({title, css, body, theme='light'}) {
  return `<!doctype html><html lang="zh-CN" data-theme="${theme}"><head><meta charset="utf-8"><title>${title}</title><style>${BASE_TOKENS}${css}</style></head><body><script>const q=new URLSearchParams(location.search);if(q.get('theme'))document.documentElement.dataset.theme=q.get('theme');</script>${body}</body></html>`;
}