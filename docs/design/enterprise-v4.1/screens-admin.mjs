import { LOGO, icon, avatar } from './icons.mjs';
import { page, BASE_TOKENS } from './styles-desktop.mjs';

const ADMIN_CSS = `
:root{--a-bg:#f5f6f7;--a-panel:#ffffff;--a-header:#ffffff;--a-border:#e5e7eb;--a-border2:#d9dde3;--a-fg:#1f2329;--a-fg2:#646a73;--a-fg3:#7c828c;--a-accent:#1677ff;--a-accent-hover:#4096ff;--a-accent-bg:#e8f3ff;--a-hover:#f2f3f5;--a-selected:#e8f3ff}
:root[data-theme="dark"]{--a-bg:#141414;--a-panel:#1d1d1d;--a-header:#1a1a1a;--a-border:#2f2f2f;--a-border2:#3b3b3b;--a-fg:#e6e6e6;--a-fg2:#a6a6a6;--a-fg3:#8a8a8a;--a-accent:#3c89e8;--a-accent-hover:#5ea2f0;--a-accent-bg:rgba(60,137,232,.14);--a-hover:#252525;--a-selected:rgba(60,137,232,.14)}
body{background:var(--a-bg);color:var(--a-fg);font-size:13px}
.admin-app{width:100vw;height:100vh;display:flex;flex-direction:column;overflow:hidden;background:var(--a-bg)}
.a-header{height:48px;flex:none;background:var(--a-header);border-bottom:1px solid var(--a-border);display:flex;align-items:center;padding:0 16px;gap:12px}
.a-brand{display:flex;align-items:center;gap:8px;padding-right:12px;border-right:1px solid var(--a-border);height:24px}
.a-brand img{width:22px;height:22px;border-radius:5px}
.a-brand b{font-size:14px;font-weight:600;letter-spacing:-.01em}
.a-brand .env{font-size:11px;color:var(--a-fg3);font-weight:400}
.a-org{height:30px;display:inline-flex;align-items:center;gap:6px;padding:0 8px;border-radius:4px;font-size:12px;color:var(--a-fg)}
.a-org:hover{background:var(--a-hover)}
.a-org .ic{color:var(--a-fg3)}
.a-search{width:230px;height:30px;margin-left:auto;display:flex;align-items:center;gap:6px;padding:0 8px;border:1px solid var(--a-border);border-radius:4px;background:var(--a-bg);color:var(--a-fg3);font-size:12px}
.a-search .kbd{margin-left:auto;font-size:10px;border:1px solid var(--a-border);border-radius:3px;padding:0 4px;background:var(--a-panel)}
.a-head-btn{width:30px;height:30px;border-radius:4px;display:inline-flex;align-items:center;justify-content:center;color:var(--a-fg2);position:relative}
.a-head-btn:hover{background:var(--a-hover)}
.a-head-btn .reddot{position:absolute;right:5px;top:5px;width:6px;height:6px;border-radius:50%;background:#f56c6c;border:1px solid var(--a-header)}
.a-user{display:flex;align-items:center;gap:7px;padding:0 4px;font-size:12px;color:var(--a-fg)}
.a-user .avatar{width:24px;height:24px;font-size:10px}
.a-body{flex:1;min-height:0;display:flex}
.a-side{width:216px;flex:none;background:var(--a-panel);border-right:1px solid var(--a-border);padding:10px 8px;display:flex;flex-direction:column;gap:2px;overflow:hidden}
.a-group-label{font-size:11px;color:var(--a-fg3);padding:10px 8px 4px;line-height:1.3}
.a-nav{height:32px;display:flex;align-items:center;gap:8px;padding:0 8px;border-radius:4px;font-size:13px;color:var(--a-fg);width:100%;text-align:left}
.a-nav:hover{background:var(--a-hover)}
.a-nav .ic{color:var(--a-fg2);width:15px;height:15px}
.a-nav.active{background:var(--a-accent-bg);color:var(--a-accent);font-weight:500}
.a-nav.active .ic{color:var(--a-accent)}
.a-nav .n{margin-left:auto;font-size:11px;color:var(--a-fg3);font-weight:400}
.a-side-foot{margin-top:auto;padding:10px 8px 4px;border-top:1px solid var(--a-border);font-size:11px;color:var(--a-fg3);display:flex;align-items:center;gap:6px}
.a-side-foot .dot{width:6px;height:6px;border-radius:50%;background:#52c41a}
.a-main{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;padding:14px 20px 16px;gap:10px}
.a-crumb{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--a-fg3);line-height:16px}
.a-crumb .ic{width:12px;height:12px}
.a-page-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.a-page-head h1{margin:0;font-size:20px;font-weight:600;line-height:28px;color:var(--a-fg);letter-spacing:-.01em}
.a-page-head p{margin:3px 0 0;font-size:12px;color:var(--a-fg2);line-height:18px}
.a-actions{display:flex;align-items:center;gap:8px;padding-top:2px}
.abtn{height:32px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 12px;border-radius:4px;border:1px solid var(--a-border);background:var(--a-panel);color:var(--a-fg);font-size:13px;font-weight:400;white-space:nowrap}
.abtn:hover{border-color:var(--a-accent);color:var(--a-accent)}
.abtn.primary{background:var(--a-accent);border-color:var(--a-accent);color:#fff}
.abtn.primary:hover{background:var(--a-accent-hover);border-color:var(--a-accent-hover);color:#fff}
.abtn .ic{width:14px;height:14px}
.a-tabs{height:36px;display:flex;align-items:stretch;gap:22px;border-bottom:1px solid var(--a-border)}
.a-tab{position:relative;display:inline-flex;align-items:center;font-size:13px;color:var(--a-fg2);padding:0 0 1px}
.a-tab.active{color:var(--a-accent);font-weight:500}
.a-tab.active:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;background:var(--a-accent)}
.a-filters{background:var(--a-panel);border:1px solid var(--a-border);border-radius:4px;padding:10px 12px;display:flex;align-items:center;gap:10px;flex-wrap:nowrap}
.a-field{height:32px;display:flex;align-items:center;gap:6px;border:1px solid var(--a-border);border-radius:4px;background:var(--a-panel);padding:0 8px;font-size:12px;color:var(--a-fg2);white-space:nowrap}
.a-field .ic{width:14px;height:14px;color:var(--a-fg3)}
.a-field input{border:0;outline:0;background:transparent;width:170px;font-size:12px;color:var(--a-fg)}
.a-field input::placeholder{color:var(--a-fg3)}
.a-field .val{color:var(--a-fg);min-width:58px}
.a-field .chev{width:12px;height:12px;color:var(--a-fg3);margin-left:4px}
.a-filter-actions{margin-left:auto;display:flex;align-items:center;gap:8px}
.a-sync{font-size:11px;color:var(--a-fg3);margin-right:4px}
.a-grid{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:10px}
.a-panel{background:var(--a-panel);border:1px solid var(--a-border);border-radius:4px;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.a-panel-head{height:42px;flex:none;border-bottom:1px solid var(--a-border);display:flex;align-items:center;padding:0 12px;gap:8px}
.a-panel-head b{font-size:13px;font-weight:500;color:var(--a-fg)}
.a-panel-head .cnt{font-size:12px;color:var(--a-fg3)}
.a-panel-head .right{margin-left:auto;display:flex;align-items:center;gap:4px}
.a-table-wrap{flex:1;min-height:0;overflow:hidden}
.at{width:100%;border-collapse:collapse;table-layout:fixed;font-size:12.5px}
.at thead th{height:36px;background:var(--a-bg);border-bottom:1px solid var(--a-border);text-align:left;font-weight:500;font-size:12px;color:var(--a-fg2);padding:0 10px;white-space:nowrap}
.at tbody td{height:50px;border-bottom:1px solid var(--a-border);padding:0 10px;vertical-align:middle;color:var(--a-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.at tbody tr:hover td{background:var(--a-hover)}
.at tbody tr.selected td{background:var(--a-selected)}
.at tbody tr:last-child td{border-bottom:0}
.c-user{display:flex;align-items:center;gap:8px;min-width:0}
.c-user .avatar{width:28px;height:28px;font-size:11px}
.c-user .nm{font-size:13px;color:var(--a-fg);font-weight:500;line-height:1.3}
.c-user .em{font-size:11.5px;color:var(--a-fg3);line-height:1.3;margin-top:1px}
.c-status{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--a-fg2)}
.c-status .dot{width:6px;height:6px;border-radius:50%}
.c-status.green .dot{background:#52c41a}.c-status.amber .dot{background:#faad14}.c-status.gray .dot{background:#bfbfbf}
.c-link{color:var(--a-accent);font-size:12px;margin-right:10px}
.c-more{color:var(--a-fg3);font-size:12px}
.c-role{font-size:12px;color:var(--a-fg2)}
.at th:nth-child(1),.at td:nth-child(1){width:28%}
.at th:nth-child(2),.at td:nth-child(2){width:16%}
.at th:nth-child(3),.at td:nth-child(3){width:15%}
.at th:nth-child(4),.at td:nth-child(4){width:11%}
.at th:nth-child(5),.at td:nth-child(5){width:15%}
.at th:nth-child(6),.at td:nth-child(6){width:15%}
.a-pager{height:42px;flex:none;border-top:1px solid var(--a-border);display:flex;align-items:center;justify-content:space-between;padding:0 12px;font-size:12px;color:var(--a-fg2)}
.a-pages{display:flex;align-items:center;gap:4px}
.a-page{min-width:26px;height:26px;padding:0 6px;border:1px solid var(--a-border);border-radius:3px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;color:var(--a-fg2);background:var(--a-panel)}
.a-page.active{border-color:var(--a-accent);color:var(--a-accent)}
.a-detail{min-height:0;overflow:hidden;display:flex;flex-direction:column}
.a-detail-head{height:42px;flex:none;border-bottom:1px solid var(--a-border);display:flex;align-items:center;justify-content:space-between;padding:0 12px}
.a-detail-head b{font-size:13px;font-weight:500}
.a-detail-body{flex:1;min-height:0;padding:12px 14px 0;overflow:hidden;display:flex;flex-direction:column;gap:10px}
.d-profile{display:flex;align-items:center;gap:10px}
.d-profile .avatar{width:40px;height:40px;font-size:14px}
.d-profile .nm{font-size:15px;font-weight:600;color:var(--a-fg);line-height:1.3}
.d-profile .em{font-size:12px;color:var(--a-fg3);margin-top:2px}
.d-sec{border-top:1px solid var(--a-border);padding-top:10px}
.d-sec h4{margin:0 0 6px;font-size:12px;font-weight:500;color:var(--a-fg)}
.d-kv{display:grid;grid-template-columns:72px 1fr;row-gap:5px;column-gap:8px;font-size:11.5px;line-height:1.45}
.d-kv .k{color:var(--a-fg3)}
.d-kv .v{color:var(--a-fg);min-width:0;word-break:break-word}
.d-tags{display:flex;gap:6px;flex-wrap:wrap}
.d-tag{height:22px;display:inline-flex;align-items:center;padding:0 6px;border-radius:2px;background:var(--a-bg);border:1px solid var(--a-border);font-size:11.5px;color:var(--a-fg2)}
.d-note{font-size:11px;color:var(--a-fg3);line-height:1.45;margin-top:4px}
.a-detail-foot{flex:none;border-top:1px solid var(--a-border);padding:10px 12px;display:flex;align-items:center;gap:8px}
.a-detail-foot .abtn{flex:1}
`;
const aNav = (ic, label, active = false, n = '') => `<button class="a-nav ${active ? 'active' : ''}">${icon(ic, 15)}<span>${label}</span>${n ? `<span class="n">${n}</span>` : ''}</button>`;

