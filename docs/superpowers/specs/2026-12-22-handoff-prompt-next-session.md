# 新会话交接提示词（2026-12-22）

> 上下文将满，后续请在**新会话**中使用下面提示词继续。可直接复制代码块内容作为首条消息。

```text
你接手 D:\projects\Quin\quin-work（Quin Work，Windows / pnpm workspace）。全程简体中文；文件操作必须用完整绝对 Windows 路径（如 D:\projects\Quin\quin-work\packages\shared\src\...）。严禁任何 git 操作（用户硬性约束：不建分支、不提交、不 stash、不 reset、不跑 git status）。工作区里已有此前完成但未提交的改动（快捷键统一 shortcutBindings、WorkBuddy 图标、推荐图标本地化等），不要回退它们。

请先阅读用户记忆与这两份待审核方案（在 docs/superpowers/specs/ 下）：
1. 2026-12-22-meeting-speaker-identity-proposal.md（会议助手远端说话人识别提案）
   - 用户已拍板选择「方案 A」：本地声纹说话人分离 + 命名体系；下一阶段按方案 A 出规格/实施计划并推进（先出计划给用户审核，再按 subagents 实施）。
2. 2026-12-22-data-import-revamp-proposal.md（数据导入改造提案）
   - 用户需求：参照 Qoder-CN 数据导入页 UI（C:\Users\Aut-Design\rea_analysis\Qoder-CN-数据导入页-实现分析与复刻指南.md，含折叠/类目 checkbox/已选择计数/导入按钮）；补齐 Codex/Claude「项目」真实导入；新增 DeepSeek Reasonix Studio v2.61.0 来源（C:\Users\Aut-Design\Desktop\DeepSeek-Reasonix-studio-v2.61.0\DeepSeek-Reasonix-studio-v2.61.0）使其会话/项目/定时任务/记忆/Skill/MCP/插件像 WorkBuddy 类目一样可导入 Quin Work；UI 参考用户提供的截图。该提案 §8 有 5 个待用户审核的问题，先向用户确认再开始写实施计划。

关键既有结论（提案里有完整证据文件:行号）：
- 会议助手现状：双流采集（麦克风=local「本机」、系统回放=remote「远端」），无 diarization/声纹；MeetingSegment.speaker 仅在 shared/src/meeting.ts:82-83 占位未写入；sherpa-onnx-node@2.0.4 已含 speaker-identification / non-streaming-speaker-diarization 模块，voiceEngine 模型资产体系与 huiyi 同源。
- huiyi-main / cicada-main 都没有飞书/钉钉参会人名单集成；二者真名来源均为本地声纹聚类 + 跨会议声纹库 + LLM 带证据猜名 + 手动改名/合并/改派。
- 数据导入现状：ExternalImportSection 平铺行仅「会话记录」单个类目，无折叠/项目/定时任务/记忆/能力导入；10 个来源适配器在 packages/desktop/src/main/externalImport/；共享契约在 packages/shared/src/platform.ts:697-846。
- Reasonix 数据在 %APPDATA%\reasonix（mac/Linux ~/.reasonix），会话为 <STATE>/sessions 与 <STATE>/projects/<slug>/sessions 下 *.jsonl + *.jsonl.meta；定时任务 <STATE>/schedules/schedules.json（仅 at/everySec，无 cron）；记忆 <STATE>/memory/global/*.md 与 projects/<slug>/memory/*.md（YAML frontmatter+md）；Skill <HOME>/skills/<name>/SKILL.md；MCP 在 <HOME>/config.toml 的 [[plugins]]；插件包 plugin-packages.json + plugins/<name>/；密钥(.env/oauth.json)不导入。

工作方式要求：
- 先读方案 → 向用户确认待定问题/优先级 → 用 superpowers:writing-plans 写实施计划 → 按 superpowers:subagent-driven-development 等流程执行；TDD、改动文件最小化、中文注释。
- 改完跑受影响单测 + oxlint + 相关类型检查；禁止 git 提交，由用户手动处理。
- 如需回顾本会话账本，见 .superpowers/sdd/progress.md（含更早的快捷键统一记录，勿重复执行已完成任务）。
```
