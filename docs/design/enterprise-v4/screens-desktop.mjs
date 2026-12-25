import { page, icon, avatar, badge, progress, sparkline, barChart, donut, desktopFrame, topbar, fileTile, bullet, miniGraph } from './ui-kit.mjs';

function stageLabel(step, total) {
  return `<span class="row gap6"><span class="dot dot-brand"></span><span>步骤 ${step}/${total}</span></span>`;
}

function taskRow({ iconName = 'chat', title, meta, status = '', tone = '', detail = '' }) {
  return `<div class="row gap10" style="padding:9px 2px;border-bottom:1px solid var(--line)">
    <span style="width:30px;height:30px;border-radius:8px;background:var(--panel2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;color:var(--fg2)">${icon(iconName, 15)}</span>
    <div class="grow" style="min-width:0"><div class="row gap6"><span class="truncate" style="font-size:12.5px;font-weight:550">${title}</span>${status ? badge(status, tone) : ''}</div>
      <div class="xs fg3 mt2 truncate">${meta}</div></div>
    <span class="xs fg3" style="white-space:nowrap">${detail}</span>
  </div>`;
}

const d01 = page({
  title: 'Quin Work · 首页指挥中心',
  body: desktopFrame({
    active: 'home',
    topbar: topbar({
      title: '首页',
      actions: `<span class="status-line"><span class="dot dot-green"></span>企业知识已同步 · 2 分钟前</span><button class="btn sm btn-outline">${icon('plus', 13)} 添加数据源</button>`,
    }),
    body: `<div style="height:100%;display:flex;flex-direction:column;gap:14px;min-height:0">
      <div class="between" style="align-items:flex-start">
        <div>
          <div class="row gap8"><span class="eyebrow">12 月 26 日 · 周五</span><span class="badge badge-brand">${icon('sparkles', 11)} 智能工作台</span></div>
          <div class="h1 mt6">上午好，林知远</div>
          <div class="sub mt4">今天想让 Quin Agent 帮你完成什么？知识、研究、文件与业务系统都在同一个工作区。</div>
        </div>
        <div class="row gap8" style="margin-top:4px">
          <button class="btn sm btn-outline">${icon('command', 13)} 命令面板 <span class="kbd">⌘K</span></button>
          <button class="btn sm btn-outline">${icon('clock', 13)} 最近访问</button>
        </div>
      </div>

      <div class="card pad" style="padding:14px 14px 11px;border-color:var(--border2)">
        <div class="row gap10" style="align-items:flex-start">
          <span class="avatar" style="--av:#0f766e;width:28px;height:28px">林</span>
          <div class="grow" style="font-size:13.5px;line-height:1.65;color:var(--fg2);padding-top:2px">分析 Q4 华东区续约风险，结合制度与客户资料，并生成 12 页管理层汇报 PPT<span style="display:inline-block;width:1px;height:15px;background:var(--fg);vertical-align:-2px;margin-left:2px"></span></div>
        </div>
        <div class="row between mt12" style="gap:10px">
          <div class="row gap6" style="flex-wrap:wrap">
            <span class="chip" style="height:26px;border-color:var(--brand-line);background:var(--brand-bg);color:var(--brand)">${icon('flask', 12)} 深度研究</span>
            <span class="chip" style="height:26px">${icon('file', 12)} 生成 PPT</span>
            <span class="chip" style="height:26px">${icon('bookOpen', 12)} 企业知识</span>
            <span class="chip" style="height:26px">${icon('database', 12)} 表格处理</span>
            <span class="chip" style="height:26px">${icon('calendar', 12)} 定时任务</span>
          </div>
          <div class="row gap6">
            <button class="btn icon sm btn-ghost">${icon('paperclip', 15)}</button>
            <button class="btn icon sm btn-ghost">${icon('mic', 15)}</button>
            <span class="chip" style="height:28px;font-size:11px">${icon('sparkles', 12)} 自动模型 · 高推理</span>
            <button class="btn sm btn-primary">${icon('arrowRight', 13)} 开始</button>
          </div>
        </div>
      </div>

      <div class="grid4">
        ${[
          ['flask', '深度研究', '多轮检索、交叉验证与引用溯源', '18 个来源可追溯', 'brand'],
          ['book', '企业知识', 'RAG · LLM Wiki · 知识图谱', '三引擎已就绪', 'teal'],
          ['file', '生成产物', '报告 · PPTX · 表格 · PDF', '可编辑与版本化', 'violet'],
          ['inbox', '审批中心', '敏感操作与自动任务待办', '2 项待处理', 'amber'],
        ].map(([ic, title, desc, foot, tone]) => `<div class="card pad12" style="padding:11px 12px">
          <div class="row between"><span class="badge badge-${tone}" style="width:28px;height:28px;padding:0;border-radius:8px">${icon(ic, 14)}</span>${icon('arrowUpRight', 14)}</div>
          <div class="title mt8">${title}</div><div class="xs fg3 mt2" style="line-height:1.5">${desc}</div><div class="xs fg2 mt6">${foot}</div>
        </div>`).join('')}
      </div>

      <div class="grid2" style="grid-template-columns:1.42fr 1fr;flex:1;min-height:0;gap:14px">
        <div class="card pad12" style="display:flex;flex-direction:column;min-height:0;padding:12px 14px">
          <div class="between"><div><b class="title">继续处理</b><span class="sub" style="margin-left:7px">4 个进行中</span></div><button class="btn sm btn-ghost">查看全部 ${icon('chevronRight', 13)}</button></div>
          <div class="mt6">
            ${taskRow({ iconName: 'flask', title: 'Q4 华东区续约风险与竞品策略', meta: '深度研究 · 3/4 轮 · 18 个来源 · 引用可追溯', status: '研究中', tone: 'brand', detail: '2 分钟前' })}
            ${taskRow({ iconName: 'file', title: '生成管理层续约汇报 PPT', meta: 'PPTX · 12 页 · 模板：企业深色汇报', status: '生成中 68%', tone: 'violet', detail: '刚刚' })}
            ${taskRow({ iconName: 'bot', title: '合同审查：星海集团续约补充协议 v3', meta: '合同审查助手 · 识别 4 项风险条款', status: '待复核', tone: 'amber', detail: '18 分钟前' })}
            ${taskRow({ iconName: 'calendar', title: '每日行业与竞品晨报', meta: '自动化 · 工作日 08:30 推送到企微与手机', status: '已启用', tone: 'green', detail: '今天 08:30' })}
          </div>
          <div class="muted-card pad10 mt8" style="display:flex;align-items:center;gap:9px;padding:8px 10px">
            <span class="badge badge-teal" style="height:22px">${icon('quote', 12)} 证据优先</span>
            <span class="xs fg2 grow truncate">所有研究结论都保留了 RAG 原文、Wiki 页面、图谱关系与外部信源依据。</span>
            <button class="btn sm btn-ghost">查看证据规则 ${icon('chevronRight', 12)}</button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px;min-height:0">
          <div class="card pad12" style="padding:11px 12px">
            <div class="between"><b class="title">常用智能体</b><button class="btn sm btn-ghost">全部 ${icon('chevronRight', 12)}</button></div>
            <div class="mt6" style="display:flex;flex-direction:column;gap:6px">
              ${[
                ['合同审查助手', '法务团队 · v2.3', '#1d4ed8', '合'],
                ['周报与汇报助手', '个人 · v1.8', '#6d28d9', '周'],
                ['竞品研究 Agent', '产品与研发 · v3.1', '#0f766e', '竞'],
              ].map(([n, m, c, ch]) => `<div class="row gap8"><span class="avatar sm" style="--av:${c}">${ch}</span><div class="grow"><div style="font-size:12px;font-weight:550">${n}</div><div class="xs fg3">${m}</div></div>${icon('chevronRight', 13)}</div>`).join('')}
            </div>
          </div>
          <div class="card pad12" style="flex:1;min-height:0;padding:11px 12px">
            <div class="between"><b class="title">本周概览</b><span class="badge badge-green">${icon('arrowUpRight', 10)} +18%</span></div>
            <div class="row gap12 mt8" style="align-items:flex-end">
              <div><div class="xs fg3">完成任务</div><div class="row gap4" style="align-items:baseline"><span style="font-size:21px;font-weight:650">28</span><span class="xs fg3">/ 31</span></div></div>
              <div class="grow">${sparkline([12, 16, 14, 21, 19, 26, 28], 'var(--brand)', 160, 34)}</div>
            </div>
            <div class="row between mt8 xs fg3"><span>知识命中率 <b class="fg" style="font-weight:600">92%</b></span><span>Token <b class="fg" style="font-weight:600">9.8M</b></span><span>节省 <b class="fg" style="font-weight:600">6.4h</b></span></div>
          </div>
          <div class="card pad12" style="padding:10px 12px;border-color:var(--amber-line);background:linear-gradient(180deg,var(--amber-bg),transparent)">
            <div class="between"><div class="row gap7"><span class="badge badge-amber" style="height:22px">${icon('alert', 12)} 2 项待办</span><span class="xs fg2">需要你的确认</span></div><button class="btn sm btn-ghost">处理 ${icon('arrowRight', 12)}</button></div>
            <div class="xs fg2 mt6">导出 CRM 客户明细（脱敏）· 等待审批 · 剩余 23 小时</div>
          </div>
        </div>
      </div>
    </div>`,
  }),
});

