import { icon, avatar } from './icons.mjs';
import { page, BASE_TOKENS } from './styles-desktop.mjs';

const MOBILE_CSS = `
body{background:#e7e8ea}
:root[data-theme="dark"] body{background:#0c0c0d}
.stage{width:100vw;height:100vh;display:flex;align-items:center;justify-content:center}
.phone{width:390px;height:844px;border-radius:32px;overflow:hidden;background:#f5f5f5;border:1px solid rgba(0,0,0,.16);box-shadow:0 6px 20px rgba(0,0,0,.12);display:flex;flex-direction:column;color:#171717;font-size:14px}
:root[data-theme="dark"] .phone{background:#141414;border-color:rgba(255,255,255,.14);color:#ececec;box-shadow:0 6px 20px rgba(0,0,0,.4)}
:root[data-theme="dark"] .phone{--panel:#1f1f1f;--bg:#141414;--surface:rgba(255,255,255,.05);--hover:rgba(255,255,255,.08);--border:rgba(255,255,255,.10);--border2:rgba(255,255,255,.16);--fg:#e5e5e5;--fg-strong:#fafafa;--fg2:rgba(229,229,229,.68);--fg3:rgba(229,229,229,.58);--fg4:rgba(229,229,229,.28);--primary:#fafafa;--primary-fg:#0a0a0a;--green:#4ade80;--amber:#fbbf24;--red:#f87171;--brand:#38bdf8;--m-accent:#38bdf8}
.phone{--panel:#ffffff;--bg:#f5f5f5;--surface:#f7f7f7;--hover:rgba(10,10,10,.06);--border:rgba(10,10,10,.10);--border2:rgba(10,10,10,.18);--fg:#404040;--fg-strong:#171717;--fg2:rgba(64,64,64,.68);--fg3:rgba(64,64,64,.58);--fg4:rgba(64,64,64,.28);--primary:#0a0a0a;--primary-fg:#fafafa;--green:#15803d;--amber:#b45309;--red:#b91c1c;--brand:#00a6f4;--m-accent:#0a84ff}
.m-status{height:42px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:12px 22px 0;font-size:11.5px;font-weight:600;color:var(--fg-strong)}
.m-status .r{display:flex;align-items:center;gap:5px}
.m-status .sig{display:flex;align-items:flex-end;gap:2px;height:10px}
.m-status .sig i{display:block;width:3px;background:currentColor;border-radius:1px}
.m-status .bat{width:20px;height:10px;border:1px solid currentColor;border-radius:2.5px;padding:1.5px}
.m-status .bat i{display:block;height:100%;width:75%;background:currentColor;border-radius:1px}
.m-nav{height:46px;flex:none;display:flex;align-items:center;gap:6px;padding:0 12px}
.m-nav .back{width:30px;height:30px;display:flex;align-items:center;justify-content:center;margin-left:-6px;color:var(--fg-strong)}
.m-nav .titles{flex:1;min-width:0}
.m-nav .titles b{display:block;font-size:16px;font-weight:600;letter-spacing:-.01em;line-height:1.25;color:var(--fg-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m-nav .titles span{display:block;font-size:11px;color:var(--fg3);line-height:1.3;margin-top:1px}
.m-nav .act{display:flex;align-items:center;gap:2px}
.m-nav .ibtn{width:32px;height:32px;display:flex;align-items:center;justify-content:center;color:var(--fg2)}
.m-content{flex:1;min-height:0;overflow:hidden;padding:2px 14px 10px;display:flex;flex-direction:column;gap:12px}
.m-content.p16{padding:4px 16px 12px;gap:14px}
.m-search{height:34px;display:flex;align-items:center;gap:7px;padding:0 10px;border-radius:9px;background:var(--panel);border:1px solid var(--border);color:var(--fg3);font-size:13px}
.m-search .ic{width:14px;height:14px}
.m-seg{height:32px;display:flex;align-items:center;padding:2px;border-radius:8px;background:rgba(10,10,10,.06);gap:1px}
:root[data-theme="dark"] .m-seg{background:rgba(255,255,255,.08)}
.m-seg .seg{flex:1;height:28px;display:flex;align-items:center;justify-content:center;border-radius:6px;font-size:12px;color:var(--fg2);font-weight:500}
.m-seg .seg.active{background:var(--panel);color:var(--fg-strong);box-shadow:0 1px 2px rgba(0,0,0,.08)}
.m-sec-head{display:flex;align-items:center;justify-content:space-between;padding:6px 2px 0;color:var(--fg2);font-size:12px;font-weight:500;line-height:16px}
.m-sec-head span:last-child{color:var(--fg3);font-weight:400;font-size:11.5px}
.m-group{background:var(--panel);border:1px solid var(--border);border-radius:12px;overflow:hidden}
.m-row{display:flex;align-items:center;gap:10px;padding:10px 12px;min-height:56px}
.m-row + .m-row{border-top:1px solid var(--border)}
.m-row .lead{width:30px;height:30px;border-radius:8px;background:var(--surface);display:flex;align-items:center;justify-content:center;color:var(--fg2);flex:none}
.m-row .lead .ic{width:16px;height:16px}
.m-row .main{flex:1;min-width:0}
.m-row .t{font-size:14px;font-weight:500;color:var(--fg-strong);line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m-row .s{font-size:11.5px;color:var(--fg3);line-height:1.35;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m-row .right{font-size:11.5px;color:var(--fg3);white-space:nowrap;display:flex;align-items:center;gap:3px}
.m-row .chev{color:var(--fg4)}
.spin{width:13px;height:13px;border:1.6px solid var(--border2);border-top-color:var(--fg2);border-radius:50%;animation:spin 1s linear infinite;display:inline-block}
@keyframes spin{to{transform:rotate(360deg)}}
.m-tabbar{height:72px;flex:none;background:var(--panel);border-top:1px solid var(--border);display:flex;align-items:flex-start;justify-content:space-around;padding:7px 8px 0}
.m-tab{width:68px;display:flex;flex-direction:column;align-items:center;gap:3px;color:var(--fg3);font-size:10px;font-weight:500;padding-top:2px}
.m-tab .ic{width:21px;height:21px}
.m-tab.active{color:var(--m-accent)}
.m-tab .n{position:absolute;transform:translate(12px,-2px);font-size:9px;font-weight:600;background:var(--red);color:#fff;border-radius:99px;padding:0 4px;line-height:14px;min-width:14px;text-align:center}
.home-ind{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);width:126px;height:4px;border-radius:99px;background:var(--fg-strong);opacity:.22}
.phone{position:relative}
.m-msg-wrap{display:flex;justify-content:flex-end;padding-top:4px}
.m-user{max-width:86%;background:var(--surface);border:1px solid var(--border);border-radius:12px 4px 12px 12px;padding:9px 11px;font-size:13.5px;line-height:1.55;color:var(--fg-strong)}
.m-as-meta{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--fg3);margin-top:-2px}
.m-as-meta b{font-weight:500;color:var(--fg-strong);font-size:12px}
.m-plan{display:flex;flex-direction:column;gap:6px;border-left:2px solid var(--border);padding-left:10px;margin-top:-2px}
.m-plan .pr{display:flex;align-items:center;gap:7px;font-size:12.5px;color:var(--fg2);line-height:1.35}
.m-plan .pr .ic{width:13px;height:13px;color:var(--fg3)}
.m-plan .pr.done .ic{color:var(--green)}
.m-plan .pr.active{color:var(--fg-strong);font-weight:500}
.m-tool{border:1px solid var(--border);border-radius:8px;background:var(--panel);padding:7px 9px;display:flex;align-items:center;gap:8px}
.m-tool .ic{width:15px;height:15px;color:var(--fg2)}
.m-tool .tt{flex:1;min-width:0;font-size:12.5px;font-weight:500;color:var(--fg-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m-tool .ts{font-size:11px;color:var(--fg3);white-space:nowrap}
.m-answer{font-size:13.5px;line-height:1.62;color:var(--fg);display:flex;flex-direction:column;gap:6px}
.m-answer p{margin:0}
.m-answer b{color:var(--fg-strong);font-weight:600}
.cite{display:inline-flex;align-items:center;justify-content:center;min-width:15px;height:15px;padding:0 3px;margin:0 1px;border:1px solid var(--border2);border-radius:3px;background:var(--panel);font-size:9px;line-height:1;color:var(--fg2);vertical-align:1px;font-family:var(--mono)}
.m-approval{border:1px solid var(--border2);border-radius:9px;background:var(--panel);padding:8px 9px;display:flex;flex-direction:column;gap:5px}
.m-approval .ah{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:500;color:var(--fg-strong)}
.m-approval .ah .ic{width:14px;height:14px;color:var(--amber)}
.m-approval .ah .lbl{margin-left:auto;font-size:10px;color:var(--amber);border:1px solid var(--border);border-radius:3px;padding:1px 4px;font-weight:600}
.m-approval .as{font-size:11.5px;color:var(--fg3);line-height:1.4}
.m-art{border:1px solid var(--border);border-radius:9px;background:var(--panel);padding:8px 9px;display:flex;align-items:center;gap:9px}
.m-art .fi{width:32px;height:32px;border-radius:7px;background:var(--surface);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:8.5px;font-weight:700;color:var(--fg2);flex:none}
.m-art .an{font-size:12.5px;font-weight:500;color:var(--fg-strong)}
.m-art .am{font-size:11px;color:var(--fg3);margin-top:1px}
.m-progress{height:3px;border-radius:99px;background:var(--surface);overflow:hidden;margin-top:5px}
.m-progress i{display:block;height:100%;background:var(--primary);opacity:.75;border-radius:inherit}
.m-composer{flex:none;background:var(--panel);border-top:1px solid var(--border);padding:8px 10px 16px;display:flex;align-items:center;gap:6px}
.m-composer .ibtn{width:32px;height:32px;display:flex;align-items:center;justify-content:center;color:var(--fg2);flex:none}
.m-input{flex:1;height:34px;border:1px solid var(--border);border-radius:9px;background:var(--bg);display:flex;align-items:center;padding:0 10px;font-size:13px;color:var(--fg3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m-send{width:32px;height:32px;border-radius:50%;background:var(--primary);color:var(--primary-fg);display:flex;align-items:center;justify-content:center;flex:none}
.m-detail-head{display:flex;flex-direction:column;gap:5px;padding:2px 2px 0}
.m-detail-head .kicker{font-size:11px;font-weight:600;color:var(--amber);line-height:1.3}
.m-detail-head h2{margin:0;font-size:18px;font-weight:600;line-height:1.35;color:var(--fg-strong);letter-spacing:-.01em}
.m-detail-head .meta{font-size:11.5px;color:var(--fg3);line-height:1.4}
.m-list{background:var(--panel);border:1px solid var(--border);border-radius:12px;overflow:hidden}
.m-kv{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:9px 12px;font-size:12.5px;line-height:1.45}
.m-kv + .m-kv{border-top:1px solid var(--border)}
.m-kv .k{color:var(--fg3);white-space:nowrap}
.m-kv .v{color:var(--fg);text-align:right;min-width:0;word-break:break-word}
.m-kv .v.strong{color:var(--fg-strong);font-weight:500}
.m-kv .v.neg{color:var(--red)}
.m-check{display:flex;align-items:center;gap:8px;padding:9px 12px;font-size:12.5px;line-height:1.4}
.m-check + .m-check{border-top:1px solid var(--border)}
.m-check .ic{width:14px;height:14px;color:var(--green)}
.m-check .lab{color:var(--fg);flex:1}
.m-check .val{color:var(--fg2);font-size:11.5px}
.m-evidence{display:flex;align-items:center;gap:8px;padding:9px 12px;font-size:12px}
.m-evidence + .m-evidence{border-top:1px solid var(--border)}
.m-evidence .ty{width:30px;height:18px;border-radius:3px;background:var(--surface);border:1px solid var(--border);font-size:9px;font-weight:600;color:var(--fg3);display:flex;align-items:center;justify-content:center;flex:none}
.m-evidence .et{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--fg)}
.m-evidence .chev{color:var(--fg4)}
.m-foot{flex:none;background:var(--panel);border-top:1px solid var(--border);padding:9px 14px 18px;display:flex;flex-direction:column;gap:7px}
.m-foot .hint{display:flex;align-items:center;gap:5px;font-size:11px;color:var(--fg3)}
.m-foot .btns{display:flex;gap:8px}
.m-foot .btn{height:42px;border-radius:10px;font-size:14px;font-weight:500;flex:1;display:flex;align-items:center;justify-content:center}
.m-foot .btn.deny{background:var(--panel);border:1px solid var(--border2);color:var(--fg-strong)}
.m-foot .btn.allow{background:var(--primary);color:var(--primary-fg);flex:1.45}
.x-scroll-hint{display:none}
`;