const rows = [
  ['林', '#0f766e', '林知远', 'lin.zhiyuan@example.com', '产品与研发', '部门管理员', 'green', '正常', '10:42 · 上海', true],
  ['周', '#6d28d9', '周明远', 'zhou.mingyuan@example.com', '信息技术', '超级管理员', 'green', '正常', '09:18 · 上海', false],
  ['陈', '#0369a1', '陈雨桐', 'chen.yutong@example.com', '产品与研发', '成员', 'green', '正常', '10:36 · 杭州', false],
  ['许', '#b45309', '许嘉木', 'xu.jiamu@example.com', '产品与研发', '开发者', 'green', '正常', '10:21 · 上海', false],
  ['沈', '#be185d', '沈佳宁', 'shen.jianing@example.com', '产品与研发', '成员', 'gray', '未激活', '—', false],
  ['赵', '#334155', '赵一鸣', 'zhao.yiming@example.com', '数据平台', '成员', 'amber', '已暂停', '12-20 · 北京', false],
  ['高', '#0f766e', '高若曦', 'gao.ruoxi@example.com', '法务与合规', '知识审核员', 'green', '正常', '09:56 · 上海', false],
];

const adminHtml = page({
  title: 'Quin Work 企业管理后台',
  css: ADMIN_CSS,
  body: `<div class="admin-app">
    <header class="a-header">
      <div class="a-brand"><img src="${LOGO}" alt="Quin Work"><b>Quin Work 企业管理后台</b></div>
      <button class="a-org">${icon('building', 14)} 字节示例科技 · 生产环境 ${icon('chevDown', 12)}</button>
      <div class="a-search">${icon('search', 14)}<span>搜索成员、角色、权限</span><span class="kbd">⌘K</span></div>
      <button class="a-head-btn">${icon('bookOpen', 16)}</button>
      <button class="a-head-btn">${icon('bell', 16)}<span class="reddot"></span></button>
      <div style="width:1px;height:20px;background:var(--a-border)"></div>
      <button class="a-user">${avatar('周', '#6d28d9')}<span>周明远</span>${icon('chevDown', 12)}</button>
    </header>
    <div class="a-body">
      <aside class="a-side">
        ${aNav('layout', '概览')}
        <div class="a-group-label">组织与权限</div>
        ${aNav('users', '成员管理', true)}
        ${aNav('key', '角色与权限')}
        ${aNav('lock', '身份源（SSO/SCIM）')}
        ${aNav('phone', '设备管理')}
        <div class="a-group-label">知识与模型</div>
        ${aNav('bookText', '知识库治理')}
        ${aNav('sparkles', '模型网关')}
        <div class="a-group-label">能力与自动化</div>
        ${aNav('bot', '智能体与能力')}
        ${aNav('blocks', '技能与 MCP')}
        ${aNav('calendar', '自动化')}
        ${aNav('clipboard', '审批策略')}
        <div class="a-group-label">安全与平台</div>
        ${aNav('shield', '审计日志')}
        ${aNav('barChart', '用量与成本')}
        ${aNav('activity', '系统运行')}
        ${aNav('settings', '设置与许可')}
        <div class="a-side-foot"><span class="dot"></span>系统运行正常 · v4.1.0</div>
      </aside>
      <main class="a-main">
        <div class="a-crumb">组织与权限 ${icon('chevRight', 12)} 成员管理</div>
        <div class="a-page-head">
          <div><h1>成员管理</h1><p>管理企业成员、部门归属、角色与资源访问范围。成员变更会实时同步到桌面端与移动端。</p></div>
          <div class="a-actions"><button class="abtn">${icon('download', 14)} 导出</button><button class="abtn primary">${icon('userPlus', 14)} 邀请成员</button></div>
        </div>
        <div class="a-tabs"><span class="a-tab active">成员</span><span class="a-tab">角色</span><span class="a-tab">身份源</span><span class="a-tab">设备</span></div>
        <div class="a-filters">
          <div class="a-field">${icon('search', 14)}<input placeholder="搜索姓名、邮箱或手机号" value=""></div>
          <div class="a-field"><span class="val">全部部门</span>${icon('chevDown', 12, 'chev')}</div>
          <div class="a-field"><span class="val">全部角色</span>${icon('chevDown', 12, 'chev')}</div>
          <div class="a-field"><span class="val">全部状态</span>${icon('chevDown', 12, 'chev')}</div>
          <button class="abtn primary" style="height:32px">查询</button><button class="abtn" style="height:32px">重置</button>
          <div class="a-filter-actions"><span class="a-sync">SCIM 已同步 · 4 分钟前</span><button class="a-head-btn" style="width:28px;height:28px">${icon('refresh', 14)}</button></div>
        </div>
        <div class="a-grid">
          <section class="a-panel">
            <div class="a-panel-head"><b>成员列表</b><span class="cnt">共 1,286 人</span><div class="right"><button class="a-head-btn" style="width:28px;height:28px">${icon('sliders', 14)}</button></div></div>
            <div class="a-table-wrap">
              <table class="at">
                <thead><tr><th>成员</th><th>部门</th><th>角色</th><th>状态</th><th>最近登录</th><th>操作</th></tr></thead>
                <tbody>
                  ${rows.map(([ch, color, name, email, dept, role, tone, status, login, selected]) => `<tr class="${selected ? 'selected' : ''}">
                    <td><div class="c-user">${avatar(ch, color)}<div style="min-width:0"><div class="nm truncate">${name}</div><div class="em truncate">${email}</div></div></div></td>
                    <td>${dept}</td>
                    <td><span class="c-role">${role}</span></td>
                    <td><span class="c-status ${tone}"><i class="dot"></i>${status}</span></td>
                    <td style="color:var(--a-fg2)">${login}</td>
                    <td><span class="c-link">编辑</span><span class="c-more">${icon('more', 14)}</span></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
            <div class="a-pager"><span>共 1,286 条记录，当前显示 1–20 条</span><div class="a-pages"><span class="a-page">${icon('chevLeft', 12)}</span><span class="a-page active">1</span><span class="a-page">2</span><span class="a-page">3</span><span class="a-page">…</span><span class="a-page">65</span><span class="a-page">${icon('chevRight', 12)}</span><span class="a-field" style="height:26px;margin-left:6px">20 条/页 ${icon('chevDown', 11, 'chev')}</span></div></div>
          </section>
          <aside class="a-panel a-detail">
            <div class="a-detail-head"><b>成员详情</b><button class="a-head-btn" style="width:26px;height:26px">${icon('x', 14)}</button></div>
            <div class="a-detail-body">
              <div class="d-profile">${avatar('林', '#0f766e', 'lg')}<div><div class="nm">林知远</div><div class="em">lin.zhiyuan@example.com</div><div class="c-status green" style="margin-top:5px"><i class="dot"></i>正常</div></div></div>
              <div class="d-sec"><h4>基本信息</h4><div class="d-kv">
                <span class="k">部门</span><span class="v">产品与研发 / 企业平台</span>
                <span class="k">职位</span><span class="v">产品负责人</span>
                <span class="k">员工号</span><span class="v">E-10248</span>
                <span class="k">汇报对象</span><span class="v">周明远</span>
              </div></div>
              <div class="d-sec"><h4>角色与数据范围</h4><div class="d-tags"><span class="d-tag">部门管理员</span><span class="d-tag">知识维护员</span><span class="d-tag">开发者</span></div><div class="d-note">数据范围：产品与研发；可管理团队知识库、发布团队智能体、审批 L2 操作。</div></div>
              <div class="d-sec"><h4>资源访问</h4><div class="d-kv">
                <span class="k">知识库</span><span class="v">3 个（含 1 个可维护）</span>
                <span class="k">模型</span><span class="v">Qwen3-235B、GPT-5（授权）</span>
              </div></div>
              <div class="d-sec"><h4>安全状态</h4><div class="d-kv">
                <span class="k">MFA</span><span class="v">已开启（WebAuthn）</span>
                <span class="k">设备</span><span class="v">Windows 桌面端、iPhone 15</span>
                <span class="k">最近登录</span><span class="v">今天 10:42 · 上海 · 10.12.3.41</span>
              </div></div>
            </div>
            <div class="a-detail-foot"><button class="abtn">${icon('edit', 14)} 编辑成员</button><button class="abtn">更多操作</button></div>
          </aside>
        </div>
      </main>
    </div>
  </div>`,
});

export const adminScreens = [
  { id: 'admin-console', title: '企业管理后台 · 成员与权限', html: adminHtml, viewport: { width: 1440, height: 900 } },
];