const d02 = page({
  title: 'Quin Work · 任务会话与执行过程',
  body: desktopFrame({
    active: 'chat',
    topbar: topbar({
      crumbs: ['Q4 华东区续约', '续约风险分析'],
      actions: `${badge('运行中 · 步骤 3/5', 'brand', true)}<button class="btn sm btn-outline">${icon('share', 13)} 分享</button><button class="btn sm btn-outline">${icon('pause', 13)} 暂停</button>`,
    }),
    body: `<div style="height:100%;display:flex;flex-direction:column;gap:10px;min-height:0">
      <div class="between">
        <div><b class="h2">分析 Q4 华东区续约风险，并生成管理层汇报材料</b><div class="row gap8 mt4"><span class="xs fg3">项目：Q4 华东区续约</span><span class="xs fg3">·</span><span class="xs fg3">Quin Agent</span><span class="badge badge-brand">${icon('sparkles', 10)} 深度研究</span></div></div>
        <div class="row gap6"><button class="btn sm btn-ghost">${icon('copy', 13)} 复制</button><button class="btn sm btn-ghost">${icon('edit', 13)} 编辑任务</button></div>
      </div>

      <div class="scroll" style="flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding-right:4px">
        <div class="row gap10" style="justify-content:flex-end">
          <div class="card" style="max-width:78%;padding:10px 12px;background:var(--panel2);border-radius:12px 12px 4px 12px;box-shadow:none"><div class="copy" style="color:var(--fg)">请分析星海集团 Q4 续约风险，重点看近 90 天客户成功记录、产品使用率、未关闭工单与竞品动态，最后生成一份 12 页管理层汇报 PPT。</div></div>
          <span class="avatar" style="--av:#0f766e">林</span>
        </div>

        <div class="row gap10" style="align-items:flex-start">
          <span class="avatar" style="--av:#0284c7;width:28px;height:28px">Q</span>
          <div class="grow" style="min-width:0">
            <div class="row gap8"><b style="font-size:13px">Quin Agent</b><span class="badge badge-brand">${icon('flask', 10)} 研究模式</span><span class="xs fg3">2m 14s</span><span class="badge badge-green">${icon('check', 10)} 证据可追溯</span></div>

            <div class="card mt8" style="padding:11px 12px">
              <div class="between"><div class="row gap8"><span class="badge badge-brand" style="height:22px">${icon('listChecks', 12)} 执行计划</span><b style="font-size:12px">5 个步骤 · 3 个已完成</b></div><span class="xs fg3">自动调整 1 次</span></div>
              <div class="mt8" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">
                ${[
                  ['1', '理解任务与权限', 'done'],
                  ['2', '检索企业知识', 'done'],
                  ['3', '查询 CRM 与工单', 'active'],
                  ['4', '外部竞品验证', 'wait'],
                  ['5', '生成汇报 PPT', 'wait'],
                ].map(([n, t, s]) => `<div style="padding:7px 8px;border:1px solid ${s === 'active' ? 'var(--brand-line)' : 'var(--border)'};border-radius:8px;background:${s === 'active' ? 'var(--brand-bg)' : 'var(--panel2)'}">
                  <div class="row gap5"><span style="width:16px;height:16px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;background:${s === 'done' ? 'var(--green-bg)' : s === 'active' ? 'var(--brand)' : 'var(--panel3)'};color:${s === 'active' ? '#fff' : s === 'done' ? 'var(--green)' : 'var(--fg3)'}">${s === 'done' ? '✓' : n}</span><span style="font-size:10.5px;font-weight:${s === 'active' ? 650 : 500};color:${s === 'wait' ? 'var(--fg3)' : 'var(--fg)'}">${t}</span></div>
                </div>`).join('')}
              </div>
            </div>

            <div class="mt8" style="display:flex;flex-direction:column;gap:6px">
              <div class="card" style="padding:8px 10px;display:flex;align-items:center;gap:8px"><span class="badge badge-teal" style="height:24px">${icon('bookOpen', 12)} 企业知识检索</span><div class="grow"><div style="font-size:12px;font-weight:550">已命中 14 个片段 · RAG 8 / Wiki 4 / 图谱 2</div><div class="xs fg3 mt2">制度与流程、客户成功知识库、星海集团项目资料</div></div><span class="xs fg3">完成</span>${icon('chevronRight', 13)}</div>
              <div class="card" style="padding:8px 10px;display:flex;align-items:center;gap:8px;border-color:var(--brand-line);background:var(--brand-bg)"><span class="badge badge-brand" style="height:24px">${icon('database', 12)} CRM 查询</span><div class="grow"><div style="font-size:12px;font-weight:550">正在查询星海集团近 90 天续约记录、工单与使用率</div><div class="xs fg3 mt2">连接器：Salesforce · 只读 · 字段级脱敏已启用</div></div><span class="badge badge-brand">${icon('loader', 10)} 执行中</span></div>
            </div>

            <div class="card mt8" style="padding:12px 14px">
              <div class="row between"><b class="title">初步发现</b><span class="badge badge-green">${icon('checkCircle', 11)} 交叉验证</span></div>
              <div class="copy mt6" style="color:var(--fg)">星海集团 Q4 续约风险评级为 <b>中高</b>：产品活跃度仍然稳定，但近 60 天出现 <b>3 个未关闭 P1 工单</b>，且竞品在采购决策窗口内进行了两次定向拜访<span class="cite">1</span><span class="cite wiki">2</span><span class="cite graph">3</span>。建议在 12 月 30 日前完成续约方案与高层拜访。</div>
              <div class="mt8" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
                <div class="muted-card" style="padding:8px 10px"><div class="xs fg3">续约概率（模型评估）</div><div class="row gap8 mt4"><span style="font-size:18px;font-weight:650">64%</span><span class="badge badge-amber">较上月 -9%</span></div></div>
                <div class="muted-card" style="padding:8px 10px"><div class="xs fg3">预计 ARR 影响</div><div class="row gap8 mt4"><span style="font-size:18px;font-weight:650">¥ 128 万</span><span class="badge badge-red">高风险</span></div></div>
              </div>
            </div>

            <div class="card mt8" style="padding:10px 12px;display:flex;align-items:center;gap:10px;border-color:var(--violet-line)">
              <span style="width:34px;height:38px;border-radius:8px;background:#d97706;color:#fff;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:800">PPTX</span>
              <div class="grow"><div style="font-size:12.5px;font-weight:600">Q4 华东区续约风险汇报 · 12 页</div><div class="row gap8 mt4"><span style="width:140px;display:block">${progress(68, 'brand')}</span><span class="xs fg3">正在生成第 8 页</span></div></div>
              <button class="btn sm btn-outline">${icon('eye', 13)} 预览</button><button class="btn sm btn-primary">${icon('file', 13)} 生成后下载</button>
            </div>

            <div class="card mt8" style="padding:10px 12px;border-color:var(--amber-line);background:linear-gradient(180deg,var(--amber-bg),transparent)">
              <div class="between"><div class="row gap8"><span class="badge badge-amber" style="height:22px">${icon('shield', 12)} 需要审批 · L2</span><b style="font-size:12.5px">导出 CRM 客户明细（脱敏）</b></div><span class="xs fg3">23h 后过期</span></div>
              <div class="xs fg2 mt6">范围：星海集团 · 允许字段：合同金额、续约日期、工单摘要 · 不允许下载附件与联系人手机号</div>
              <div class="row gap6 mt8"><button class="btn sm btn-primary">${icon('check', 13)} 同意并继续</button><button class="btn sm btn-outline">查看完整上下文</button><button class="btn sm btn-ghost">拒绝</button></div>
            </div>
          </div>
        </div>
      </div>

      <div class="card" style="padding:10px 12px;display:flex;align-items:center;gap:8px;border-color:var(--border2)">
        <button class="btn icon sm btn-ghost">${icon('plus', 15)}</button>
        <div class="grow fg3" style="font-size:12.5px">继续追问，或调整产物要求…</div>
        <span class="chip" style="height:26px;font-size:11px">${icon('sparkles', 12)} 自动模型</span>
        <button class="btn icon sm btn-ghost">${icon('paperclip', 15)}</button><button class="btn icon sm btn-ghost">${icon('mic', 15)}</button><button class="btn icon sm btn-primary">${icon('send', 14)}</button>
      </div>
    </div>`,
    context: `<div class="between"><h3>任务上下文</h3><button class="btn icon sm btn-ghost">${icon('more', 15)}</button></div>
      <div class="pill-tabs"><span class="tab active">进度</span><span class="tab">来源</span><span class="tab">产物</span></div>
      <div class="panel-block"><div class="panel-head"><b>运行进度</b><span>步骤 3 / 5</span></div>
        <div class="panel-body">
          <div class="row gap12" style="align-items:center">${donut(60, 'var(--brand)', 68, '60%')}<div class="grow"><div style="font-size:12px;font-weight:600">正在汇总结论</div><div class="xs fg2 mt2">已用 2m 14s · 预计剩余 1m 40s</div><div class="xs fg3 mt6">模型：自动路由 · 高推理</div></div></div>
          <div class="mt12" style="display:flex;flex-direction:column;gap:7px">
            ${[
              ['checkCircle', '理解任务与权限', '12s', 'done'],
              ['checkCircle', '检索企业知识', '38s', 'done'],
              ['activity', '查询 CRM 与工单', '进行中', 'active'],
              ['circle', '外部竞品验证', '待执行', 'wait'],
              ['circle', '生成汇报 PPT', '待执行', 'wait'],
            ].map(([ic, t, tm, s]) => `<div class="row gap8"><span style="color:${s === 'done' ? 'var(--green)' : s === 'active' ? 'var(--brand)' : 'var(--fg4)'}">${icon(ic, 14)}</span><span class="grow" style="font-size:11.5px;color:${s === 'wait' ? 'var(--fg3)' : 'var(--fg)'};font-weight:${s === 'active' ? 600 : 400}">${t}</span><span class="xs fg3">${tm}</span></div>`).join('')}
          </div>
        </div>
      </div>
      <div class="panel-block"><div class="panel-head"><b>已引用来源</b><span>14 个片段</span></div>
        <div class="panel-body" style="display:flex;flex-direction:column;gap:8px">
          ${[
            ['RAG', '星海集团 2026 Q3 客户成功复盘', 'p.12 · 内部', 'teal'],
            ['Wiki', '星海集团续约风险', '主题页 · 更新于今天', 'violet'],
            ['Graph', '星海集团 ↔ 竞品A ↔ Q4 采购', '2 条关系', 'amber'],
            ['CRM', '近 90 天工单与使用率', 'Salesforce · 只读', 'green'],
          ].map(([type, t, m, tone]) => `<div class="row gap8"><span class="badge badge-${tone}" style="width:36px;justify-content:center;height:20px;padding:0;font-size:9.5px">${type}</span><div class="grow" style="min-width:0"><div class="truncate" style="font-size:11.5px;font-weight:550">${t}</div><div class="xs fg3 mt2">${m}</div></div></div>`).join('')}
        </div>
      </div>
      <div class="panel-block"><div class="panel-head"><b>产物</b><span>自动版本化</span></div>
        <div class="panel-body" style="display:flex;flex-direction:column;gap:9px">
          ${fileTile('PPTX', '#d97706', 'Q4 华东区续约风险汇报', '12 页 · 生成中 68%')}
          ${fileTile('XLSX', '#15803d', '续约风险指标明细', '待生成 · 基于脱敏数据')}
          ${fileTile('MD', '#64748b', '研究摘要与证据清单', '已完成 · v2')}
        </div>
      </div>
      <div class="muted-card" style="padding:9px 10px"><div class="between"><span class="xs fg2">上下文用量</span><span class="xs fg3">68% · 136K / 200K</span></div><div class="mt6">${progress(68, 'brand')}</div><div class="xs fg3 mt6">已自动压缩 2 次，保留任务关键状态与引用。</div></div>`,
  }),
});
const d03 = page({
  title: 'Quin Work · 深度研究工作台',
  body: desktopFrame({
    active: 'flask',
    topbar: topbar({
      crumbs: ['深度研究', '华东区续约风险与竞品策略'],
      actions: `${badge('第 3 / 4 轮', 'brand', true)}<button class="btn sm btn-outline">${icon('share', 13)} 分享</button><button class="btn sm btn-primary">${icon('file', 13)} 生成管理层报告</button>`,
    }),
    body: `<div style="height:100%;display:flex;flex-direction:column;gap:12px;min-height:0">
      <div class="card pad12" style="padding:12px 14px">
        <div class="between" style="align-items:flex-start">
          <div class="grow">
            <div class="row gap8"><span class="badge badge-brand" style="height:22px">${icon('flask', 12)} 多轮深度研究</span><span class="xs fg3">研究编号 R-20261226-041</span><span class="badge badge-green">${icon('shield', 10)} 仅访问已授权知识</span></div>
            <div class="row gap8 mt8"><b class="h2">星海集团 Q4 续约风险与竞品替代策略研究</b></div>
            <div class="sub mt4">已融合企业知识（RAG / Wiki / 图谱）与外部公开信源，进行 3 轮迭代检索与交叉验证。</div>
          </div>
          <div class="row gap6"><button class="btn sm btn-outline">${icon('clock', 13)} 历史版本</button><button class="btn sm btn-outline">${icon('sliders', 13)} 研究设置</button></div>
        </div>
        <div class="row gap12 mt10" style="align-items:center">
          <div style="flex:1">${progress(72, 'brand')}</div>
          <div class="row gap12 xs fg2" style="white-space:nowrap"><span><b class="fg" style="font-weight:650">18</b> 个来源</span><span><b class="fg" style="font-weight:650">42</b> 个片段</span><span><b class="fg" style="font-weight:650">11</b> 项事实核验</span><span><b class="fg" style="font-weight:650">100%</b> 可引用</span></div>
        </div>
      </div>

      <div class="row between">
        <div class="pill-tabs"><span class="tab active">研究简报</span><span class="tab">证据链</span><span class="tab">检索过程</span><span class="tab">来源 (18)</span></div>
        <div class="row gap6"><span class="xs fg3">最后更新 12 秒前</span><span class="btn sm btn-outline">${icon('refresh', 13)} 继续研究</span></div>
      </div>

      <div class="grid3">
        ${[
          ['核心结论', '续约风险为「中高」', '近 90 天 3 个未关闭 P1 工单，竞品两次定向拜访；续约概率 64%，较上月 -9%。', 'red', 'quote'],
          ['关键窗口', '12 月 30 日前完成高层拜访', '采购决策窗口在 1 月第一周关闭，当前仅剩 4 个工作日准备方案。', 'amber', 'clock'],
          ['建议路径', '工单闭环 + 价值复盘 + 竞品对比', '先解决 P1 工单与 SLA 争议，再以 Q4 使用数据和 ROI 报告重建价值共识。', 'green', 'target'],
        ].map(([kicker, title, desc, tone, ic]) => `<div class="card pad12" style="border-top:3px solid var(--${tone});padding:11px 12px">
          <div class="between"><span class="xs fg3" style="display:flex;align-items:center;gap:5px">${icon(ic, 12)} ${kicker}</span><span class="badge badge-${tone}">高置信</span></div>
          <div class="title mt6">${title}</div><div class="xs fg2 mt4" style="line-height:1.6">${desc}</div>
        </div>`).join('')}
      </div>

      <div class="grid2" style="grid-template-columns:1.25fr .9fr;flex:1;min-height:0;gap:12px">
        <div class="card pad12" style="display:flex;flex-direction:column;min-height:0;padding:12px 14px">
          <div class="between"><b class="title">研究摘要</b><span class="badge badge-green">${icon('checkCircle', 10)} 已交叉验证</span></div>
          <div class="copy mt8" style="color:var(--fg2)">
            <b>1. 客户基本面仍然稳固。</b> 星海集团在过去 12 个月的核心模块使用率保持在 <b>78%</b>，日活管理员 126 人，较上季度提升 6%，产品替换成本较高<span class="cite">1</span><span class="cite wiki">2</span>。
          </div>
          <div class="copy mt8" style="color:var(--fg2)">
            <b>2. 风险集中在交付体验和采购窗口。</b> 近 60 天新增 3 个 P1 工单（单点登录、权限同步、导出性能），其中 2 个尚未给出明确修复时间；同时竞品 A 在 12 月 10 日和 12 月 18 日两次拜访客户采购与 IT 负责人<span class="cite ext">3</span><span class="cite graph">4</span>。
          </div>
          <div class="copy mt8" style="color:var(--fg2)">
            <b>3. 建议以「稳定交付 + 价值证明」组合推进续约。</b> 在 12 月 30 日前完成 P1 工单关闭承诺、提供 Q4 ROI 报告，并安排高层拜访；若工单在 1 月 5 日前未闭环，续约概率将进一步降至 <b>48%</b><span class="cite">5</span>。
          </div>
          <div class="muted-card mt10" style="padding:9px 10px;display:flex;align-items:center;gap:8px"><span class="badge badge-brand" style="height:22px">${icon('graph', 12)} 图谱发现</span><span class="xs fg2 grow">星海集团同时关联「竞品 A 试点」「采购合同 2027-01 到期」「华东区 Q4 续约」三个高风险实体。</span><button class="btn sm btn-ghost">查看关系 ${icon('chevronRight', 12)}</button></div>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px;min-height:0">
          <div class="card pad12" style="padding:11px 12px">
            <div class="between"><b class="title">交叉验证矩阵</b><span class="xs fg3">11 项关键事实</span></div>
            <table class="table mt6" style="font-size:11.5px">
              <thead><tr><th>关键事实</th><th>内部</th><th>外部</th><th>置信</th></tr></thead>
              <tbody>
                <tr><td>续约到期日 2027-01-15</td><td>${icon('check', 12)}</td><td>${icon('check', 12)}</td><td>${badge('高', 'green')}</td></tr>
                <tr><td>3 个未关闭 P1 工单</td><td>${icon('check', 12)}</td><td>—</td><td>${badge('高', 'green')}</td></tr>
                <tr><td>竞品 A 两次拜访</td><td>${icon('check', 12)}</td><td>${icon('check', 12)}</td><td>${badge('中高', 'brand')}</td></tr>
                <tr><td>Q4 使用率 78%</td><td>${icon('check', 12)}</td><td>—</td><td>${badge('高', 'green')}</td></tr>
              </tbody>
            </table>
          </div>
          <div class="card pad12" style="padding:11px 12px;flex:1">
            <div class="between"><b class="title">待验证与下一步</b><span class="badge badge-amber">2 项待确认</span></div>
            <div class="mt8" style="display:flex;flex-direction:column;gap:7px">
              ${bullet('确认 P1 工单的修复排期与客户沟通记录 <span class="cite wiki">2</span>', 'amber')}
              ${bullet('核对竞品 A 试点范围与报价策略 <span class="cite ext">3</span>', 'amber')}
              ${bullet('补充 2026 Q4 客户成功复盘中的 ROI 数据 <span class="cite">1</span>', 'teal')}
            </div>
            <div class="row gap6 mt10"><button class="btn sm btn-primary">${icon('file', 13)} 生成 12 页报告</button><button class="btn sm btn-outline">${icon('table', 13)} 导出证据表</button></div>
          </div>
        </div>
      </div>
    </div>`,
    context: `<div class="between"><h3>研究计划与来源</h3><button class="btn icon sm btn-ghost">${icon('more', 15)}</button></div>
      <div class="panel-block"><div class="panel-head"><b>迭代计划</b><span>3 / 4 轮</span></div>
        <div class="panel-body" style="display:flex;flex-direction:column;gap:8px">
          ${[
            ['1', '拆解问题与检索范围', '完成 · 4 个子问题', 'done'],
            ['2', '内部知识检索（RAG/Wiki/图谱）', '完成 · 11 个来源', 'done'],
            ['3', '外部搜索与跨源验证', '进行中 · 7 个来源', 'active'],
            ['4', '观点收敛与研究简报', '待执行', 'wait'],
          ].map(([n, t, m, s]) => `<div class="row gap8" style="align-items:flex-start"><span style="width:20px;height:20px;border-radius:50%;flex:none;display:inline-flex;align-items:center;justify-content:center;background:${s === 'done' ? 'var(--green-bg)' : s === 'active' ? 'var(--brand)' : 'var(--panel3)'};color:${s === 'active' ? '#fff' : s === 'done' ? 'var(--green)' : 'var(--fg3)'};font-size:10px;font-weight:700">${s === 'done' ? '✓' : n}</span><div class="grow"><div style="font-size:11.5px;font-weight:${s === 'active' ? 650 : 500};color:${s === 'wait' ? 'var(--fg3)' : 'var(--fg)'}">${t}</div><div class="xs fg3 mt2">${m}</div></div></div>`).join('')}
        </div>
      </div>
      <div class="panel-block" style="flex:1;min-height:0;display:flex;flex-direction:column"><div class="panel-head"><b>来源</b><div class="row gap4"><span class="tag">全部 18</span><span class="tag">内部 11</span><span class="tag">外部 7</span></div></div>
        <div class="panel-body scroll" style="flex:1;min-height:0;display:flex;flex-direction:column;gap:9px">
          ${[
            ['RAG', 'teal', '星海集团 2026 Q3 客户成功复盘', '内部 · p.12 · 12 月 20 日'],
            ['Wiki', 'violet', '星海集团续约风险', '内部 · 主题页 · 2 分钟前'],
            ['Graph', 'amber', '星海集团 ↔ 竞品 A ↔ 采购窗口', '内部 · 2 条关系 · 高置信'],
            ['Web', 'brand', '竞品 A 华东区企业客户案例更新', '外部 · 官网 · 12 月 18 日'],
            ['RAG', 'teal', 'SLA 与工单升级管理办法', '内部 · p.4 · 11 月 2 日'],
            ['Web', 'brand', '2027 企业协同软件采购趋势报告', '外部 · 行业媒体 · 12 月 15 日'],
          ].map(([type, tone, t, m]) => `<div class="row gap8" style="align-items:flex-start"><span class="badge badge-${tone}" style="width:34px;justify-content:center;height:20px;padding:0;font-size:9px">${type}</span><div class="grow" style="min-width:0"><div style="font-size:11.5px;font-weight:550;line-height:1.45">${t}</div><div class="xs fg3 mt2">${m}</div></div><span class="xs fg3">${icon('external', 12)}</span></div>`).join('')}
        </div>
      </div>
      <div class="muted-card" style="padding:9px 10px"><div class="row between xs fg2"><span>引用覆盖率</span><b class="fg">100%</b></div><div class="mt6">${progress(100, 'green')}</div><div class="xs fg3 mt6">所有结论均保留可点击证据；外部信源已标注采集时间与可信度。</div></div>`,
  }),
});

