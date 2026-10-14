/**
 * 进化生成的 **Dynamic Workflow 脚本**（PRD-Quin-Work.md FR-18.E8 的可落地方向）。
 *
 * 为什么只把"生成"这一步做成 workflow：
 *
 * - script workflow 的执行体只有 `agent()` / `parallel()` / `pipeline()` / `phase()` / 嵌套 workflow——
 *   **没有本地步骤原语**（不能直接 shell / 跑 CLI / 读写文件）。要把五步周期整体搬进来，
 *   得先给 workflow 运行时加一个"本地步骤"原语，那是契约 + 运行时 + 工具面的扩张，还要处理审批语义；
 * - 而"生成"这一步本来就是**模型调用**，正是 workflow 擅长的形态：
 *   一次 run 自带 journal、可中断、可重放、可在界面里看因果图；
 * - 确定性的四步（采集信号 / 挑选候选 / 回放验证 / 队列）保持 CLI 编排——它们在 CI 与计划任务里要能独立跑，
 *   不该依赖"有一个 agent 会话"。
 *
 * 用法（在 agent 会话里）：
 *
 * ```
 * CreateWorkflow({ script: EVOLUTION_GENERATE_WORKFLOW_SCRIPT, args: { days: 7, root: "/path/to/workspace" } })
 * ```
 *
 * 脚本里的 agent 被要求**只读**：跑信号命令、读现有资产、产出提案 JSON；写盘仍由
 * `quin evolution propose --response <file>` 完成——那里的校验与落盘是同一套（越界/缺字段一律拒绝）。
 */

export const EVOLUTION_GENERATE_WORKFLOW_NAME = "evolution-generate";

/** workflow 脚本正文（`agent()` 是运行时注入的全局）。 */
export const EVOLUTION_GENERATE_WORKFLOW_SCRIPT = `export const meta = {
  name: "${EVOLUTION_GENERATE_WORKFLOW_NAME}",
  description: "Collect evolution signals, then generate declarative-asset proposals as JSON (read-only).",
  whenToUse: "When the user asks to improve skills / AGENTS.md rules from recent failures.",
  phases: [
    { title: "signals", detail: "Read evolution signals for the window (read-only)." },
    { title: "propose", detail: "Produce proposals JSON that quin evolution propose will validate." },
  ],
};

const days = args?.days ?? 7;
const root = args?.root ?? ".";
const MIN_SIGNAL_COUNT = 3;

phase("signals");
const signals = await agent(
  [
    "Run the command below and return its raw JSON output only (no prose):",
    \`quin evolution signals --days \${days} --json\`,
    "If the command is unavailable, reply with the single word: UNAVAILABLE.",
  ].join("\\n"),
  { label: "evolution signals", phase: "signals" },
);

if (signals === "UNAVAILABLE") {
  return { ok: false, reason: "evolution signals command unavailable" };
}

phase("propose");
const proposals = await agent(
  [
    "You are the evolution candidate generator for Quin Work.",
    \`Workspace root: \${root}\`,
    "Constraints (proposals that break them are rejected by the program, not by review):",
    "- Only edit Markdown declarative assets: AGENTS.md, skills/**, .agents/skills/**, agents/**, workflows/**, prompts/**.",
    "- Never touch program code or configuration (.ts/.js/.json).",
    "- Each proposal must carry the complete new file content in \`after\` and a \`rationale\`.",
    \`- Only propose for signal classes that occurred at least \${MIN_SIGNAL_COUNT} times; ignore one-off noise.\`,
    "- Read the existing assets first so \`after\` keeps what is already there.",
    "",
    "Signals JSON:",
    signals,
    "",
    "Reply with ONE fenced json block shaped like:",
    '{ "proposals": [ { "id", "kind", "targetPath", "summary", "rationale", "evidence", "after", "risk" } ] }',
  ].join("\\n"),
  { label: "evolution proposals", phase: "propose" },
);

return { ok: true, proposals };
`;
