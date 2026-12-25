import { page, icon, avatar, badge, progress, mobileFrame } from './ui-kit.mjs';

const m01 = page({
  title: 'Quin Work Mobile · 首页',
  body: mobileFrame({
    tab: 'home',
    title: '下午好，林知远',
    sub: '字节示例科技 · 客户成功',
    actions: `<button class="btn icon sm btn-ghost">${icon('bell', 17)}</button>${avatar('林', '#0f766e', 'sm')}`,
    body: `
      <div class="m-ask">
        <div class="ph">问企业知识，或交办一个任务…<br>例如：分析星海集团续约风险</div>
        <div class="m-chips mt8">
          <span class="m-chip">${icon('flask', 12)} 深度研究</span>
          <span class="m-chip">${icon('file', 12)} 生成 PPT</span>
          <span class="m-chip">${icon('bookOpen', 12)} 查制度</span>
        </div>
        <div class="row between mt10"><div class="row gap6"><span class="m-chip" style="border-style:dashed">${icon('paperclip', 12)} 附件</span><span style="color:var(--fg3)">${icon('mic', 16)}</span></div><span class="btn sm btn-primary" style="height:30px;border-radius:99px;padding:0 13px">${icon('arrowRight', 13)} 发送</span></div>
      </div>

      <div class="grid4" style="gap:8px">
        ${[
          ['flask', '深度研究', 'brand'],
          ['book', '企业知识', 'teal'],
          ['inbox', '审批', 'amber'],
          ['file', '生成产物', 'violet'],
        ].map(([ic, label, tone]) => `<div class="m-card" style="padding:10px 6px;text-align:center;border-radius:12px"><span style="margin:0 auto;width:28px;height:28px;border-radius:8px;background:var(--${tone}-bg);color:var(--${tone});display:flex;align-items:center;justify-content:center">${icon(ic, 15)}</span><div style="font-size:10.5px;font-weight:600;margin-top:6px">${label}${label === '审批' ? ' · 2' : ''}</div></div>`).join('')}
      </div>

      <div class="row between"><div class="m-heading">进行中的任务</div><span class="xs fg3">查看全部</span></div>
      <div class="m-card">
        <div class="row gap9"><span style="width:30px;height:30px;border-radius:9px;background:var(--brand-bg);color:var(--brand);display:flex;align-items:center;justify-content:center">${icon('flask', 16)}</span><div class="grow"><div style="font-size:13px;font-weight:600">星海集团 Q4 续约风险与竞品策略</div><div class="xs fg3 mt2">深度研究 · 第 3/4 轮 · 18 个来源</div></div><span class="badge badge-brand">进行中</span></div>
        <div class="mt8">${progress(72, 'brand')}</div>
        <div class="row between mt6"><span class="xs fg3">2 分钟前同步 · 桌面端继续运行</span><span class="xs fg2 row gap4">${icon('file', 12)} 报告 72%</span></div>
      </div>
      <div class="m-card">
        <div class="row gap9"><span style="width:30px;height:30px;border-radius:9px;background:var(--violet-bg);color:var(--violet);display:flex;align-items:center;justify-content:center">${icon('bot', 16)}</span><div class="grow"><div style="font-size:13px;font-weight:600">合同审查：续约补充协议 v3</div><div class="xs fg3 mt2">合同审查助手 · 识别 4 项风险条款</div></div><span class="badge badge-amber">待复核</span></div>
      </div>

      <div class="row between"><div class="m-heading">需要你审批</div><span class="badge badge-amber">2 项</span></div>
      <div class="m-card" style="border-color:var(--amber-line);background:linear-gradient(180deg,var(--amber-bg),var(--panel) 75%)">
        <div class="row between"><span class="badge badge-amber">${icon('shield', 11)} L3 审批</span><span class="xs fg3">剩余 23h</span></div>
        <div style="font-size:13px;font-weight:600;margin-top:7px">导出 CRM 客户明细（脱敏）</div>
        <div class="xs fg2 mt4">来自「合同审查助手」· 星海集团 · 12,480 条记录</div>
        <div class="row gap6 mt10"><span class="btn sm btn-primary" style="flex:1">${icon('check', 13)} 同意</span><span class="btn sm btn-outline" style="flex:1">查看详情</span></div>
      </div>

    `,
  }),
});