const d04 = page({
  title: 'Quin Work · 知识中心（RAG / LLM Wiki / 知识图谱）',
  body: desktopFrame({
    active: 'book',
    topbar: topbar({
      crumbs: ['知识中心', '客户成功知识库'],
      actions: `<div class="search" style="width:280px">${icon('search', 13)}<span>统一检索 RAG / Wiki / 图谱…</span><span class="kbd">⌘K</span></div><button class="btn sm btn-outline">${icon('plus', 13)} 添加数据源</button><button class="btn sm btn-primary">${icon('edit', 13)} 新建 Wiki 页面</button>`,
    }),
    body: `<div style="height:100%;display:grid;grid-template-columns:198px minmax(0,1fr) 296px;gap:14px;min-height:0">
      <div class="card" style="padding:11px 9px;display:flex;flex-direction:column;gap:8px;min-height:0">
        <div class="row gap4"><button class="btn sm btn-ghost" style="flex:1;justify-content:flex-start">${icon('database', 14)} 知识库</button><button class="btn sm btn-ghost" style="flex:1;justify-content:flex-start">${icon('link', 14)} 连接器</button></div>
        <div class="side-label" style="padding-left:4px">我的知识库</div>
        <div style="display:flex;flex-direction:column;gap:2px">
          ${[
            ['全部知识', 'book', '1,284', false],
            ['制度与流程', 'book', '3 库', false],
            ['产品手册', 'book', '6 库', false],
            ['客户成功知识库', 'book', '3 引擎', true],
            ['2026 产品战略', 'graph', '图谱', false],
            ['外部资讯', 'globe', '24', false],
          ].map(([n, ic, cnt, active]) => `<div class="list-item ${active ? 'active' : ''}" style="min-height:32px;font-size:12px">${icon(ic, 14)}<span class="grow truncate">${n}</span><span class="xs fg3">${cnt}</span></div>`).join('')}
        </div>
        <div class="divider"></div>
        <div class="side-label" style="padding-left:4px;display:flex;justify-content:space-between"><span>数据源</span><span class="fg3">6</span></div>
        <div style="display:flex;flex-direction:column;gap:7px">
          ${[
            ['飞书云文档', '已同步 · 2 分钟前', 'green'],
            ['Confluence', '已同步 · 1 小时前', 'green'],
            ['SharePoint', '3 个文件待处理', 'amber'],
          ].map(([n, m, tone]) => `<div class="row gap7" style="padding:2px 5px"><span class="dot dot-${tone}" style="margin-top:6px"></span><div class="grow"><div style="font-size:11.5px;font-weight:550">${n}</div><div class="xs fg3">${m}</div></div></div>`).join('')}
        </div>
        <div class="spacer"></div>
        <div class="muted-card" style="padding:9px">
          <div class="row between"><span class="xs fg2">知识覆盖</span><span class="xs fg3">92%</span></div>
          <div class="mt6">${progress(92, 'green')}</div>
          <div class="xs fg3 mt6">RAG 98% · Wiki 89% · 图谱 84%</div>
        </div>
      </div>

      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card pad12" style="padding:12px 14px">
          <div class="between">
            <div><div class="row gap8"><b class="h2">客户成功知识库</b><span class="badge badge-teal">RAG</span><span class="badge badge-violet">LLM Wiki</span><span class="badge badge-amber">知识图谱</span></div><div class="sub mt4">1,284 份文档 · 2,910 个 Wiki 页面 · 8,640 个实体 · 更新于 2 分钟前</div></div>
            <div class="row gap6"><button class="btn sm btn-outline">${icon('upload', 13)} 上传文档</button><button class="btn sm btn-outline">${icon('refresh', 13)} 重建索引</button></div>
          </div>
          <div class="row between mt10"><div class="pill-tabs"><span class="tab active">${icon('bookOpen', 13)} LLM Wiki</span><span class="tab">${icon('database', 13)} RAG 原文检索</span><span class="tab">${icon('graph', 13)} 知识图谱</span><span class="tab">${icon('link', 13)} 数据源 (6)</span></div><div class="row gap6"><span class="xs fg3">权限：产品与研发、客户成功</span><span class="badge badge-green">${icon('shield', 10)} ACL 已生效</span></div></div>
        </div>

        <div class="card scroll" style="flex:1;min-height:0;padding:18px 22px">
          <div class="row gap6"><span class="badge badge-violet">LLM Wiki</span><span class="badge badge-green">已审核</span><span class="xs fg3">最后更新 2 分钟前 · 由 林知远 与 Quin Agent 共同维护</span></div>
          <div class="doc-title mt8">Q4 华东区续约风险</div>
          <div class="row gap8 mt6"><span class="tag">关联：星海集团</span><span class="tag">客户续约</span><span class="tag">华东区</span><span class="tag">高优先级</span></div>
          <div class="doc-sub mt10"><b style="color:var(--fg)">摘要：</b>星海集团 Q4 续约窗口临近，整体续约风险为「中高」。客户产品使用率保持稳定，但近期 P1 工单响应与竞品介入正在影响采购决策。本页综合 14 份制度、项目资料与客户成功记录生成，并保留原文证据<span class="cite">1</span><span class="cite wiki">2</span>。</div>
          <div class="hr"></div>
          <div class="row gap8" style="align-items:center"><b class="title">1. 当前状态</b><span class="xs fg3">来自 RAG 原文 + 客户成功复盘</span></div>
          <div class="copy mt6">截至 12 月 25 日，星海集团有 126 名日活管理员、8 个业务部门在线，核心工作流使用率 <b>78%</b>，较上季度提升 6%。合同将在 <b>2027-01-15</b> 到期，采购窗口预计在 1 月第一周关闭<span class="cite">1</span>。</div>
          <div class="row gap8 mt12" style="align-items:center"><b class="title">2. 主要风险</b></div>
          <div class="grid2 mt6">
            <div class="muted-card" style="padding:9px 10px"><div class="row gap6"><span class="badge badge-red">高</span><b style="font-size:12px">3 个 P1 工单未关闭</b></div><div class="xs fg2 mt4">单点登录、权限同步与导出性能问题已持续 11–34 天<span class="cite">3</span><span class="cite graph">4</span>。</div></div>
            <div class="muted-card" style="padding:9px 10px"><div class="row gap6"><span class="badge badge-amber">中高</span><b style="font-size:12px">竞品两次定向拜访</b></div><div class="xs fg2 mt4">竞品 A 于 12 月 10 日、18 日拜访采购与 IT 负责人<span class="cite ext">5</span>。</div></div>
          </div>
          <div class="row gap8 mt12" style="align-items:center"><b class="title">3. 建议动作</b></div>
          <div class="mt6" style="display:flex;flex-direction:column;gap:6px">${bullet('在 12 月 30 日前完成 P1 工单修复排期与客户书面承诺', 'red')}${bullet('输出 Q4 价值复盘与 ROI 报告，安排高层拜访', 'teal')}${bullet('建立竞品对比一页纸，明确迁移成本与差异化优势', 'brand')}</div>
          <div class="muted-card mt12" style="padding:9px 10px;display:flex;align-items:center;gap:8px"><span class="badge badge-teal" style="height:22px">${icon('quote', 12)} 可追溯</span><span class="xs fg2 grow">本页引用 14 条证据：RAG 8 · Wiki 4 · 图谱 2。点击任意引用可查看原文段落与来源。</span><button class="btn sm btn-ghost">查看全部证据</button></div>
        </div>
      </div>

      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card pad12" style="padding:11px 12px">
          <div class="row gap6">${icon('search', 14)}<b class="title">统一检索</b><span class="spacer"></span><span class="badge badge-brand">AI 路由</span></div>
          <div class="input mt8" style="height:32px;display:flex;align-items:center;color:var(--fg3);font-size:12px">星海集团续约风险与负责人</div>
          <div class="row gap6 mt8"><span class="tag">RAG 5</span><span class="tag">Wiki 2</span><span class="tag">图谱 3</span><span class="tag">Web 0</span></div>
        </div>
        <div class="card" style="padding:11px 12px;flex:1;min-height:0;display:flex;flex-direction:column">
          <div class="between"><b class="title">图谱关联</b><button class="btn sm btn-ghost">展开 ${icon('external', 12)}</button></div>
          <div class="mt8">${miniGraph()}</div>
          <div class="xs fg3 mt6">实体：9 · 关系：12 · 证据：6 · 最近更新 2 分钟前</div>
          <div class="divider" style="margin:10px 0"></div>
          <div class="between"><b class="title">来源与证据</b><span class="xs fg3">14 条</span></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:8px">
            ${[
              ['RAG', 'teal', '星海集团 2026 Q3 客户成功复盘', 'p.12 · 2 周前'],
              ['Wiki', 'violet', '星海集团续约风险', '主题页 · 2 分钟前'],
              ['Graph', 'amber', '星海集团 ↔ 竞品 A', '2 条关系 · 高置信'],
              ['RAG', 'teal', 'SLA 与工单升级管理办法', 'p.4 · 11 月 2 日'],
            ].map(([type, tone, t, m]) => `<div class="row gap7" style="align-items:flex-start"><span class="badge badge-${tone}" style="width:34px;justify-content:center;height:19px;padding:0;font-size:9px">${type}</span><div class="grow" style="min-width:0"><div class="truncate" style="font-size:11px;font-weight:550">${t}</div><div class="xs fg3 mt2">${m}</div></div></div>`).join('')}
          </div>
        </div>
      </div>
    </div>`,
  }),
});
const d05 = page({
  title: 'Quin Work · 产物工作台（Artifact Studio）',
  body: desktopFrame({
    active: 'file',
    topbar: topbar({
      crumbs: ['产物', 'Q4 华东区续约风险汇报'],
      actions: `${badge('PPTX · v3', 'violet')}<button class="btn sm btn-outline">${icon('share', 13)} 分享</button><button class="btn sm btn-primary">${icon('download', 13)} 导出</button>`,
    }),
    body: `<div style="height:100%;display:grid;grid-template-columns:220px minmax(0,1fr) 276px;gap:14px;min-height:0">
      <div class="card" style="padding:11px 9px;display:flex;flex-direction:column;gap:8px;min-height:0">
        <button class="btn sm btn-primary" style="width:100%">${icon('plus', 13)} 新建产物</button>
        <div class="side-label" style="padding-left:4px">工作区产物</div>
        <div class="side-group">
          ${[
            ['file', '全部产物', '18', false],
            ['file', '演示文稿', '5', false],
            ['file', '文档与报告', '7', false],
            ['file', '表格', '4', false],
            ['file', 'PDF', '2', false],
          ].map(([ic, n, c, a]) => `<div class="list-item ${a ? 'active' : ''}" style="min-height:30px;font-size:12px">${icon(ic, 14)}<span class="grow">${n}</span><span class="xs fg3">${c}</span></div>`).join('')}
        </div>
        <div class="divider"></div>
        <div class="side-label" style="padding-left:4px">最近生成</div>
        <div style="display:flex;flex-direction:column;gap:7px">
          <div class="muted-card" style="padding:8px;border-color:var(--brand-line);background:var(--brand-bg)">${fileTile('PPTX', '#d97706', 'Q4 华东区续约风险汇报', 'v3 · 12 页 · 2 分钟前')}</div>
          ${fileTile('XLSX', '#15803d', '续约风险指标明细', 'v2 · 8 个工作表')}
          ${fileTile('MD', '#64748b', '研究摘要与证据清单', 'v2 · 已审阅')}
          ${fileTile('PDF', '#dc2626', '管理层汇报（导出稿）', 'v1 · 3 页预览')}
          ${fileTile('DOCX', '#2563eb', '客户续约行动清单', 'v1 · 待确认')}
        </div>
        <div class="spacer"></div>
        <div class="muted-card" style="padding:9px"><div class="xs fg2"><b class="fg">版本与来源</b><br>所有产物都记录了模板、引用来源与生成模型，可一键回溯与重新生成。</div></div>
      </div>

      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:10px">
        <div class="card" style="padding:8px 10px;display:flex;align-items:center;gap:8px">
          <span class="badge badge-violet">编辑</span><span class="badge badge-plain">预览</span>
          <div class="row gap4" style="margin-left:8px"><button class="btn icon sm btn-ghost">${icon('minus', 14)}</button><span class="xs fg2">92%</span><button class="btn icon sm btn-ghost">${icon('plus', 14)}</button></div>
          <span class="spacer"></span>
          <span class="xs fg3">第 8 / 12 页</span>
          <div class="row gap4"><button class="btn icon sm btn-ghost">${icon('chevronLeft', 14)}</button><button class="btn icon sm btn-ghost">${icon('chevronRight', 14)}</button></div>
          <button class="btn sm btn-outline">${icon('edit', 13)} 编辑幻灯片</button><button class="btn sm btn-ghost">${icon('more', 14)}</button>
        </div>
        <div class="card" style="flex:1;min-height:0;padding:18px;display:flex;flex-direction:column;gap:12px;background:var(--panel2)">
          <div class="slide" style="flex:1;box-shadow:0 12px 32px rgba(0,0,0,.18)">
            <div class="accent"></div>
            <div class="row between"><span class="kicker">Q4 续约 · 风险与建议</span><span style="font-size:9px;opacity:.55">QUIN WORK · 2026</span></div>
            <h4 style="margin-top:18px;max-width:70%">风险集中在交付体验，<br>续约仍有机会窗口</h4>
            <div class="row gap12 mt16" style="align-items:flex-start;max-width:82%">
              <div style="flex:1"><div class="body-line" style="width:92%"></div><div class="body-line" style="width:74%"></div><div class="body-line" style="width:84%"></div></div>
              <div style="width:140px;padding:10px 12px;border:1px solid rgba(255,255,255,.16);border-radius:10px;background:rgba(255,255,255,.06)"><div style="font-size:9px;opacity:.65">续约概率</div><div style="font-size:24px;font-weight:700;margin-top:3px">64%</div><div style="font-size:9px;color:#fca5a5;margin-top:2px">较上月 -9%</div></div>
              <div style="width:140px;padding:10px 12px;border:1px solid rgba(255,255,255,.16);border-radius:10px;background:rgba(255,255,255,.06)"><div style="font-size:9px;opacity:.65">ARR 影响</div><div style="font-size:24px;font-weight:700;margin-top:3px">¥128万</div><div style="font-size:9px;color:#fca5a5;margin-top:2px">Q4 到期</div></div>
            </div>
            <div class="row gap12 mt16" style="max-width:80%"><span style="font-size:9px;padding:4px 8px;border-radius:99px;background:rgba(248,113,113,.22);color:#fecaca">P1 工单：3</span><span style="font-size:9px;padding:4px 8px;border-radius:99px;background:rgba(251,191,36,.2);color:#fde68a">竞品拜访：2 次</span><span style="font-size:9px;padding:4px 8px;border-radius:99px;background:rgba(74,222,128,.18);color:#bbf7d0">使用率：78%</span></div>
            <div class="foot"><span>星海集团 · 管理层续约汇报</span><span>08 / 12</span></div>
          </div>
          <div class="row gap8" style="overflow:hidden">
            ${[
              ['01', '执行摘要', false], ['02', '客户基本面', false], ['03', '使用率与 ROI', false], ['04', '工单与 SLA', false], ['05', '竞品动态', false], ['06', '风险评分', false], ['07', '关键窗口', false], ['08', '风险与建议', true],
            ].map(([n, t, active]) => `<div style="flex:1;min-width:86px;border:1px solid ${active ? 'var(--brand)' : 'var(--border)'};border-radius:7px;padding:7px 7px;background:${active ? 'var(--brand-bg)' : 'var(--panel)'}"><div class="row between"><span class="xs fg3">${n}</span>${active ? '<span class="dot dot-brand"></span>' : ''}</div><div class="xs mt4 truncate" style="font-weight:${active ? 650 : 500}">${t}</div></div>`).join('')}
          </div>
        </div>
      </div>

      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card pad12" style="padding:12px 13px">
          <div class="between"><b class="title">文档信息</b><button class="btn icon sm btn-ghost">${icon('more', 14)}</button></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:7px">
            <div class="row between"><span class="xs fg3">模板</span><span class="xs fg">企业深色汇报 · 2026</span></div>
            <div class="row between"><span class="xs fg3">生成方式</span><span class="xs fg">深度研究 → PPTX</span></div>
            <div class="row between"><span class="xs fg3">引用来源</span><span class="badge badge-teal">14 条证据</span></div>
            <div class="row between"><span class="xs fg3">最后编辑</span><span class="xs fg">林知远 · 2 分钟前</span></div>
          </div>
          <div class="row gap6 mt10"><button class="btn sm btn-primary" style="flex:1">${icon('edit', 13)} 继续编辑</button><button class="btn sm btn-outline">${icon('refresh', 13)} 重新生成</button></div>
        </div>
        <div class="card pad12" style="padding:12px 13px">
          <div class="between"><b class="title">版本历史</b><span class="xs fg3">3 个版本</span></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:8px">
            ${[
              ['v3', '当前版本', '加入风险与建议动作，更新图表', '2 分钟前', true],
              ['v2', '结构审阅', '补充交叉验证与来源脚注', '18 分钟前', false],
              ['v1', '初稿', '由研究简报自动生成 12 页', '41 分钟前', false],
            ].map(([v, t, d, tm, active]) => `<div class="row gap8" style="align-items:flex-start"><span class="badge ${active ? 'badge-brand' : ''}" style="height:20px">${v}</span><div class="grow"><div style="font-size:11.5px;font-weight:550">${t}</div><div class="xs fg3 mt2">${d}</div></div><span class="xs fg3" style="white-space:nowrap">${tm}</span></div>`).join('')}
          </div>
        </div>
        <div class="card pad12" style="padding:12px 13px;flex:1">
          <div class="between"><b class="title">评审批注</b><span class="badge badge-amber">2 条</span></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:8px">
            <div class="muted-card" style="padding:8px 9px"><div class="row gap6">${avatar('周', '#6d28d9', 'sm')}<b style="font-size:11px">周明远</b><span class="xs fg3">p.8</span></div><div class="xs fg2 mt4">建议补充竞品报价对比，并确认 P1 工单修复排期。</div></div>
            <div class="muted-card" style="padding:8px 9px"><div class="row gap6">${avatar('陈', '#0f766e', 'sm')}<b style="font-size:11px">陈雨桐</b><span class="xs fg3">p.4</span></div><div class="xs fg2 mt4">ROI 数据与客户成功复盘 p.12 对齐。</div></div>
          </div>
          <div class="input mt8" style="height:30px;font-size:11.5px;color:var(--fg3);display:flex;align-items:center">添加批注…</div>
        </div>
      </div>
    </div>`,
  }),
});

