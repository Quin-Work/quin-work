import { page, icon, avatar, badge, progress, sparkline, barChart, donut, adminFrame, fileTile } from './ui-kit.mjs';

const a01 = page({
  title: 'Quin Work Admin · 管理总览',
  body: adminFrame({
    active: 'overview',
    title: '总览',
    desc: '组织、知识、模型与运行健康一屏掌握 · 数据更新于 1 分钟前',
    actions: `<span class="chip" style="height:30px">${icon('calendar', 13)} 近 7 天</span><button class="btn sm btn-outline">${icon('download', 13)} 导出报表</button><button class="btn sm btn-primary">${icon('settings', 13)} 系统设置</button>`,
    body: `<div class="grid4">
      ${[
        ['活跃成员', '1,286', '+4.2% 较上周', 'user', 'green', [860, 905, 940, 1010, 1080, 1160, 1286]],
        ['本周完成任务', '3,842', '+11.8% 较上周', 'checkCircle', 'brand', [2600, 2810, 3120, 3050, 3380, 3610, 3842]],
        ['知识命中率', '92.4%', 'RAG · Wiki · 图谱综合', 'book', 'teal', [86, 88, 89, 90, 91, 92, 92.4]],
        ['本月模型成本', '¥18,420', '预算使用 61%', 'chart', 'violet', [12200, 13400, 14100, 15800, 16900, 17600, 18420]],
      ].map(([label, value, foot, ic, tone, pts]) => `<div class="kpi"><div class="lbl"><span>${icon(ic, 13)} ${label}</span><span class="badge badge-${tone}">健康</span></div><div class="row between"><div class="val">${value}</div>${sparkline(pts, `var(--${tone})`, 86, 30)}</div><div class="foot"><span>${foot}</span>${icon('arrowUpRight', 13)}</div></div>`).join('')}
    </div>

    <div class="grid2" style="grid-template-columns:1.5fr 1fr;flex:1;min-height:0;gap:14px">
      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:14px">
        <div class="card" style="padding:13px 15px">
          <div class="between"><div><b class="title">平台使用趋势</b><span class="sub" style="margin-left:8px">任务量 · Token · 活跃成员</span></div><div class="pill-tabs"><span class="tab active">任务</span><span class="tab">Token</span><span class="tab">成员</span></div></div>
          <div class="row gap16 mt12" style="align-items:flex-end">
            ${barChart([420, 510, 468, 630, 702, 668, 810], ['周一', '周二', '周三', '周四', '周五', '周六', '周日'], 'var(--brand)', 500, 150)}
            <div class="grow" style="border-left:1px solid var(--border);padding-left:16px;display:flex;flex-direction:column;gap:10px">
              <div><div class="xs fg3">峰值任务 / 天</div><div class="row gap6 mt2"><b style="font-size:19px">810</b><span class="badge badge-green">周五</span></div></div>
              <div><div class="xs fg3">平均每任务 Token</div><b style="font-size:15px">22.5K</b></div>
              <div><div class="xs fg3">自动任务占比</div><b style="font-size:15px">31.6%</b></div>
            </div>
          </div>
        </div>
        <div class="card" style="flex:1;min-height:0;display:flex;flex-direction:column">
          <div class="between" style="padding:12px 15px;border-bottom:1px solid var(--border)"><b class="title">部门用量与能力采用</b><span class="xs fg3">按本月任务量排序</span></div>
          <table class="table">
            <thead><tr><th>部门</th><th>活跃成员</th><th>任务量</th><th>知识命中率</th><th>成本</th><th>趋势</th></tr></thead>
            <tbody>
              ${[
                ['产品与研发', '246', '1,284', '94%', '¥6,820', [320, 360, 410, 520, 610]],
                ['销售与客户成功', '418', '1,046', '91%', '¥5,460', [280, 310, 340, 390, 470]],
                ['财务与运营', '118', '562', '93%', '¥2,180', [160, 190, 210, 240, 280]],
                ['法务与合规', '34', '426', '96%', '¥1,540', [90, 100, 110, 120, 140]],
                ['人力资源', '46', '318', '89%', '¥980', [60, 72, 80, 95, 102]],
              ].map(([dept, users, tasks, hit, cost, pts]) => `<tr><td><b>${dept}</b></td><td>${users}</td><td>${tasks}</td><td>${hit}</td><td>${cost}</td><td>${sparkline(pts, 'var(--brand)', 72, 22)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:14px">
        <div class="card" style="padding:13px 14px">
          <div class="between"><b class="title">风险与待办</b><span class="badge badge-amber">3 项</span></div>
          <div class="mt10" style="display:flex;flex-direction:column;gap:8px">
            ${[
              ['red', 'DLP 拦截：外部群发送财务明细', '12 分钟前 · 已阻止并通知安全团队', 'alert'],
              ['amber', '异常导出：单次导出 12,480 条 CRM 记录', '等待 L3 审批 · 剩余 23h', 'lock'],
              ['amber', '离职账号仍持有 2 个共享知识库权限', '建议 24h 内回收', 'users'],
            ].map(([tone, title, meta, ic]) => `<div class="row gap9" style="padding:9px 10px;border:1px solid var(--${tone}-line);background:var(--${tone}-bg);border-radius:9px;align-items:flex-start"><span style="color:var(--${tone});margin-top:1px">${icon(ic, 15)}</span><div class="grow"><div style="font-size:12px;font-weight:600">${title}</div><div class="xs fg2 mt2">${meta}</div></div>${icon('chevronRight', 13)}</div>`).join('')}
          </div>
        </div>
        <div class="card" style="padding:13px 14px">
          <div class="between"><b class="title">服务健康</b><span class="badge badge-green">${icon('checkCircle', 10)} 全部正常</span></div>
          <div class="grid2 mt10" style="gap:8px">
            ${[
              ['控制面 API', '99.98%', 'green'],
              ['知识服务', '99.96%', 'green'],
              ['模型网关', '99.99%', 'green'],
              ['沙箱集群', '18 / 40 使用', 'brand'],
              ['文档 Worker', '队列 12', 'amber'],
              ['对象存储', '99.99%', 'green'],
            ].map(([n, v, tone]) => `<div class="muted-card" style="padding:8px 9px"><div class="row between xs fg3"><span>${n}</span><span class="dot dot-${tone}"></span></div><div style="font-size:12px;font-weight:600;margin-top:3px">${v}</div></div>`).join('')}
          </div>
        </div>
        <div class="card" style="flex:1;min-height:0;padding:13px 14px;display:flex;flex-direction:column">
          <div class="between"><b class="title">最近审计事件</b><button class="btn sm btn-ghost">查看全部 ${icon('chevronRight', 12)}</button></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:8px;overflow:hidden">
            ${[
              ['周明远', '修改了模型路由策略', '10:42', '#6d28d9'],
              ['系统', '自动归档 28 个过期 Memory', '10:30', '#64748b'],
              ['林知远', '发布了「合规政策问答」v2.0', '09:58', '#0f766e'],
              ['Quin Agent', '申请导出 CRM 客户明细', '09:12', '#0284c7'],
            ].map(([who, what, time, c]) => `<div class="row gap8"><span class="avatar sm" style="--av:${c}">${who === '系统' ? '系' : who === 'Quin Agent' ? 'Q' : who.slice(0, 1)}</span><div class="grow"><div class="xs" style="font-weight:550">${who} <span class="fg2" style="font-weight:400">${what}</span></div></div><span class="xs fg3">${time}</span></div>`).join('')}
          </div>
        </div>
      </div>
    </div>`,
  }),
});

const a02 = page({
  title: 'Quin Work Admin · 组织与成员',
  body: adminFrame({
    active: 'org',
    title: '组织与成员',
    desc: '管理组织架构、成员、角色与设备 · SCIM 最近同步于 4 分钟前',
    actions: `<button class="btn sm btn-outline">${icon('refresh', 13)} 同步 SCIM</button><button class="btn sm btn-primary">${icon('plus', 13)} 邀请成员</button>`,
    body: `<div class="grid4">
      ${[['成员总数', '1,286', '活跃 1,102'], ['部门', '24', '3 个一级部门'], ['团队 / 项目组', '86', '自动同步自 HR'], ['角色', '6', '2 个自定义角色']].map(([l, v, m]) => `<div class="kpi" style="padding:11px 14px"><div class="lbl"><span>${l}</span><span class="dot dot-green"></span></div><div class="val" style="font-size:20px">${v}</div><div class="foot"><span>${m}</span></div></div>`).join('')}
    </div>
    <div class="card" style="flex:1;min-height:0;display:grid;grid-template-columns:228px minmax(0,1fr);overflow:hidden">
      <div style="border-right:1px solid var(--border);background:var(--panel2);padding:12px 10px;display:flex;flex-direction:column;gap:4px">
        <div class="row between" style="padding:2px 6px 8px"><b class="title">组织架构</b><button class="btn icon sm btn-ghost">${icon('plus', 14)}</button></div>
        <div class="list-item active" style="font-size:12px">${icon('building', 14)} 全部成员 <span class="xs fg3" style="margin-left:auto">1,286</span></div>
        ${[
          ['产品与研发', '246', true], ['客户成功', '182', false], ['销售', '320', false], ['财务与运营', '118', false], ['法务与合规', '34', false], ['人力资源', '46', false], ['信息技术', '62', false],
        ].map(([n, c, active]) => `<div class="list-item ${active ? '' : ''}" style="font-size:12px;padding-left:18px"><span class="dot ${active ? 'dot-brand' : 'dot-muted'}"></span><span class="grow">${n}</span><span class="xs fg3">${c}</span></div>`).join('')}
        <div class="divider"></div>
        <div class="side-label">身份源</div>
        <div class="muted-card" style="padding:9px 10px"><div class="row gap7">${icon('shield', 14)}<div><div style="font-size:11.5px;font-weight:600">Azure AD · SCIM</div><div class="xs fg3 mt2">4 分钟前同步 · 正常</div></div></div></div>
        <div class="spacer"></div>
        <button class="btn sm btn-outline" style="width:100%">${icon('sliders', 13)} 管理角色与权限</button>
      </div>
      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;background:var(--panel)">
        <div class="between" style="padding:10px 13px;border-bottom:1px solid var(--border)">
          <div class="row gap8"><b class="title">产品与研发</b><span class="badge">246 成员</span><span class="xs fg3">团队：8 · 管理员：2</span></div>
          <div class="row gap6"><div class="search">${icon('search', 13)}<span>搜索姓名、邮箱、角色…</span></div><button class="btn sm btn-outline">${icon('filter', 13)} 筛选</button></div>
        </div>
        <table class="table">
          <thead><tr><th>成员</th><th>部门 / 团队</th><th>角色</th><th>状态</th><th>最近活跃</th><th>设备</th><th></th></tr></thead>
          <tbody>
            ${[
              ['林知远', 'lin.zhiyuan@example.com', '产品负责人', '产品与研发 / 企业平台', '部门管理员', 'green', '2 分钟前', '桌面端 · 移动端', '#0f766e', '林'],
              ['周明远', 'zhou.mingyuan@example.com', '平台管理员', '信息技术 / 平台', '超级管理员', 'green', '1 小时前', '桌面端', '#6d28d9', '周'],
              ['陈雨桐', 'chen.yutong@example.com', '高级产品经理', '产品与研发 / 企业平台', '成员', 'green', '12 分钟前', '桌面端 · Web', '#0284c7', '陈'],
              ['许嘉木', 'xu.jiamu@example.com', '研发工程师', '产品与研发 / Agent', '开发者', 'green', '5 分钟前', '桌面端', '#b45309', '许'],
              ['沈佳宁', 'shen.jianing@example.com', 'UX 设计师', '产品与研发 / 体验', '成员', 'green', '3 小时前', '桌面端 · 移动端', '#be185d', '沈'],
              ['赵一鸣', 'zhao.yiming@example.com', '数据工程师', '产品与研发 / 数据', '成员', 'amber', '5 天前', '桌面端（离线）', '#475569', '赵'],
              ['高若曦', 'gao.ruoxi@example.com', '法务顾问', '法务与合规', '知识审核员', 'green', '1 小时前', 'Web', '#0f766e', '高'],
            ].map(([name, email, title, dept, role, status, active, devices, c, ch]) => `<tr><td><div class="row gap8">${avatar(ch, c, 'sm')}<div><div style="font-size:12px;font-weight:600">${name}</div><div class="xs fg3">${email}</div></div></div></td><td><div style="font-size:12px">${dept}</div><div class="xs fg3">${title}</div></td><td><span class="badge ${role.includes('管理员') ? 'badge-violet' : ''}">${role}</span></td><td><span class="badge badge-${status}" style="gap:5px"><i class="bdot"></i>${status === 'green' ? '正常' : '5 天未活跃'}</span></td><td class="xs fg2">${active}</td><td class="xs fg2">${devices}</td><td><button class="btn icon sm btn-ghost">${icon('more', 14)}</button></td></tr>`).join('')}
          </tbody>
        </table>
        <div class="between" style="padding:10px 13px;border-top:1px solid var(--border);margin-top:auto"><span class="xs fg3">显示 1–7 / 246 名成员</span><div class="row gap4"><button class="btn sm btn-outline">上一页</button><button class="btn sm btn-primary">1</button><button class="btn sm btn-outline">2</button><button class="btn sm btn-outline">下一页</button></div></div>
      </div>
    </div>`,
  }),
});

const a03 = page({
  title: 'Quin Work Admin · 知识治理',
  body: adminFrame({
    active: 'knowledge',
    title: '知识治理',
    desc: 'RAG 原文检索、LLM Wiki 与知识图谱的统一治理视图',
    actions: `<button class="btn sm btn-outline">${icon('refresh', 13)} 重建索引</button><button class="btn sm btn-primary">${icon('plus', 13)} 新建知识库</button>`,
    body: `<div class="grid4">
      ${[['知识库', '18', 'RAG 14 · 图谱 6'], ['文档', '12,480', '本月新增 862'], ['索引覆盖率', '96.8%', '待处理 42 个文档'], ['Wiki 待审核', '14', '3 个高优先级']].map(([l, v, m]) => `<div class="kpi" style="padding:11px 14px"><div class="lbl"><span>${l}</span><span class="dot dot-green"></span></div><div class="val" style="font-size:20px">${v}</div><div class="foot"><span>${m}</span></div></div>`).join('')}
    </div>
    <div class="grid2" style="grid-template-columns:1.45fr .9fr;flex:1;min-height:0;gap:14px">
      <div class="card" style="min-height:0;display:flex;flex-direction:column">
        <div class="between" style="padding:11px 14px;border-bottom:1px solid var(--border)"><div class="row gap8"><b class="title">知识库</b><span class="badge">18 个</span></div><div class="row gap6"><span class="chip" style="height:26px">全部引擎</span><span class="chip" style="height:26px">${icon('filter', 12)} 筛选</span></div></div>
        <table class="table">
          <thead><tr><th>知识库</th><th>引擎</th><th>文档</th><th>索引</th><th>权限范围</th><th>负责人</th><th>状态</th></tr></thead>
          <tbody>
            ${[
              ['客户成功知识库', ['RAG', 'Wiki', 'Graph'], '1,284', '98%', '客户成功 · 产品与研发', '陈雨桐', 'green', '已同步'],
              ['产品手册', ['RAG', 'Wiki'], '2,046', '99%', '全组织', '陈雨桐', 'green', '已同步'],
              ['制度与流程', ['RAG', 'Wiki'], '684', '97%', '全组织', '高若曦', 'green', '已同步'],
              ['2026 产品战略', ['RAG', 'Graph'], '218', '95%', '产品与研发', '林知远', 'green', '已同步'],
              ['研发技术文档', ['RAG'], '4,920', '96%', '产品与研发', '许嘉木', 'amber', '42 待索引'],
              ['外部资讯', ['RAG', 'Graph'], '3,328', '100%', '全组织', '竞品研究 Agent', 'green', '已同步'],
            ].map(([name, engines, docs, idx, acl, owner, tone, status]) => `<tr><td><b>${name}</b></td><td><div class="row gap4">${engines.map(e => `<span class="badge badge-${e === 'RAG' ? 'teal' : e === 'Wiki' ? 'violet' : 'amber'}" style="height:18px;font-size:9px;padding:0 5px">${e}</span>`).join('')}</div></td><td>${docs}</td><td><div class="row gap6"><span style="width:38px">${progress(parseInt(idx), tone === 'green' ? 'green' : 'amber').replace('class="progress ', 'class="progress ').replace('style="width:', 'style="width:')}</span><span class="xs">${idx}</span></div></td><td class="xs fg2">${acl}</td><td class="xs fg2">${owner}</td><td><span class="badge badge-${tone}" style="gap:5px"><i class="bdot"></i>${status}</span></td></tr>`).join('')}
          </tbody>
        </table>
        <div class="between" style="padding:10px 14px;border-top:1px solid var(--border);margin-top:auto"><span class="xs fg3">共 18 个知识库 · 6 个已启用三引擎</span><div class="row gap6"><button class="btn sm btn-ghost">查看全部</button><button class="btn sm btn-outline">${icon('shield', 13)} ACL 审计</button></div></div>
      </div>
      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card" style="padding:12px 13px">
          <div class="between"><b class="title">知识引擎健康</b><span class="badge badge-green">${icon('checkCircle', 10)} 正常</span></div>
          <div class="mt10" style="display:flex;flex-direction:column;gap:9px">
            ${[['RAG 原文检索', 98, 'teal', '1.28M chunks · 命中率 92%'], ['LLM Wiki', 89, 'violet', '2,910 页面 · 14 待审核'], ['知识图谱', 84, 'amber', '8,640 实体 · 21,402 关系']].map(([n, p, tone, m]) => `<div><div class="row between xs"><span class="row gap6"><span class="dot dot-${tone}"></span><b>${n}</b></span><span class="fg3">${m}</span></div><div class="mt4">${progress(p, tone)}</div></div>`).join('')}
          </div>
        </div>
        <div class="card" style="flex:1;min-height:0;padding:12px 13px;display:flex;flex-direction:column">
          <div class="between"><b class="title">Wiki 审核队列</b><span class="badge badge-amber">14</span></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:8px">
            ${[
              ['星海集团续约风险', '客户成功知识库 · 2 分钟前', 'green'],
              ['2026 企业 Agent 采购趋势', '外部资讯 · 12 分钟前', 'amber'],
              ['SLA 与工单升级管理办法', '制度与流程 · 1 小时前', 'green'],
            ].map(([t, m, tone]) => `<div class="row gap8"><span class="dot dot-${tone}" style="margin-top:6px"></span><div class="grow"><div style="font-size:11.5px;font-weight:550">${t}</div><div class="xs fg3 mt2">${m}</div></div><button class="btn sm btn-outline">审核</button></div>`).join('')}
          </div>
          <div class="divider" style="margin:10px 0"></div>
          <div class="between"><b class="title">连接器同步</b><button class="btn sm btn-ghost">管理 6 个</button></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:7px">
            ${[['飞书云文档', '2 分钟前', 'green'], ['Confluence', '1 小时前', 'green'], ['SharePoint', '3 个文件失败', 'amber']].map(([n, m, tone]) => `<div class="row gap7"><span class="dot dot-${tone}"></span><span class="grow xs" style="font-weight:550">${n}</span><span class="xs fg3">${m}</span></div>`).join('')}
          </div>
        </div>
      </div>
    </div>`,
  }),
});

const a04 = page({
  title: 'Quin Work Admin · 模型网关',
  body: adminFrame({
    active: 'models',
    title: '模型网关',
    desc: '统一管理模型接入、路由、配额、密钥与成本 · 当前 8 个模型可用',
    actions: `<button class="btn sm btn-outline">${icon('sliders', 13)} 路由策略</button><button class="btn sm btn-primary">${icon('plus', 13)} 添加模型</button>`,
    body: `<div class="grid4">
      ${[
        ['本月 Token', '86.4M', '较上月 +14%'],
        ['模型成本', '¥18,420', '预算 ¥30,000'],
        ['平均首字延迟', '0.84s', 'p95 2.1s'],
        ['可用性', '99.98%', '自动切换 3 次'],
      ].map(([l, v, m]) => `<div class="kpi" style="padding:11px 14px"><div class="lbl"><span>${l}</span><span class="dot dot-green"></span></div><div class="val" style="font-size:20px">${v}</div><div class="foot"><span>${m}</span></div></div>`).join('')}
    </div>
    <div class="grid2" style="grid-template-columns:1.45fr .9fr;flex:1;min-height:0;gap:14px">
      <div class="card" style="min-height:0;display:flex;flex-direction:column">
        <div class="between" style="padding:11px 14px;border-bottom:1px solid var(--border)"><div class="row gap8"><b class="title">模型与接入</b><span class="badge">8 个</span></div><div class="row gap6"><span class="chip" style="height:26px">全部提供方</span><span class="chip" style="height:26px">${icon('filter', 12)} 状态</span></div></div>
        <table class="table">
          <thead><tr><th>模型</th><th>提供方 / 部署</th><th>用途</th><th>路由策略</th><th>配额（月）</th><th>状态</th></tr></thead>
          <tbody>
            ${[
              ['Auto · 高推理', '内部路由', '对话 / 深度研究', '自动路由 · 优先私有', '全组织', 'green', '在线'],
              ['Qwen3-235B', '私有 vLLM · 华东 1', '对话 / 研究', '私有优先', '40M tokens', 'green', '在线'],
              ['DeepSeek-V3.2', '私有 vLLM · 华东 2', '推理 / 代码', '故障切换', '20M tokens', 'green', '在线'],
              ['Azure GPT-5', 'Azure OpenAI', '复杂推理', '仅授权部门', '10M tokens', 'green', '在线'],
              ['Claude 4.5', 'Anthropic', '长文 / 文档', '预算内可用', '8M tokens', 'amber', '限流 80%'],
              ['Ollama · 本地', '个人设备', '离线 / 隐私', '本地优先', '不计量', 'green', '在线'],
            ].map(([name, provider, use, route, quota, tone, status]) => `<tr><td><b>${name}</b></td><td><div style="font-size:12px">${provider}</div></td><td class="xs fg2">${use}</td><td><span class="badge">${route}</span></td><td class="xs">${quota}</td><td><span class="badge badge-${tone}" style="gap:5px"><i class="bdot"></i>${status}</span></td></tr>`).join('')}
          </tbody>
        </table>
        <div class="between" style="padding:10px 14px;border-top:1px solid var(--border);margin-top:auto"><span class="xs fg3">密钥统一托管 · 支持 Vault / KMS · 不向客户端下发</span><button class="btn sm btn-outline">${icon('key', 13)} 管理密钥</button></div>
      </div>
      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card" style="padding:12px 13px">
          <div class="between"><b class="title">部门预算与配额</b><span class="badge badge-violet">预算 61%</span></div>
          <div class="mt10" style="display:flex;flex-direction:column;gap:9px">
            ${[['产品与研发', '¥6,820 / ¥10,000', 68, 'brand'], ['销售与客户成功', '¥5,460 / ¥8,000', 68, 'teal'], ['财务与运营', '¥2,180 / ¥5,000', 44, 'violet'], ['法务与合规', '¥1,540 / ¥3,000', 51, 'amber']].map(([n, m, p, tone]) => `<div><div class="row between xs"><span style="font-weight:550">${n}</span><span class="fg3">${m}</span></div><div class="mt4">${progress(p, tone === 'teal' ? 'green' : tone)}</div></div>`).join('')}
          </div>
        </div>
        <div class="card" style="flex:1;min-height:0;padding:12px 13px;display:flex;flex-direction:column">
          <div class="between"><b class="title">私有模型节点</b><span class="badge badge-green">3 / 3 在线</span></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:8px">
            ${[
              ['vLLM 华东 1', 'Qwen3-235B · 8×H200', '利用率 62%', 'brand', 62],
              ['vLLM 华东 2', 'DeepSeek-V3.2 · 8×H200', '利用率 48%', 'teal', 48],
              ['Ollama 网关', '本地模型代理 · 4 节点', '利用率 21%', 'violet', 21],
            ].map(([n, m, u, tone, p]) => `<div class="muted-card" style="padding:8px 9px"><div class="row between xs"><b style="font-weight:600">${n}</b><span class="dot dot-${tone}"></span></div><div class="xs fg3 mt2">${m}</div><div class="mt6">${progress(p, tone === 'teal' ? 'green' : tone)}</div><div class="xs fg3 mt4">${u}</div></div>`).join('')}
          </div>
          <div class="divider" style="margin:10px 0"></div>
          <div class="row between"><span class="xs fg3">本月成本趋势</span><span class="badge badge-green">${icon('arrowUpRight', 10)} +14%</span></div>
          <div class="mt6">${sparkline([12200, 13400, 14100, 15800, 16900, 17600, 18420], 'var(--brand)', 260, 38)}</div>
        </div>
      </div>
    </div>`,
  }),
});
const a05 = page({
  title: 'Quin Work Admin · 智能体与能力治理',
  body: adminFrame({
    active: 'agents',
    title: '智能体与能力治理',
    desc: '统一管理智能体、Skill、工具、MCP 与工作流的发布、权限和风险策略',
    actions: `<button class="btn sm btn-outline">${icon('shield', 13)} 发布策略</button><button class="btn sm btn-primary">${icon('plus', 13)} 新建智能体</button>`,
    body: `<div class="row between"><div class="pill-tabs"><span class="tab active">${icon('bot', 13)} 智能体 <span class="badge badge-brand" style="height:17px;padding:0 5px">12</span></span><span class="tab">${icon('sparkles', 13)} Skills 36</span><span class="tab">${icon('plug', 13)} 工具与 MCP 18</span><span class="tab">${icon('branch', 13)} 工作流 9</span></div><div class="row gap6"><span class="chip" style="height:28px">${icon('building', 12)} 全部部门</span><span class="chip" style="height:28px">${icon('filter', 12)} 风险等级</span></div></div>
    <div class="grid4">
      ${[['已发布智能体', '12', '8 个团队级 · 4 个组织级'], ['试用中', '5', '3 个等待评测'], ['本月调用', '18.6k', '+22% 较上月'], ['高风险工具', '4', '均需 L2/L3 审批']].map(([l, v, m]) => `<div class="kpi" style="padding:11px 14px"><div class="lbl"><span>${l}</span><span class="dot dot-green"></span></div><div class="val" style="font-size:20px">${v}</div><div class="foot"><span>${m}</span></div></div>`).join('')}
    </div>
    <div class="grid2" style="grid-template-columns:1.45fr .9fr;flex:1;min-height:0;gap:14px">
      <div class="card" style="min-height:0;display:flex;flex-direction:column">
        <div class="between" style="padding:11px 14px;border-bottom:1px solid var(--border)"><div class="row gap8"><b class="title">智能体目录</b><span class="badge">12 个</span></div><div class="search">${icon('search', 13)}<span>搜索智能体、负责人…</span></div></div>
        <table class="table">
          <thead><tr><th>智能体</th><th>版本</th><th>负责人 / 团队</th><th>发布范围</th><th>知识 / 工具</th><th>风险</th><th>状态</th></tr></thead>
          <tbody>
            ${[
              ['合同审查助手', 'v2.3', '法务团队', '组织级', '合同库 · 文档解析', 'amber', '中', '已发布', 'green'],
              ['合规政策问答', 'v2.0', '安全与合规', '组织级', '制度库 · RAG', 'green', '低', '已发布', 'green'],
              ['竞品研究 Agent', 'v3.1', '产品与研发', '团队级', '外部资讯 · Web 搜索', 'amber', '中', '已发布', 'green'],
              ['客户续约预警', 'v1.4', '客户成功', '团队级', 'CRM · 自动任务', 'red', '高', '评测中', 'amber'],
              ['数据分析助手', 'v1.6', '财务与运营', '个人', '指标库 · Python', 'amber', '中', '草稿', 'plain'],
              ['IT 工单助手', 'v1.2', '信息技术', '组织级', '运维手册 · HTTP', 'green', '低', '已发布', 'green'],
            ].map(([name, ver, owner, scope, bind, riskTone, risk, status, tone]) => `<tr><td><b>${name}</b></td><td><span class="tag">${ver}</span></td><td class="xs fg2">${owner}</td><td><span class="badge">${scope}</span></td><td class="xs fg2">${bind}</td><td><span class="badge badge-${riskTone}">${risk}</span></td><td><span class="badge badge-${tone}" style="gap:5px"><i class="bdot"></i>${status}</span></td></tr>`).join('')}
          </tbody>
        </table>
        <div class="between" style="padding:10px 14px;border-top:1px solid var(--border);margin-top:auto"><span class="xs fg3">支持版本回滚、灰度发布与评测门禁</span><div class="row gap6"><button class="btn sm btn-outline">${icon('history', 13)} 版本记录</button><button class="btn sm btn-outline">${icon('listChecks', 13)} 评测报告</button></div></div>
      </div>
      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card" style="padding:12px 13px">
          <div class="between"><b class="title">高风险工具策略</b><span class="badge badge-amber">4 项生效</span></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:8px">
            ${[
              ['CRM 批量导出', 'L3 · 管理员 + 二次验证', 'red', '12,480 条 / 次'],
              ['发送外部邮件 / 群消息', 'L2 · 负责人审批', 'amber', '外部收件人需审批'],
              ['代码仓库写入与推送', 'L2 · 工作区策略', 'amber', '受保护分支禁止'],
              ['执行终端命令 / 沙箱', 'L1 · 自动审计', 'green', '网络默认拒绝'],
            ].map(([n, p, tone, m]) => `<div class="muted-card" style="padding:8px 9px"><div class="row between"><b style="font-size:11.5px">${n}</b><span class="badge badge-${tone}">${p.split(' · ')[0]}</span></div><div class="xs fg3 mt2">${p.split(' · ')[1] || ''} · ${m}</div></div>`).join('')}
          </div>
        </div>
        <div class="card" style="flex:1;min-height:0;padding:12px 13px;display:flex;flex-direction:column">
          <div class="between"><b class="title">最近的发布与变更</b><button class="btn sm btn-ghost">全部 ${icon('chevronRight', 12)}</button></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:9px">
            ${[
              ['合规政策问答 v2.0', '林知远 · 已发布到组织', '09:58', 'green'],
              ['合同审查助手 v2.3', '高若曦 · 已通过评测', '昨天 18:24', 'green'],
              ['客户续约预警 v1.4', '陈雨桐 · 提交评测', '昨天 16:10', 'amber'],
              ['竞品研究 Agent v3.1', '许嘉木 · 灰度 20%', '昨天 11:42', 'brand'],
            ].map(([t, m, tm, tone]) => `<div class="row gap8"><span class="dot dot-${tone}" style="margin-top:6px"></span><div class="grow"><div style="font-size:11.5px;font-weight:550">${t}</div><div class="xs fg3 mt2">${m}</div></div><span class="xs fg3" style="white-space:nowrap">${tm}</span></div>`).join('')}
          </div>
        </div>
      </div>
    </div>`,
  }),
});

const a06 = page({
  title: 'Quin Work Admin · 审计与安全',
  body: adminFrame({
    active: 'audit',
    title: '审计与安全',
    desc: '所有登录、授权、知识访问、工具调用与数据导出均可追溯',
    actions: `<button class="btn sm btn-outline">${icon('settings', 13)} 告警策略</button><button class="btn sm btn-primary">${icon('download', 13)} 导出到 SIEM</button>`,
    body: `<div class="grid4">
      ${[['今日审计事件', '28,412', '较昨日 +6%'], ['高风险操作', '12', '全部已记录审批链'], ['DLP 拦截', '4', '2 项待安全复核'], ['失败登录', '37', '来自 3 个 IP 段']].map(([l, v, m]) => `<div class="kpi" style="padding:11px 14px"><div class="lbl"><span>${l}</span><span class="dot dot-${l === 'DLP 拦截' || l === '失败登录' ? 'amber' : 'green'}"></span></div><div class="val" style="font-size:20px">${v}</div><div class="foot"><span>${m}</span></div></div>`).join('')}
    </div>
    <div class="row gap8" style="flex-wrap:wrap"><div class="search" style="width:260px">${icon('search', 13)}<span>搜索操作人、资源、动作…</span></div><span class="chip" style="height:30px">${icon('calendar', 13)} 最近 24 小时</span><span class="chip" style="height:30px">${icon('user', 13)} 全部操作人</span><span class="chip" style="height:30px">${icon('filter', 13)} 动作类型</span><span class="chip" style="height:30px">${icon('shield', 13)} 仅高风险</span><span class="spacer"></span><span class="badge badge-green">${icon('lock', 10)} 审计链已校验 · 哈希一致</span></div>
    <div class="grid2" style="grid-template-columns:1.5fr .9fr;flex:1;min-height:0;gap:14px">
      <div class="card" style="min-height:0;display:flex;flex-direction:column">
        <div class="between" style="padding:10px 14px;border-bottom:1px solid var(--border)"><div class="row gap8"><b class="title">审计事件流</b><span class="badge">实时</span></div><div class="row gap6"><span class="xs fg3">保留 365 天 · WORM 归档</span><button class="btn sm btn-ghost">${icon('refresh', 13)} 刷新</button></div></div>
        <table class="table">
          <thead><tr><th>时间</th><th>操作人</th><th>动作</th><th>资源</th><th>结果</th><th>来源</th></tr></thead>
          <tbody>
            ${[
              ['10:42:18', '周明远', 'model.route.update', '模型路由策略 · 默认高推理', '成功', 'Web · 10.12.3.41'],
              ['10:39:02', '高若曦', 'agent.publish', '合规政策问答 v2.0', '成功', 'Desktop · 设备已信任'],
              ['10:31:44', '林知远', 'crm.export.request', '星海集团 12,480 条记录', '待审批', 'Quin Agent · 运行 R-041'],
              ['10:28:10', '陈雨桐', 'knowledge.wiki.review', '星海集团续约风险', '成功', 'Desktop · 设备已信任'],
              ['10:22:57', '系统', 'dlp.block', '外部群消息 · 含财务明细', '已拦截', '企业微信 Connector'],
              ['10:15:31', '未知用户', 'auth.login.failed', 'admin@example.com', '失败 (5/5)', 'IP 203.0.113.24'],
              ['10:02:05', '许嘉木', 'mcp.tool.invoke', 'GitHub MCP · list_issues', '成功', 'Desktop · 沙箱'],
            ].map(([time, actor, action, res, result, src]) => `<tr><td class="xs fg3 mono" style="font-size:10.5px">${time}</td><td><b style="font-size:11.5px">${actor}</b></td><td><span class="mono" style="font-size:10.5px;color:var(--fg2)">${action}</span></td><td class="xs">${res}</td><td><span class="badge badge-${result === '成功' ? 'green' : result === '已拦截' ? 'red' : result === '待审批' ? 'amber' : 'red'}">${result}</span></td><td class="xs fg3">${src}</td></tr>`).join('')}
          </tbody>
        </table>
        <div class="between" style="padding:9px 14px;border-top:1px solid var(--border);margin-top:auto"><span class="xs fg3">显示最近 7 条 · 共 28,412 条</span><div class="row gap6"><button class="btn sm btn-outline">上一页</button><button class="btn sm btn-outline">下一页</button></div></div>
      </div>
      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card" style="padding:12px 13px">
          <div class="between"><b class="title">安全告警</b><span class="badge badge-red">3 项待处理</span></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:8px">
            ${[
              ['red', 'DLP 拦截：财务明细发往外部群', '企业微信 · 4 条记录 · 12 分钟前', '调查'],
              ['amber', '异常导出：单次 > 10,000 条 CRM 记录', '等待 L3 审批 · 23h', '查看'],
              ['amber', '非常规时间管理员登录', '03:12 · 新加坡 IP · 已通过 MFA', '确认'],
            ].map(([tone, t, m, action]) => `<div class="row gap8" style="padding:8px 9px;border:1px solid var(--${tone}-line);border-radius:9px;background:var(--${tone}-bg);align-items:flex-start"><span style="color:var(--${tone});margin-top:1px">${icon('alert', 14)}</span><div class="grow"><div style="font-size:11.5px;font-weight:600">${t}</div><div class="xs fg2 mt2">${m}</div></div><button class="btn sm btn-outline">${action}</button></div>`).join('')}
          </div>
        </div>
        <div class="card" style="flex:1;min-height:0;padding:12px 13px;display:flex;flex-direction:column">
          <div class="between"><b class="title">合规与数据保护</b><span class="badge badge-green">配置正常</span></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:7px">
            ${[['审计日志哈希链', '正常 · 最近校验 10:00', 'green'], ['DLP 规则', '12 条生效 · 2 条待上线', 'green'], ['数据保留策略', '会话 180 天 · 审计 365 天', 'green'], ['SIEM 推送', 'Splunk · 实时', 'green'], ['密钥轮换', '下次 7 天后', 'amber']].map(([k, v, tone]) => `<div class="row gap7"><span class="dot dot-${tone}"></span><span class="grow xs fg2">${k}</span><span class="xs" style="font-weight:550">${v}</span></div>`).join('')}
          </div>
          <div class="spacer"></div>
          <div class="muted-card" style="padding:8px 9px;display:flex;gap:7px;align-items:center"><span class="badge badge-violet" style="height:21px">ISO 27001</span><span class="badge badge-violet" style="height:21px">SOC 2</span><span class="badge badge-violet" style="height:21px">等保 2.0</span><span class="xs fg3" style="margin-left:auto">映射报告</span></div>
        </div>
      </div>
    </div>`,
  }),
});

const a07 = page({
  title: 'Quin Work Admin · 运行与健康',
  body: adminFrame({
    active: 'runtime',
    title: '运行与健康',
    desc: '控制面、知识服务、模型网关、沙箱与基础设施的实时运行状态',
    actions: `<button class="btn sm btn-outline">${icon('history', 13)} 事件历史</button><button class="btn sm btn-primary">${icon('shield', 13)} 备份与灾备</button>`,
    body: `<div class="grid4">
      ${[['控制面可用性', '99.98%', 'SLO 99.9%'], ['API p95 延迟', '218ms', '目标 < 500ms'], ['队列积压', '42', '正在消费'], ['活跃沙箱', '18 / 40', '可实时扩容']].map(([l, v, m]) => `<div class="kpi" style="padding:11px 14px"><div class="lbl"><span>${l}</span><span class="dot dot-green"></span></div><div class="val" style="font-size:20px">${v}</div><div class="foot"><span>${m}</span></div></div>`).join('')}
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px">
      ${[
        ['统一网关', 'gateway', '99.99%', 'p95 86ms', 'green', '2 实例'],
        ['控制面 API', 'server', '99.98%', 'p95 218ms', 'green', '6 实例'],
        ['知识服务', 'book', '99.96%', 'p95 342ms', 'green', '4 实例'],
        ['深度研究 Worker', 'flask', '正常', '队列 12', 'amber', '8 实例'],
        ['文档解析 Worker', 'file', '正常', '队列 30', 'amber', '12 实例'],
        ['模型网关', 'sparkles', '99.99%', 'p95 0.84s', 'green', '4 实例'],
        ['沙箱集群', 'cpu', '正常', '18 / 40 使用', 'brand', '2 节点池'],
        ['PostgreSQL + Redis', 'database', '正常', '主从同步 0ms', 'green', '主从 3 节点'],
      ].map(([name, ic, status, metric, tone, scale]) => `<div class="health"><span class="dot dot-${tone}"></span><div class="grow" style="min-width:0"><div class="row between"><b style="font-size:12px">${name}</b><span class="xs fg3">${scale}</span></div><div class="row between mt2"><span class="xs fg3">${metric}</span><span class="xs" style="color:var(--${tone === 'brand' ? 'fg2' : tone});font-weight:600">${status}</span></div></div></div>`).join('')}
    </div>
    <div class="grid2" style="grid-template-columns:1.2fr .9fr;flex:1;min-height:0;gap:14px">
      <div class="card" style="padding:12px 14px;display:flex;flex-direction:column;min-height:0">
        <div class="between"><b class="title">资源与队列</b><span class="badge badge-green">无告警</span></div>
        <div class="mt10" style="display:flex;flex-direction:column;gap:10px">
          ${[['知识检索队列', 42, '平均等待 2.1s', 'brand', 26], ['文档解析队列', 30, '平均等待 8.4s', 'brand', 18], ['研究任务并发', 8, '上限 16', 'teal', 50], ['沙箱执行容量', 18, '上限 40', 'violet', 45], ['模型网关 RPM', 720, '上限 1,500', 'amber', 48]].map(([n, cur, m, tone, p]) => `<div><div class="row between xs"><span style="font-weight:550">${n} <span class="fg3" style="font-weight:400">· ${m}</span></span><span class="fg3">${cur} / ${n === '知识检索队列' || n === '文档解析队列' ? '500' : n === '研究任务并发' ? '16' : n === '沙箱执行容量' ? '40' : '1,500'}</span></div><div class="mt4">${progress(p, tone === 'teal' ? 'green' : tone)}</div></div>`).join('')}
        </div>
        <div class="divider" style="margin:10px 0"></div>
        <div class="row gap12" style="align-items:flex-end"><div style="flex:1"><div class="row between xs fg3"><span>过去 24 小时 API 请求量</span><span>1.26M · 错误率 0.04%</span></div><div class="mt6">${sparkline([820, 910, 1020, 980, 1140, 1080, 1260, 1310, 1190, 1420, 1380, 1260], 'var(--brand)', 520, 62)}</div></div><div style="text-align:right"><div class="xs fg3">p99 延迟</div><div style="font-size:18px;font-weight:650">1.4s</div></div></div>
      </div>
      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card" style="padding:12px 13px">
          <div class="between"><b class="title">备份与容灾</b><span class="badge badge-green">${icon('checkCircle', 10)} 正常</span></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:7px">
            ${[['最近备份', '今天 04:00 · 成功', 'green'], ['RPO / RTO', '15 分钟 / 1 小时', 'green'], ['恢复演练', '12 月 18 日 · 通过', 'green'], ['跨区复制', '华东 1 → 华北 2 · 延迟 42ms', 'green'], ['版本', 'v4.0.0-rc.3', 'brand']].map(([k, v, tone]) => `<div class="row gap7"><span class="dot dot-${tone}"></span><span class="grow xs fg2">${k}</span><span class="xs" style="font-weight:550">${v}</span></div>`).join('')}
          </div>
        </div>
        <div class="card" style="flex:1;min-height:0;padding:12px 13px;display:flex;flex-direction:column">
          <div class="between"><b class="title">最近事件</b><button class="btn sm btn-ghost">全部</button></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:8px">
            ${[
              ['09:42', '沙箱池自动扩容 8 → 12 实例', 'green'],
              ['08:15', '模型网关自动切换 DeepSeek → Qwen', 'amber'],
              ['04:00', '每日备份完成（1.8 TB）', 'green'],
              ['02:30', 'PostgreSQL 主从切换演练', 'green'],
            ].map(([t, m, tone]) => `<div class="row gap8"><span class="dot dot-${tone}" style="margin-top:6px"></span><div class="grow"><div class="xs" style="font-weight:550">${m}</div><div class="xs fg3 mt2">${t}</div></div></div>`).join('')}
          </div>
        </div>
      </div>
    </div>`,
  }),
});

const a08 = page({
  title: 'Quin Work Admin · 自动化与审批策略',
  body: adminFrame({
    active: 'automations',
    title: '自动化与审批策略',
    desc: '集中管理组织级自动化、审批门槛、SLA 与通知渠道',
    actions: `<button class="btn sm btn-outline">${icon('sliders', 13)} 新建策略</button><button class="btn sm btn-primary">${icon('plus', 13)} 新建自动化</button>`,
    body: `<div class="grid4">
      ${[['全局自动化', '42', '36 个启用'], ['本月运行', '6,280', '成功率 98.7%'], ['审批通过率', '96.4%', '平均耗时 12m'], ['超时拒绝', '3', 'L3 策略已生效']].map(([l, v, m]) => `<div class="kpi" style="padding:11px 14px"><div class="lbl"><span>${l}</span><span class="dot dot-green"></span></div><div class="val" style="font-size:20px">${v}</div><div class="foot"><span>${m}</span></div></div>`).join('')}
    </div>
    <div class="grid2" style="grid-template-columns:1.38fr .92fr;flex:1;min-height:0;gap:14px">
      <div class="card" style="min-height:0;display:flex;flex-direction:column">
        <div class="between" style="padding:11px 14px;border-bottom:1px solid var(--border)"><div class="row gap8"><b class="title">组织级自动化</b><span class="badge">42 个</span></div><div class="search">${icon('search', 13)}<span>搜索自动化、负责人…</span></div></div>
        <table class="table">
          <thead><tr><th>自动化</th><th>负责人 / 部门</th><th>触发</th><th>交付</th><th>最近运行</th><th>成功率</th><th>状态</th></tr></thead>
          <tbody>
            ${[
              ['每日行业与竞品晨报', '产品与研发', '工作日 08:30', '企业微信 + 手机推送', '今天 08:30', '100%', '已启用', 'green'],
              ['每周经营周报汇总', '经营管理部', '每周五 17:00', 'PPTX + 企业邮箱', '上周五 17:00', '98%', '已启用', 'green'],
              ['月度合规巡检', '安全与合规', '每月 1 日 09:00', '报告 + 审计事件', '12 月 1 日', '100%', '已启用', 'green'],
              ['客户续约风险预警', '客户成功', 'CRM 事件触发', '任务 + 提醒', '今天 09:12', '97%', '已启用', 'green'],
              ['新员工入职知识包', '人力资源', 'HRIS 事件触发', '知识库 + 邮件', '昨天 14:20', '100%', '已启用', 'green'],
              ['季度经营分析草稿', '战略与运营', '季度末', 'PPTX + XLSX', '未运行', '—', '草稿', 'plain'],
            ].map(([name, owner, trig, delivery, last, rate, status, tone]) => `<tr><td><b>${name}</b></td><td class="xs fg2">${owner}</td><td class="xs fg2">${trig}</td><td class="xs fg2">${delivery}</td><td class="xs fg3">${last}</td><td class="xs">${rate}</td><td><span class="badge badge-${tone}" style="gap:5px"><i class="bdot"></i>${status}</span></td></tr>`).join('')}
          </tbody>
        </table>
        <div class="between" style="padding:10px 14px;border-top:1px solid var(--border);margin-top:auto"><span class="xs fg3">支持定时、事件、Webhook 与手动触发 · 失败自动重试 3 次</span><button class="btn sm btn-outline">${icon('history', 13)} 运行记录</button></div>
      </div>
      <div style="min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px">
        <div class="card" style="padding:12px 13px">
          <div class="between"><b class="title">审批策略矩阵</b><span class="badge badge-brand">4 级风险</span></div>
          <table class="table mt8" style="font-size:11px">
            <thead><tr><th>等级</th><th>判定条件</th><th>审批人</th><th>SLA</th></tr></thead>
            <tbody>
              <tr><td><span class="badge badge-green">L1</span></td><td>只读 / 沙箱 / 可回滚</td><td>自动记录</td><td>—</td></tr>
              <tr><td><span class="badge badge-brand">L2</span></td><td>写入 / 外部发送 / 发布</td><td>负责人</td><td>24h</td></tr>
              <tr><td><span class="badge badge-amber">L3</span></td><td>批量导出 / 敏感数据</td><td>管理员 + 二次验证</td><td>24h</td></tr>
              <tr><td><span class="badge badge-red">L4</span></td><td>跨租户 / 删除审计</td><td>双人复核 + 安全</td><td>4h</td></tr>
            </tbody>
          </table>
        </div>
        <div class="card" style="flex:1;min-height:0;padding:12px 13px;display:flex;flex-direction:column">
          <div class="between"><b class="title">通知渠道与升级</b><span class="badge badge-green">5 个已连接</span></div>
          <div class="mt8" style="display:flex;flex-direction:column;gap:8px">
            ${[['企业微信', '组织通知 / 审批提醒', 'green'], ['飞书', '知识同步 / 任务提醒', 'green'], ['钉钉', '审批卡片 / 超时升级', 'green'], ['邮件', '周报 / 审计摘要', 'green'], ['Webhook / SIEM', 'Splunk · 实时事件', 'green']].map(([n, m, tone]) => `<div class="row gap7"><span class="dot dot-${tone}"></span><span class="w-40" style="font-size:11.5px;font-weight:550">${n}</span><span class="grow xs fg3">${m}</span>${icon('chevronRight', 12)}</div>`).join('')}
          </div>
          <div class="divider" style="margin:10px 0"></div>
          <div class="muted-card" style="padding:8px 9px"><div class="row gap7"><span class="badge badge-amber" style="height:21px">${icon('clock', 11)} 超时升级</span><span class="xs fg2 grow">审批超过 SLA 自动升级至上级负责人；超过 2 倍 SLA 自动拒绝并记录。</span></div></div>
        </div>
      </div>
    </div>`,
  }),
});

export const adminScreens = [
  { id: 'a01-overview', title: '管理后台 · 总览', theme: 'light', html: a01 },
  { id: 'a02-org', title: '管理后台 · 组织与成员', theme: 'light', html: a02 },
  { id: 'a03-knowledge', title: '管理后台 · 知识治理', theme: 'light', html: a03 },
  { id: 'a04-models', title: '管理后台 · 模型网关', theme: 'light', html: a04 },
  { id: 'a05-agents', title: '管理后台 · 智能体与能力治理', theme: 'light', html: a05 },
  { id: 'a06-audit', title: '管理后台 · 审计与安全', theme: 'light', html: a06 },
  { id: 'a07-runtime', title: '管理后台 · 运行与健康', theme: 'light', html: a07 },
  { id: 'a08-automations', title: '管理后台 · 自动化与审批策略', theme: 'light', html: a08 },
];