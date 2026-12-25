import { LOGO, icon, avatar } from './icons.mjs';
import { page, DESKTOP_CSS } from './styles-desktop.mjs';

const navButton = (ic, label, extra = '') => `<button class="side-btn">${icon(ic, 16)}<span>${label}</span>${extra}</button>`;
const projRow = (label, open, active = false) => `<button class="proj-row ${active ? 'active' : ''}">${icon(open ? 'chevDown' : 'chevRight', 13)}${icon('folder', 15)}<span class="truncate">${label}</span></button>`;
const taskRow = (label, { active = false, spinner = false, meta = '', file = false } = {}) => `<button class="task-row ${active ? 'active' : ''}">${spinner ? '<span class="spin"></span>' : file ? icon('filePpt', 14) : icon('circle', 13)}<span class="truncate">${label}</span>${meta ? `<span class="meta">${meta}</span>` : ''}</button>`;

const desktopHtml = page({
  title: 'Quin Work · 桌面端工作台（现有工作台增强）',
  css: DESKTOP_CSS,
  body: `<div class="app">
    <div class="titlebar">
      <button class="tb-btn">${icon('panelLeft', 16)}</button>
      <button class="tb-btn">${icon('arrowLeft', 16)}</button>
      <button class="tb-btn disabled">${icon('arrowRight', 16)}</button>
      <span class="tb-update">${icon('download', 12)} 更新</span>
      <div class="tb-menu"><span>文件</span><span>编辑</span><span>视图</span><span>帮助</span></div>
      <div class="spacer"></div>
      <div class="win-controls"><span>${icon('minus', 15)}</span><span>${icon('square', 13)}</span><span class="close">${icon('x', 15)}</span></div>
    </div>
    <div class="shell">
      <aside class="sidebar">
        <div class="side-top">
          ${navButton('msgPlus', '新建任务', '<span class="key">⌘N</span>')}
          ${navButton('search', '命令中心', '<span class="key">⌘K</span>')}
          ${navButton('calendar', '自动化')}
          ${navButton('blocks', '插件')}
          ${navButton('mic', '会议')}
          ${navButton('bookOpen', '资料库')}
          ${navButton('bookText', '知识库')}
          ${navButton('clipboard', '审批', '<span class="count">2</span>')}
        </div>
        <div class="side-sep"></div>
        <div class="side-main scroll">
          <div class="side-tools"><b>项目</b><div class="row"><button class="tb-btn">${icon('plus', 14)}</button><button class="tb-btn">${icon('filter', 14)}</button></div></div>
          <div class="proj-group">
            ${projRow('Q4 华东区续约', true)}
            ${taskRow('续约风险分析', { active: true, spinner: true, meta: '3/5' })}
            ${taskRow('续约汇报 PPT', { file: true, meta: '68%' })}
            ${taskRow('合同条款对比')}
          </div>
          <div class="proj-group">
            ${projRow('2026 产品战略', false)}
            ${projRow('合规与审计准备', false)}
            ${projRow('客户成功知识库', false)}
          </div>
          <div class="side-tools" style="margin-top:2px"><b>最近对话</b></div>
          <div class="proj-group">
            <button class="task-row" style="padding-left:10px">${icon('msgPlus', 14)}<span class="truncate">整理本周客户成功周报</span><span class="meta">昨天</span></button>
            <button class="task-row" style="padding-left:10px">${icon('msgPlus', 14)}<span class="truncate">Qwen3 与 DeepSeek 模型对比</span><span class="meta">周一</span></button>
            <button class="task-row" style="padding-left:10px">${icon('msgPlus', 14)}<span class="truncate">差旅与费用报销制度查询</span><span class="meta">12/22</span></button>
          </div>
        </div>
        <div class="side-footer">
          <div class="usage">
            <div class="row"><span>本月用量</span><span>81.6M / 120M</span></div>
            <span class="progress"><span style="width:68%"></span></span>
          </div>
          <div class="user-row">
            ${avatar('林', '#0f766e')}
            <div class="uinfo"><b>林知远</b><span>产品负责人 · 企业管理员</span></div>
            ${icon('more', 15)}
          </div>
        </div>
      </aside>
      <main class="main">
        <header class="ws-header">
          <div class="ws-title">
            ${icon('folder', 15)}
            <span class="proj">Q4 华东区续约</span>
            <span class="sep">/</span>
            <b>续约风险分析</b>
            ${icon('chevDown', 13)}
          </div>
          <div class="ws-meta">${icon('gitBranch', 13)} main <span class="dot green"></span> 运行中 · 步骤 3/5</div>
          <div class="spacer"></div>
          <div class="ws-actions">
            <button class="tb-btn">${icon('share', 15)}</button>
            <button class="tb-btn">${icon('terminal', 15)}</button>
            <button class="tb-btn active">${icon('panelRight', 15)}</button>
          </div>
        </header>
        <div class="body">
          <section class="chat-col">
            <div class="timeline">
              <div class="tl-inner">
                <div class="user-row-msg"><div class="user-bubble">请分析星海集团 Q4 续约风险，重点看近 90 天客户成功记录、产品使用率、未关闭工单和竞品动态，并结合制度判断是否需要提前续约。</div></div>
                <div class="assistant">
                  <div class="as-meta"><b>Quin Agent</b><span>Qwen3-235B</span><span>·</span><span>2m 14s</span><span>·</span><span>已调用 2 个工具</span></div>
                  <div class="plan-block">
                    <div class="plan-head">${icon('checkCircle', 13)} 执行计划 · 已完成 2 / 5</div>
                    <div class="plan-row done">${icon('check', 14)} 理解任务与数据权限</div>
                    <div class="plan-row done">${icon('check', 14)} 检索企业知识库与知识图谱</div>
                    <div class="plan-row active"><span class="spinner"></span> 查询 CRM 续约记录与未关闭工单</div>
                    <div class="plan-row">${icon('circle', 14)} 核验外部竞品动态</div>
                    <div class="plan-row">${icon('circle', 14)} 生成结论与汇报材料</div>
                  </div>
                  <div class="tool-call">
                    ${icon('bookText', 15)}
                    <div class="tmain"><div class="tname">知识检索 · 客户成功知识库 / 制度与流程</div><div class="tsub">命中 14 个片段：RAG 8、Wiki 4、图谱 2</div></div>
                    <span class="tstatus">${icon('check', 12)} 完成</span>
                    ${icon('chevRight', 14, 'tchev')}
                  </div>
                  <div class="tool-call">
                    ${icon('database', 15)}
                    <div class="tmain"><div class="tname">CRM 查询 · 星海集团续约记录</div><div class="tsub">近 90 天使用率、工单与回款 · 只读</div></div>
                    <span class="tstatus"><span class="spin" style="width:11px;height:11px"></span> 执行中</span>
                    ${icon('chevRight', 14, 'tchev')}
                  </div>
                  <div class="answer">
                    <p>星海集团 Q4 续约风险评级为 <b>中高</b>。产品使用率保持稳定，但近 60 天出现 3 个未关闭 P1 工单，且竞品在采购窗口前进行了两次拜访<span class="cite">1</span><span class="cite">2</span><span class="cite">3</span>。</p>
                    <p>建议在 12 月 30 日前完成 P1 工单修复承诺与高层拜访；若工单未在 1 月 5 日前闭环，续约概率可能进一步下降<span class="cite">4</span>。</p>
                  </div>
                  <div class="approval">
                    <div class="ahead">${icon('shieldAlert', 15)} 需要审批：读取 CRM 客户使用明细（脱敏）<span class="tag amber">L3</span></div>
                    <div class="adesc">星海集团 · 12,480 条记录 · 仅允许合同金额、续约日期、工单摘要；有效期 24 小时。</div>
                    <div class="arow"><span class="faint" style="font-size:11px">来源：合同审查助手 · 等待管理员确认</span><div class="row" style="gap:6px"><button class="btn sm ghost">查看范围</button><button class="btn sm primary">同意并继续</button></div></div>
                  </div>
                  <div class="artifact">
                    <span class="file-icon">PPTX</span>
                    <div class="grow"><div class="aname">Q4 华东区续约风险汇报.pptx</div><div class="ameta">12 页 · 正在生成第 8 页 · 68%</div><span class="progress aprog"><span style="width:68%"></span></span></div>
                    <button class="btn sm outline">预览</button>
                  </div>
                </div>
              </div>
            </div>
            <div class="composer-wrap">
              <div class="composer">
                <div class="ph">继续输入，或 @ 引用文件、/ 调用技能</div>
                <div class="tools">
                  <button class="tb-btn">${icon('paperclip', 16)}</button>
                  <button class="tb-btn">${icon('mic', 16)}</button>
                  <div class="tright">
                    <span class="pill">${icon('sparkles', 13)} Qwen3-235B ${icon('chevDown', 11)}</span>
                    <span class="pill">高 ${icon('chevDown', 11)}</span>
                    <span class="ctx-ring"><svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="10" fill="none" stroke="var(--border)" stroke-width="2"/><circle cx="13" cy="13" r="10" fill="none" stroke="var(--fg2)" stroke-width="2" stroke-dasharray="42.7 62.8" stroke-linecap="round"/></svg>68%</span>
                    <button class="send-btn">${icon('arrowUp', 15)}</button>
                  </div>
                </div>
              </div>
            </div>
          </section>
          <aside class="side-pane">
            <div class="sp-tabs">
              <div class="sp-tab active">来源 <span class="n">14</span></div>
              <div class="sp-tab">产物 <span class="n">2</span></div>
              <div class="sp-tab">浏览器</div>
              <div class="spacer"></div>
              <button class="tb-btn" style="margin-top:4px">${icon('x', 14)}</button>
            </div>
            <div class="sp-body">
              <div>
                <div class="sp-title"><span>引用来源</span><span style="font-weight:400;color:var(--fg3)">按相关度</span></div>
                <div class="source-list">
                  <div class="source-item"><span class="source-type">RAG</span><div class="grow"><div class="stitle">星海集团 2026 Q3 客户成功复盘</div><div class="smeta">p.12 · 第 3 节 续约风险 · 内部资料</div></div>${icon('chevRight', 14, 'sopen')}</div>
                  <div class="source-item"><span class="source-type">Wiki</span><div class="grow"><div class="stitle">星海集团续约风险</div><div class="smeta">客户成功知识库 · 更新于 2 分钟前</div></div>${icon('chevRight', 14, 'sopen')}</div>
                  <div class="source-item"><span class="source-type">图谱</span><div class="grow"><div class="stitle">星海集团 ↔ 竞品 A ↔ Q4 采购窗口</div><div class="smeta">2 条关系 · 关联 2 份原始文档</div></div>${icon('chevRight', 14, 'sopen')}</div>
                </div>
              </div>
              <div>
                <div class="sp-title"><span>任务信息</span></div>
                <div class="kv">
                  <div class="kv-row"><span>运行 ID</span><span>run_01J8F3…</span></div>
                  <div class="kv-row"><span>模型</span><span>Qwen3-235B · 私有节点</span></div>
                  <div class="kv-row"><span>知识范围</span><span>客户成功知识库、制度与流程</span></div>
                  <div class="kv-row"><span>上下文</span><span>136K / 200K · 68%</span></div>
                  <div class="kv-row"><span>已用时间</span><span>2m 14s</span></div>
                </div>
              </div>
            </div>
            <div class="sp-foot"><span>在知识库中打开</span><span style="color:var(--fg3)">复制运行 ID</span></div>
          </aside>
        </div>
      </main>
    </div>
  </div>`,
});

export const desktopScreens = [
  { id: 'desktop-workbench', title: '桌面端 · 现有 Quin Work 工作台增强', html: desktopHtml, viewport: { width: 1440, height: 900 } },
];