const d06 = page({
  title: 'Quin Work · 智能体与能力中心',
  body: desktopFrame({
    active: 'bot',
    topbar: topbar({
      crumbs: ['智能体中心', '智能体与能力'],
      actions: `<div class="search" style="width:220px">${icon('search', 13)}<span>搜索智能体、Skill、MCP…</span></div><button class="btn sm btn-outline">${icon('upload', 13)} 导入 Skill</button><button class="btn sm btn-primary">${icon('plus', 13)} 新建智能体</button>`,
    }),
    body: `<div style="height:100%;display:flex;flex-direction:column;gap:12px;min-height:0">
      <div class="row between">
        <div class="pill-tabs"><span class="tab active">${icon('bot', 13)} 智能体 <span class="badge badge-brand" style="height:17px;padding:0 5px">12</span></span><span class="tab">${icon('sparkles', 13)} Skills <span class="xs fg3">36</span></span><span class="tab">${icon('plug', 13)} 工具与 MCP <span class="xs fg3">18</span></span><span class="tab">${icon('branch', 13)} 工作流 <span class="xs fg3">9</span></span></div>
        <div class="row gap6"><span class="chip" style="height:26px">${icon('building', 12)} 全部团队</span><span class="chip" style="height:26px">${icon('sliders', 12)} 筛选</span></div>
      </div>

      <div class="card pad12" style="padding:12px 14px;display:flex;align-items:center;gap:12px;border-color:var(--brand-line);background:linear-gradient(90deg,var(--brand-bg),transparent 60%)">
        <span style="width:34px;height:34px;border-radius:9px;background:var(--brand);color:#fff;display:flex;align-items:center;justify-content:center">${icon('sparkles', 17)}</span>
        <div class="grow"><div class="row gap8"><b class="title">企业智能体发布中心</b>${badge('新', 'brand')}</div><div class="xs fg2 mt2">通过评测、绑定知识与工具、设置风险策略后，一键发布给团队或全组织；员工可在桌面端和手机端直接使用。</div></div>
        <div class="row gap8"><div style="text-align:right"><div style="font-size:16px;font-weight:650">12</div><div class="xs fg3">已发布</div></div><div style="width:1px;height:26px;background:var(--border)"></div><div style="text-align:right"><div style="font-size:16px;font-weight:650">98.7%</div><div class="xs fg3">评测通过率</div></div><button class="btn sm btn-primary">查看发布指南</button></div>
      </div>

      <div class="grid3" style="flex:1;min-height:0;align-content:start;gap:12px">
        ${[
          ['合同审查助手', '法务团队', '合', '#1d4ed8', '识别合同风险条款、对比标准模板，并输出审查意见与修订建议。', ['合同库', '法务制度'], ['文档解析', '条款比对'], 'v2.3', '已发布', 'green', '412 次'],
          ['周报与汇报助手', '个人', '周', '#6d28d9', '按团队模板汇总本周事项、问题与下周计划，支持一键生成 PPT。', ['个人记忆', '项目资料'], ['周报模板', 'PPTX'], 'v1.8', '已发布', 'green', '1.2k 次'],
          ['竞品研究 Agent', '产品与研发', '竞', '#0f766e', '多轮检索公开信息与内部资料，生成竞品动态、功能对比与销售话术。', ['外部资讯', '客户成功库'], ['Web 搜索', '深度研究'], 'v3.1', '已发布', 'green', '286 次'],
          ['客户续约预警', '客户成功', '续', '#b45309', '监控使用率、工单与关键人变化，评估续约风险并触发跟进任务。', ['CRM', '工单库'], ['CRM', '自动任务'], 'v1.4', '评测中', 'amber', '—'],
          ['合规政策问答', '安全与合规', '规', '#475569', '基于制度与审计资料回答合规问题，严格按权限过滤并给出处。', ['制度库', '审计规则'], ['RAG', '权限过滤'], 'v2.0', '已发布', 'green', '638 次'],
          ['数据分析助手', '财务与运营', '数', '#15803d', '连接表格与数据仓库，执行确定性计算并生成可编辑表格与图表。', ['指标库', '经营报表'], ['Python', 'XLSX'], 'v1.6', '草稿', 'plain', '—'],
        ].map(([name, owner, initial, color, desc, refs, tools, ver, status, tone, uses]) => `<div class="card pad12" style="padding:12px 13px;display:flex;flex-direction:column;gap:8px;min-height:0">
          <div class="row gap9"><span class="avatar" style="--av:${color}">${initial}</span><div class="grow" style="min-width:0"><div class="row gap6"><b style="font-size:13px;font-weight:600" class="truncate">${name}</b><span class="tag">${ver}</span></div><div class="xs fg3 mt2">${owner}</div></div>${badge(status, tone, status === '已发布')}</div>
          <div class="xs fg2" style="line-height:1.6;min-height:38px">${desc}</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap"><span class="badge badge-plain">${icon('bookOpen', 11)} ${refs.join(' · ')}</span></div>
          <div class="row between mt2"><div class="row gap4">${tools.map(t => `<span class="tag">${t}</span>`).join('')}</div><span class="xs fg3">${uses}</span></div>
          <div class="row gap6 mt2"><button class="btn sm btn-outline" style="flex:1">对话</button><button class="btn sm btn-ghost">${icon('more', 14)}</button></div>
        </div>`).join('')}
      </div>
    </div>`,
  }),
});