function statusBar() {
  return `<div class="m-status"><span>9:41</span><div class="r"><span class="sig"><i style="height:4px"></i><i style="height:6px"></i><i style="height:8px"></i><i style="height:10px"></i></span><span class="bat"><i></i></span></div></div>`;
}
function tabBar(active) {
  const tabs = [['tasks', '任务', 'msgPlus', false], ['inbox', '审批', 'clipboard', true], ['knowledge', '知识', 'bookText', false], ['me', '我的', 'user', false]];
  return `<div class="m-tabbar">${tabs.map(([key, label, ic, badge]) => `<div class="m-tab ${active === key ? 'active' : ''}">${icon(ic, 21)}${badge ? '<span class="n">2</span>' : ''}<span>${label}</span></div>`).join('')}</div>`;
}

const m1 = page({
  title: 'Quin Work 原生移动端 · 任务',
  css: MOBILE_CSS,
  body: `<div class="stage"><div class="phone">
    ${statusBar()}
    <div class="m-nav" style="height:52px;padding:0 16px">
      <div class="titles"><b style="font-size:21px">任务</b><span>字节示例科技</span></div>
      <div class="act"><button class="ibtn">${icon('search', 19)}</button><button class="ibtn">${icon('plus', 20)}</button>${avatar('林', '#0f766e', 'sm')}</div>
    </div>
    <div class="m-content">
      <div class="m-search">${icon('search', 14)}<span>搜索任务、对话与生成结果</span></div>
      <div class="m-seg"><div class="seg active">全部</div><div class="seg">进行中</div><div class="seg">待审批</div></div>

      <div class="m-sec-head"><span>进行中</span><span>2 项</span></div>
      <div class="m-group">
        <div class="m-row">
          <span class="lead"><span class="spin"></span></span>
          <div class="main"><div class="t">星海集团 Q4 续约风险分析</div><div class="s">深度研究 · 第 3/4 轮 · 2 分钟前</div></div>
          <span class="right">3/5 ${icon('chevRight', 15, 'chev')}</span>
        </div>
        <div class="m-row">
          <span class="lead">${icon('filePpt', 16)}</span>
          <div class="main"><div class="t">Q4 华东区续约风险汇报</div><div class="s">12 页 · 正在生成第 8 页 · 刚刚</div></div>
          <span class="right">68% ${icon('chevRight', 15, 'chev')}</span>
        </div>
      </div>

      <div class="m-sec-head"><span>待审批</span><span>1 项</span></div>
      <div class="m-group">
        <div class="m-row">
          <span class="lead" style="color:var(--amber)">${icon('clipboard', 16)}</span>
          <div class="main"><div class="t">导出 CRM 客户明细（脱敏）</div><div class="s">L3 · 合同审查助手 · 剩余 23 小时</div></div>
          ${icon('chevRight', 15, 'chev')}
        </div>
      </div>

      <div class="m-sec-head"><span>最近</span><span>查看全部</span></div>
      <div class="m-group">
        <div class="m-row" style="min-height:52px"><div class="main"><div class="t">合同审查：续约补充协议 v3</div><div class="s">合同审查助手 · 1 小时前</div></div>${icon('chevRight', 15, 'chev')}</div>
        <div class="m-row" style="min-height:52px"><div class="main"><div class="t">整理本周客户成功周报</div><div class="s">周报与汇报助手 · 昨天</div></div>${icon('chevRight', 15, 'chev')}</div>
        <div class="m-row" style="min-height:52px"><div class="main"><div class="t">差旅与费用报销制度查询</div><div class="s">企业知识 · 12 月 22 日</div></div>${icon('chevRight', 15, 'chev')}</div>
      </div>
    </div>
    ${tabBar('tasks')}
    <span class="home-ind"></span>
  </div></div>`,
});