const m02 = page({
  title: 'Quin Work Mobile · 任务运行与回答',
  body: mobileFrame({
    tab: 'tasks',
    hideTabs: true,
    title: '续约风险分析',
    sub: '运行中 · 已同步桌面端',
    actions: `<button class="btn icon sm btn-ghost">${icon('more', 17)}</button>`,
    body: `
      <div class="m-card" style="background:var(--panel2);border-radius:14px 14px 4px 14px;padding:10px 12px"><div class="m-tx" style="color:var(--fg)">请分析星海集团 Q4 续约风险，重点看近 90 天客户成功记录、使用率与竞品动态，并生成 12 页管理层汇报 PPT。</div></div>

      <div class="m-card">
        <div class="row between"><div class="row gap7"><span class="avatar sm" style="--av:#0284c7">Q</span><b style="font-size:12.5px">Quin Agent</b><span class="badge badge-brand">证据可追溯</span></div><span class="xs fg3">步骤 3/5</span></div>
        <div class="mt10" style="display:flex;flex-direction:column;gap:7px">
          ${[
            ['1', '理解任务与权限', 'done'],
            ['2', '检索企业知识', 'done'],
            ['3', '查询 CRM 与工单', 'active'],
            ['5', '生成汇报 PPT', 'wait'],
          ].map(([n, t, s]) => `<div class="row gap8"><span style="width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;background:${s === 'done' ? 'var(--green-bg)' : s === 'active' ? 'var(--brand)' : 'var(--panel3)'};color:${s === 'active' ? '#fff' : s === 'done' ? 'var(--green)' : 'var(--fg3)'}">${s === 'done' ? '✓' : n}</span><span style="font-size:12px;font-weight:${s === 'active' ? 650 : 500};color:${s === 'wait' ? 'var(--fg3)' : 'var(--fg)'}">${t}</span>${s === 'active' ? '<span class="badge badge-brand" style="margin-left:auto">进行中</span>' : ''}</div>`).join('')}
        </div>
      </div>

      <div class="m-card" style="border-color:var(--brand-line);background:linear-gradient(180deg,var(--brand-bg),var(--panel) 80%)">
        <div class="row gap8"><span class="badge badge-brand" style="height:22px">${icon('database', 12)} CRM 查询</span><span class="badge badge-green" style="margin-left:auto">只读 · 脱敏</span></div>
        <div class="xs fg2 mt6">正在读取星海集团近 90 天续约记录、产品使用率与未关闭工单…</div>
        <div class="mt8">${progress(65, 'brand')}</div>
      </div>

      <div class="m-card">
        <div class="row between"><b style="font-size:12.5px">初步发现</b><span class="badge badge-green">${icon('checkCircle', 10)} 已交叉验证</span></div>
        <div class="m-tx mt6" style="font-size:12px">星海集团 Q4 续约风险评级为 <b>中高</b>：产品活跃度稳定，但近 60 天出现 <b>3 个未关闭 P1 工单</b>，且竞品进行了两次定向拜访<span class="cite">1</span><span class="cite wiki">2</span><span class="cite graph">3</span>。</div>
        <div class="row gap6 mt8"><span class="badge badge-red">续约概率 64%</span><span class="badge badge-amber">ARR 影响 ¥128万</span><span class="badge badge-green">已交叉验证</span></div>
      </div>

      <div class="m-card" style="border-color:var(--violet-line)">
        <div class="row gap9"><span style="width:32px;height:38px;border-radius:8px;background:#d97706;color:#fff;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:800">PPTX</span><div class="grow"><div style="font-size:12.5px;font-weight:600">Q4 华东区续约风险汇报</div><div class="xs fg3 mt2">12 页 · 正在生成第 8 页</div></div><span class="badge badge-violet">68%</span></div>
        <div class="mt8">${progress(68, 'brand')}</div>
        <div class="row gap6 mt8"><span class="btn sm btn-outline" style="flex:1">${icon('eye', 13)} 预览</span><span class="btn sm btn-ghost">生成后通知</span></div>
      </div>
    `,
    footer: `<div class="row gap6"><span class="m-chip">${icon('sparkles', 11)} 调整产物</span><span class="m-chip">${icon('file', 11)} 再生成一版</span><span class="m-chip">${icon('share', 11)} 分享</span></div><div class="m-composer"><span class="ph">继续追问或补充要求…</span><span style="color:var(--fg3)">${icon('mic', 17)}</span><span style="width:28px;height:28px;border-radius:50%;background:var(--primary);color:var(--primary-fg);display:flex;align-items:center;justify-content:center">${icon('send', 14)}</span></div>`,
  }),
});