const d07 = page({
  title: 'Quin Work · 自动化与审批',
  body: desktopFrame({
    active: 'zap',
    topbar: topbar({
      crumbs: ['自动化与审批'],
      actions: `<button class="btn sm btn-outline">${icon('shield', 13)} 审批策略</button><button class="btn sm btn-primary">${icon('plus', 13)} 新建自动化</button>`,
    }),
    body: `<div style="height:100%;display:grid;grid-template-columns:1.32fr 1fr;gap:14px;min-height:0">
      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="grid4">
          ${[
            ['运行中自动化', '12', '本月成功触发 248 次', 'brand'],
            ['执行成功率', '98.7%', '+1.2% 较上月', 'green'],
            ['本月节省时间', '86h', '约 ¥ 3.2 万', 'violet'],
            ['待处理审批', '3', '1 项高优先级', 'amber'],
          ].map(([l, v, m, tone]) => `<div class="kpi"><div class="lbl"><span>${l}</span><span class="dot dot-${tone}"></span></div><div class="val">${v}</div><div class="foot"><span>${m}</span>${icon('arrowUpRight', 13)}</div></div>`).join('')}
        </div>

        <div class="card" style="flex:1;min-height:0;display:flex;flex-direction:column">
          <div class="between" style="padding:12px 14px;border-bottom:1px solid var(--border)"><div><b class="title">自动化任务</b><span class="sub" style="margin-left:8px">12 个已启用 · 2 个草稿</span></div><div class="row gap6"><span class="chip" style="height:26px">${icon('filter', 12)} 全部状态</span><span class="chip" style="height:26px">${icon('clock', 12)} 最近运行</span></div></div>
          <div style="padding:4px 12px;display:flex;flex-direction:column">
            ${[
              ['每日行业与竞品晨报', '工作日 08:30 · 企业微信 + 手机推送', '研发与产品 · 28 人', '今天 08:30 · 成功', 'green', '已启用'],
              ['每周经营周报汇总', '每周五 17:00 · 生成 PPT + 企业邮箱', '经营分析会 · 12 人', '上周五 17:00 · 成功', 'green', '已启用'],
              ['月度合规巡检', '每月 1 日 09:00 · 生成审计清单', '安全与合规', '12 月 1 日 · 成功', 'green', '已启用'],
              ['客户续约风险预警', '事件触发 · CRM 使用率变化 > 15%', '客户成功 · 华东区', '今天 09:12 · 待审批', 'amber', '已启用'],
              ['季度汇报初稿生成', '每季度末 · 读取项目与经营数据', '产品负责人', '未运行 · 草稿', 'plain', '草稿'],
            ].map(([name, trigger, owner, last, tone, status], i) => `<div class="row gap10" style="padding:10px 4px;border-bottom:${i === 4 ? '0' : '1px solid var(--line)'};${i === 3 ? 'background:var(--amber-bg);border-radius:8px;padding-left:8px;margin:2px -8px;' : ''}">
              <span style="width:32px;height:32px;border-radius:8px;background:var(--panel2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center">${icon(i === 0 ? 'zap' : i === 1 ? 'calendar' : i === 2 ? 'shield' : i === 3 ? 'alert' : 'file', 15)}</span>
              <div class="grow" style="min-width:0"><div class="row gap6"><b style="font-size:12.5px;font-weight:550" class="truncate">${name}</b>${badge(status, tone)}</div><div class="row gap10 xs fg3 mt2"><span>${trigger}</span><span>· ${owner}</span></div></div>
              <div style="text-align:right;white-space:nowrap"><div class="xs fg2">${last}</div><div class="xs fg3 mt2">${icon('history', 11)} 运行记录</div></div>
              <button class="btn icon sm btn-ghost">${icon('more', 15)}</button>
            </div>`).join('')}
          </div>
          <div class="divider"></div>
          <div class="between" style="padding:10px 14px"><div class="row gap8"><span class="badge badge-brand">${icon('zap', 11)} 即将运行</span><span class="xs fg2">「每日行业与竞品晨报」将在明天 08:30 运行</span></div><button class="btn sm btn-ghost">查看运行队列 ${icon('chevronRight', 12)}</button></div>
        </div>
      </div>

      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card" style="flex:1;min-height:0;display:flex;flex-direction:column">
          <div class="between" style="padding:12px 14px;border-bottom:1px solid var(--border)"><div class="row gap8"><b class="title">审批收件箱</b><span class="badge badge-amber">3 项待处理</span></div><button class="btn sm btn-ghost">全部</button></div>
          <div style="padding:10px 12px;display:flex;flex-direction:column;gap:9px">
            ${[
              ['L3', 'red', '导出 CRM 客户明细（脱敏）', 'Quin Agent · 合同审查助手', '星海集团 · 12,480 条记录 · 不含附件与手机号', '23h 14m', '剩余'],
              ['L2', 'amber', '向企业微信外部群发送研究摘要', '竞品研究 Agent', '外部群：华东区客户成功群 · 1 个链接 + 1 个 PDF', '4h 02m', '剩余'],
              ['L2', 'amber', '发布「客户续约预警」智能体到全组织', '产品与研发 · 林知远', '版本 v1.4 · 绑定 2 个知识库、1 个 CRM 连接器', '23h 58m', '剩余'],
            ].map(([lvl, tone, title, who, scope, remain, lbl]) => `<div class="card" style="padding:10px 11px;box-shadow:none;border-color:var(--${tone === 'red' ? 'red' : 'amber'}-line)">
              <div class="between"><div class="row gap6"><span class="badge badge-${tone}">${lvl} 审批</span><b style="font-size:12.5px">${title}</b></div><span class="xs fg3">${lbl} ${remain}</span></div>
              <div class="xs fg2 mt6">${who}</div><div class="xs fg3 mt4">${scope}</div>
              <div class="row gap6 mt8"><button class="btn sm btn-primary">${icon('check', 12)} 同意</button><button class="btn sm btn-outline">拒绝</button><button class="btn sm btn-ghost">查看上下文</button></div>
            </div>`).join('')}
          </div>
          <div class="spacer"></div>
          <div class="muted-card" style="margin:0 12px 12px;padding:10px 11px"><div class="between"><span class="row gap6 xs fg2"><span class="badge badge-brand" style="height:19px">${icon('shield', 11)} 审批策略</span> 风险分级自动流转</span><button class="btn sm btn-ghost">编辑</button></div><div class="row gap10 xs fg3 mt6"><span>L1 自动记录</span><span>L2 负责人审批</span><span>L3 管理员 + 二次验证</span></div></div>
        </div>
        <div class="card pad12" style="padding:11px 13px">
          <div class="row gap8"><span class="badge badge-green" style="height:24px">${icon('shield', 12)} 执行可追溯</span><div class="grow xs fg2">所有自动化和审批动作都会写入审计日志，支持按运行 ID 回溯输入、输出与工具调用。</div><button class="btn sm btn-ghost">审计日志 ${icon('chevronRight', 12)}</button></div>
        </div>
      </div>
    </div>`,
  }),
});