const m2 = page({
  title: 'Quin Work 原生移动端 · 任务执行',
  css: MOBILE_CSS,
  body: `<div class="stage"><div class="phone">
    ${statusBar()}
    <div class="m-nav">
      <span class="back">${icon('chevLeft', 22)}</span>
      <div class="titles"><b>续约风险分析</b><span>运行中 · 步骤 3/5 · 已同步桌面端</span></div>
      <div class="act"><button class="ibtn">${icon('more', 19)}</button></div>
    </div>
    <div class="m-content">
      <div class="m-msg-wrap"><div class="m-user">请分析星海集团 Q4 续约风险，重点看近 90 天客户成功记录、使用率、未关闭工单和竞品动态。</div></div>
      <div class="m-as-meta"><b>Quin Agent</b><span>Qwen3-235B</span><span>·</span><span>2m 14s</span></div>
      <div class="m-plan">
        <div class="pr done">${icon('check', 13)} 理解任务与数据权限</div>
        <div class="pr done">${icon('check', 13)} 检索企业知识库</div>
        <div class="pr active"><span class="spin"></span> 查询 CRM 续约记录与工单</div>
        <div class="pr">${icon('circle', 13)} 生成汇报材料</div>
      </div>
      <div class="m-tool">${icon('database', 15)}<div class="tt">CRM 查询 · 星海集团</div><span class="ts">执行中</span>${icon('chevRight', 14, 'chev')}</div>
      <div class="m-answer">
        <p>星海集团 Q4 续约风险为 <b>中高</b>。产品使用率稳定，但近 60 天有 3 个未关闭 P1 工单，且竞品在采购窗口前进行了两次拜访<span class="cite">1</span><span class="cite">2</span><span class="cite">3</span>。</p>
        <p>建议在 12 月 30 日前完成工单修复承诺与高层拜访；若未在 1 月 5 日前闭环，续约概率将进一步下降<span class="cite">4</span>。</p>
      </div>
      <div class="m-approval">
        <div class="ah">${icon('shield', 14)} 需要审批：读取 CRM 客户使用明细<span class="lbl">L3</span></div>
        <div class="as">星海集团 · 12,480 条记录 · 脱敏 · 等待管理员确认</div>
      </div>
      <div class="m-art">
        <span class="fi">PPTX</span>
        <div style="flex:1;min-width:0"><div class="an">Q4 华东区续约风险汇报.pptx</div><div class="am">12 页 · 正在生成第 8 页 · 68%</div><div class="m-progress"><i style="width:68%"></i></div></div>
      </div>
    </div>
    <div class="m-composer">
      <span class="ibtn">${icon('plus', 19)}</span>
      <div class="m-input">继续输入，或 @ 引用…</div>
      <span class="ibtn">${icon('mic', 18)}</span>
      <span class="m-send">${icon('arrowUp', 16)}</span>
    </div>
    <span class="home-ind"></span>
  </div></div>`,
});