const m03 = page({
  title: 'Quin Work Mobile · 审批详情',
  body: mobileFrame({
    tab: 'inbox',
    hideTabs: true,
    title: '审批详情',
    sub: 'L3 · 高风险操作',
    actions: `<button class="btn icon sm btn-ghost">${icon('more', 17)}</button>`,
    body: `
      <div class="m-card" style="border-color:var(--red-line);background:linear-gradient(180deg,var(--red-bg),var(--panel) 85%)">
        <div class="row between"><span class="badge badge-red">${icon('shield', 11)} L3 高风险</span><span class="xs fg3">剩余 23h 14m</span></div>
        <div style="font-size:16px;font-weight:650;margin-top:8px;line-height:1.35">导出 CRM 客户明细（脱敏）</div>
        <div class="xs fg2 mt4">发起人：Quin Agent · 合同审查助手<br>任务：星海集团续约风险分析</div>
        <div class="row gap8 mt10"><span class="badge badge-amber">${icon('alert', 11)} 涉及批量数据</span><span class="badge">外部传输：否</span></div>
      </div>

      <div class="m-card">
        <div class="m-heading">操作范围</div>
        <div class="mt8" style="display:flex;flex-direction:column;gap:7px">
          <div class="row between xs"><span class="fg2">客户</span><span>星海集团</span></div>
          <div class="row between xs"><span class="fg2">记录数</span><span>12,480 条 · 最近 90 天</span></div>
          <div class="row between xs"><span class="fg2">允许字段</span><span>合同金额、续约日期、工单摘要</span></div>
          <div class="row between xs"><span class="fg2">禁止字段</span><span style="color:var(--red)">附件、联系人手机号、备注</span></div>
          <div class="row between xs"><span class="fg2">使用范围</span><span>仅本次生成，24 小时后自动删除</span></div>
        </div>
      </div>

      <div class="m-card">
        <div class="row between"><div class="m-heading">策略校验</div><span class="badge badge-green">${icon('check', 10)} 通过</span></div>
        <div class="mt8" style="display:flex;flex-direction:column;gap:7px">
          ${[
            ['数据脱敏', '已启用', 'green'],
            ['字段最小化', '仅 5 个必要字段', 'green'],
            ['外部发送', '未检测到', 'green'],
            ['审批策略', 'L3：管理员 + 二次验证', 'amber'],
          ].map(([k, v, tone]) => `<div class="row gap7"><span class="dot dot-${tone}" style="margin-top:5px"></span><span class="grow xs fg2">${k}</span><span class="xs" style="font-weight:550">${v}</span></div>`).join('')}
        </div>
      </div>

      <div class="m-card">
        <div class="row between"><span class="m-heading">证据与上下文</span><span class="badge">2 条</span></div>
        <div class="mt8" style="display:flex;flex-direction:column;gap:7px">
          <div class="row gap8"><span class="badge badge-teal" style="height:20px">RAG</span><div class="grow xs fg2">星海集团 2026 Q3 客户成功复盘 · p.12</div>${icon('chevronRight', 13)}</div>
          <div class="row gap8"><span class="badge badge-violet" style="height:20px">Wiki</span><div class="grow xs fg2">星海集团续约风险 · 主题页</div>${icon('chevronRight', 13)}</div>
        </div>
        <div class="muted-card mt8" style="padding:8px 9px"><div class="xs fg2">审批记录将包含：操作人、设备、时间、字段范围与 Agent 运行 ID，并写入企业审计日志。</div></div>
      </div>
    `,
    footer: `<div class="row gap6"><span class="xs fg3 row gap4" style="flex:1">${icon('lock', 12)} 需要 Face ID / 设备口令二次验证</span><span class="badge badge-red">L3</span></div><div class="row gap8"><span class="btn btn-outline" style="flex:1;height:38px">拒绝</span><span class="btn btn-primary" style="flex:1.5;height:38px">${icon('check', 14)} 同意并继续</span></div>`,
  }),
});