const d08 = page({
  title: 'Quin Work · 记忆、模型与个性化',
  body: desktopFrame({
    active: '',
    topbar: topbar({
      crumbs: ['个人设置', '记忆与偏好'],
      actions: `<button class="btn sm btn-outline">${icon('download', 13)} 导出</button><button class="btn sm btn-primary">保存更改</button>`,
    }),
    body: `<div style="height:100%;display:grid;grid-template-columns:1.18fr .95fr;gap:14px;min-height:0">
      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card" style="flex:1;min-height:0;display:flex;flex-direction:column">
          <div class="between" style="padding:13px 15px;border-bottom:1px solid var(--border)"><div><b class="title">个人记忆</b><span class="sub" style="margin-left:8px">跨会话生效，可随时编辑或关闭</span></div><button class="btn sm btn-primary">${icon('plus', 13)} 添加记忆</button></div>
          <div class="scroll" style="flex:1;min-height:0;padding:12px 14px;display:flex;flex-direction:column;gap:9px">
            ${[
              ['写作风格', '周报控制在一页以内，包含「本周完成事项 / 存在的问题 / 下周计划」三部分，不要客套话，面向管理层。', '个人', 'violet', '3 个会话引用', '高'],
              ['研究与引用', '所有结论必须保留来源链接或原文页码；内部资料优先于外部信源；不确定时明确标注假设。', '个人', 'violet', '8 个会话引用', '高'],
              ['汇报模板', '管理层汇报默认使用 12–14 页结构：执行摘要、现状、风险、建议、行动计划。', '团队共享', 'brand', '产品与研发 · 24 人使用', '中'],
              ['常用术语', '「续约风险」= 90 天内合同到期且风险评分 ≥ 60；「P1 工单」指影响核心业务且未闭环的工单。', '团队共享', 'brand', '客户成功团队', '高'],
            ].map(([title, body, scope, tone, meta, confidence]) => `<div class="card" style="padding:11px 12px;box-shadow:none">
              <div class="row between"><div class="row gap7"><span class="badge badge-${tone}" style="height:20px">${scope}</span><b style="font-size:12.5px">${title}</b></div><div class="row gap4"><span class="xs fg3">置信 ${confidence}</span><button class="btn icon sm btn-ghost">${icon('edit', 13)}</button><button class="btn icon sm btn-ghost">${icon('more', 14)}</button></div></div>
              <div class="xs fg2 mt6" style="line-height:1.65">${body}</div>
              <div class="row between mt6"><span class="xs fg3">${meta}</span><span class="row gap4 xs fg3">${icon('eye', 12)} 本会话已使用</span></div>
            </div>`).join('')}
            <div class="muted-card" style="padding:9px 10px;display:flex;align-items:center;gap:8px"><span class="badge badge-green" style="height:21px">${icon('shield', 11)} 隐私保护</span><span class="xs fg2 grow">记忆中的敏感内容会自动脱敏；涉及企业策略时以管理员配置为准。</span><button class="btn sm btn-ghost">查看范围</button></div>
          </div>
        </div>
        <div class="card pad12" style="padding:11px 14px">
          <div class="between"><div class="row gap8"><span class="badge badge-brand" style="height:24px">${icon('history', 12)} 会话组织</span><b class="title">分组、书签与私密侧聊</b></div><button class="btn sm btn-ghost">管理</button></div>
          <div class="row gap10 mt8" style="flex-wrap:wrap"><span class="chip" style="height:26px">${icon('folder', 12)} 12 个会话分组</span><span class="chip" style="height:26px">${icon('bookmark', 12)} 28 条书签</span><span class="chip" style="height:26px">${icon('chat', 12)} 5 个私密侧聊</span><span class="chip" style="height:26px">${icon('clock', 12)} 轮次导航已开启</span></div>
        </div>
      </div>

      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card pad12" style="padding:13px 14px">
          <div class="between"><b class="title">模型与推理偏好</b><button class="btn sm btn-ghost">恢复默认</button></div>
          <div class="mt10" style="display:flex;flex-direction:column;gap:9px">
            <div class="row between"><div><div style="font-size:12px;font-weight:550">默认对话模型</div><div class="xs fg3 mt2">在桌面端与移动端保持一致</div></div><span class="chip" style="height:28px">${icon('sparkles', 12)} 自动路由 · 企业模型</span></div>
            <div class="row between"><div><div style="font-size:12px;font-weight:550">推理强度</div><div class="xs fg3 mt2">深度研究与复杂任务会自动提高</div></div><div class="pill-tabs"><span class="tab">快速</span><span class="tab">标准</span><span class="tab active">高</span><span class="tab">最高</span></div></div>
            <div class="row between"><div><div style="font-size:12px;font-weight:550">回复风格</div><div class="xs fg3 mt2">影响摘要长度与格式</div></div><div class="pill-tabs"><span class="tab active">简洁</span><span class="tab">均衡</span><span class="tab">详尽</span></div></div>
            <div class="row between"><div><div style="font-size:12px;font-weight:550">自动上下文压缩</div><div class="xs fg3 mt2">保留任务状态、决策与引用</div></div><span class="badge badge-green">已开启</span></div>
          </div>
        </div>

        <div class="card pad12" style="padding:13px 14px;flex:1">
          <div class="between"><b class="title">隐私与同步</b><span class="badge badge-green">${icon('lock', 11)} 本地优先</span></div>
          <div class="mt10" style="display:flex;flex-direction:column;gap:9px">
            <div class="row between"><div><div style="font-size:12px;font-weight:550">个人记忆同步</div><div class="xs fg3 mt2">只同步到你的个人空间，不进入团队知识库</div></div><span class="badge badge-green">仅个人</span></div>
            <div class="row between"><div><div style="font-size:12px;font-weight:550">本地会话与文件</div><div class="xs fg3 mt2">文件与终端在处理电脑上，企业只接收任务元数据</div></div><span class="badge badge-green">本机</span></div>
            <div class="row between"><div><div style="font-size:12px;font-weight:550">模型输入保留</div><div class="xs fg3 mt2">开启后仅用于当前会话排障，可随时关闭</div></div><span class="badge">企业策略</span></div>
          </div>
          <div class="muted-card mt12" style="padding:10px 11px"><div class="row gap8"><span class="badge badge-amber" style="height:22px">${icon('shield', 12)} 企业策略</span><div class="xs fg2 grow">当前组织要求：敏感文件不得发送到外部模型，审批 L3 操作需二次验证。</div></div></div>
        </div>
      </div>
    </div>`,
  }),
});

export const desktopScreens = [
  { id: 'd01-home', title: '桌面端 · 首页指挥中心', theme: 'light', html: d01 },
  { id: 'd02-session', title: '桌面端 · 任务会话与执行过程', theme: 'light', html: d02 },
  { id: 'd03-research', title: '桌面端 · 深度研究工作台', theme: 'light', html: d03 },
  { id: 'd04-knowledge', title: '桌面端 · 知识中心（RAG / Wiki / 图谱）', theme: 'light', html: d04 },
  { id: 'd05-artifacts', title: '桌面端 · 产物工作台', theme: 'light', html: d05 },
  { id: 'd06-agents', title: '桌面端 · 智能体与能力中心', theme: 'light', html: d06 },
  { id: 'd07-automations', title: '桌面端 · 自动化与审批', theme: 'light', html: d07 },
  { id: 'd08-memory', title: '桌面端 · 记忆、模型与个性化', theme: 'light', html: d08 },
];