const m3 = page({
  title: 'Quin Work 原生移动端 · 审批详情',
  css: MOBILE_CSS,
  body: `<div class="stage"><div class="phone">
    ${statusBar()}
    <div class="m-nav">
      <span class="back">${icon('chevLeft', 22)}</span>
      <div class="titles"><b>审批详情</b></div>
      <div class="act"><button class="ibtn">${icon('more', 19)}</button></div>
    </div>
    <div class="m-content p16">
      <div class="m-detail-head">
        <span class="kicker">L3 高风险操作</span>
        <h2>导出 CRM 客户明细（脱敏）</h2>
        <span class="meta">星海集团 · 合同审查助手 · 剩余 23 小时 14 分</span>
      </div>
      <div class="m-sec-head" style="padding-top:2px"><span>操作范围</span></div>
      <div class="m-list">
        <div class="m-kv"><span class="k">客户</span><span class="v strong">星海集团</span></div>
        <div class="m-kv"><span class="k">记录数</span><span class="v">12,480 条 · 近 90 天</span></div>
        <div class="m-kv"><span class="k">允许字段</span><span class="v">合同金额、续约日期、工单摘要</span></div>
        <div class="m-kv"><span class="k">禁止字段</span><span class="v neg">附件、联系人手机号、备注</span></div>
      </div>
      <div class="m-sec-head" style="padding-top:2px"><span>策略校验</span><span>4 项通过</span></div>
      <div class="m-list">
        <div class="m-check">${icon('checkCircle', 14)}<span class="lab">数据脱敏</span><span class="val">已启用</span></div>
        <div class="m-check">${icon('checkCircle', 14)}<span class="lab">字段最小化</span><span class="val">5 个必要字段</span></div>
        <div class="m-check">${icon('checkCircle', 14)}<span class="lab">外部发送</span><span class="val">未检测到</span></div>
        <div class="m-check">${icon('checkCircle', 14)}<span class="lab">审批要求</span><span class="val">管理员 + 二次验证</span></div>
      </div>
      <div class="m-sec-head" style="padding-top:2px"><span>证据与上下文</span><span>2 条</span></div>
      <div class="m-list">
        <div class="m-evidence"><span class="ty">RAG</span><span class="et">星海集团 2026 Q3 客户成功复盘 · p.12</span>${icon('chevRight', 14, 'chev')}</div>
        <div class="m-evidence"><span class="ty">Wiki</span><span class="et">星海集团续约风险 · 主题页</span>${icon('chevRight', 14, 'chev')}</div>
      </div>
      <div class="m-sec-head" style="padding-top:2px"><span>发起信息</span></div>
      <div class="m-list">
        <div class="m-kv"><span class="k">发起人</span><span class="v">Quin Agent · 合同审查助手</span></div>
        <div class="m-kv"><span class="k">运行 ID</span><span class="v">run_01J8F3…</span></div>
        <div class="m-kv"><span class="k">有效期至</span><span class="v">12 月 27 日 10:12</span></div>
      </div>
    </div>
    <div class="m-foot">
      <div class="hint">${icon('lock', 12)} 同意前需通过 Face ID / 设备口令验证</div>
      <div class="btns"><span class="btn deny">拒绝</span><span class="btn allow">同意并继续</span></div>
    </div>
    <span class="home-ind"></span>
  </div></div>`,
});

export const mobileScreens = [
  { id: 'mobile-tasks', title: '原生移动端 · 任务', html: m1, viewport: { width: 430, height: 900 } },
  { id: 'mobile-run', title: '原生移动端 · 任务执行', html: m2, viewport: { width: 430, height: 900 } },
  { id: 'mobile-approval', title: '原生移动端 · 审批详情', html: m3, viewport: { width: 430, height: 900 } },
];