const m04 = page({
  title: 'Quin Work Mobile · 研究结果与证据',
  body: mobileFrame({
    tab: 'knowledge',
    title: '研究结果',
    sub: '星海集团 Q4 续约风险',
    actions: `<button class="btn icon sm btn-ghost">${icon('share', 17)}</button>`,
    body: `
      <div class="pill-tabs" style="width:100%;display:flex"><span class="tab active" style="flex:1;justify-content:center">摘要</span><span class="tab" style="flex:1;justify-content:center">证据 14</span><span class="tab" style="flex:1;justify-content:center">过程</span></div>
      <div class="m-card">
        <div class="row between"><span class="badge badge-brand">${icon('flask', 11)} 第 3/4 轮</span><span class="badge badge-green">置信度 86%</span></div>
        <div style="font-size:15px;font-weight:650;line-height:1.4;margin-top:8px">星海集团 Q4 续约风险评级：<span style="color:var(--amber)">中高</span></div>
        <div class="m-tx mt6" style="font-size:12px">产品使用率稳定，但 3 个未关闭 P1 工单与竞品两次拜访正在影响决策窗口。建议在 12 月 30 日前完成工单承诺与高层拜访<span class="cite">1</span><span class="cite wiki">2</span><span class="cite graph">3</span>。</div>
        <div class="row gap6 mt8"><span class="badge badge-red">续约 64%</span><span class="badge badge-amber">ARR ¥128万</span><span class="badge badge-teal">14 条证据</span></div>
      </div>

      <div class="row between"><div class="m-heading">关键发现</div><span class="xs fg3">3 条</span></div>
      <div class="m-card" style="padding:4px 11px">
        ${[
          ['red', '高', '3 个 P1 工单未关闭', '单点登录、权限同步与导出性能问题持续 11–34 天<span class="cite">1</span><span class="cite graph">4</span>'],
          ['amber', '中高', '竞品两次定向拜访', '竞品 A 在采购窗口前拜访客户采购与 IT 负责人<span class="cite ext">5</span>'],
          ['green', '机会', '核心使用率 78%', '126 名管理员日活，较上季度 +6%，迁移成本较高<span class="cite">2</span>'],
        ].map(([tone, label, title, desc], i) => `<div style="padding:8px 0;border-bottom:${i === 2 ? '0' : '1px solid var(--line)'}"><div class="row gap6"><span class="badge badge-${tone}">${label}</span><b style="font-size:12px">${title}</b></div><div class="xs fg2 mt4">${desc}</div></div>`).join('')}
      </div>

      <div class="row between"><div class="m-heading">关键来源</div><span class="xs fg3">18 个来源</span></div>
      <div class="m-card" style="padding:4px 11px">
        ${[
          ['RAG', 'teal', '星海集团 2026 Q3 客户成功复盘', 'p.12 · 内部'],
          ['Wiki', 'violet', '星海集团续约风险', '主题页 · 更新于 2 分钟前'],
        ].map(([t, tone, title, meta], i) => `<div class="row gap8" style="padding:8px 0;border-bottom:${i === 2 ? '0' : '1px solid var(--line)'}"><span class="badge badge-${tone}" style="width:36px;justify-content:center;height:20px;font-size:9px">${t}</span><div class="grow" style="min-width:0"><div style="font-size:11.5px;font-weight:550" class="truncate">${title}</div><div class="xs fg3 mt2">${meta}</div></div>${icon('chevronRight', 13)}</div>`).join('')}
      </div>
      <div class="row gap8"><span class="btn btn-outline" style="flex:1;height:36px">${icon('graph', 14)} 查看证据链</span><span class="btn btn-primary" style="flex:1;height:36px">${icon('file', 14)} 生成报告</span></div>
    `,
  }),
});

export const mobileScreens = [
  { id: 'm01-home', title: '原生移动端 · 首页', theme: 'light', html: m01 },
  { id: 'm02-run', title: '原生移动端 · 任务运行与回答', theme: 'light', html: m02 },
  { id: 'm03-approval', title: '原生移动端 · L3 审批', theme: 'light', html: m03 },
  { id: 'm04-research', title: '原生移动端 · 研究结果与证据', theme: 'light', html: m04 },
];