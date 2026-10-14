import { spawn as nodeSpawn } from "node:child_process";
import type { LuanAgentCommand } from "../agent-runtime/luanAgentProcessManager.js";

/**
 * 自动进化的**执行**（PRD FR-18.E9 那条链的落地）。
 *
 * 走哪条命令是量过的，不是猜的（本地对真 CLI 跑过）：
 * - `luan evolution cycle` 的生成步骤**自己不会发模型请求**——它要调用方给 `--response <file>`，
 *   直接跑只会得到 `generation: skipped`（"没有模型回应"）；
 * - `luan evolution propose --via-agent` 才是"让我自己把这轮跑完"的那条：
 *   它在本机 Agent 的 headless prompt 路径上用自己的模型与凭据跑一轮，然后走**同一套验货**落盘
 *   （`evolution-command.ts`：`--via-agent` 不构成放松校验的理由）。
 *
 * 所以这里跑的是 `propose --via-agent`：信号 → 候选 → 生成 → 落盘成提案（排队等人工审批）。
 * **回放验证（E3）不在这一步**：面板在应用一条提案时会先补验证（拒绝劣化的那条链在面板侧已实现）。
 *
 * 四条刻意的取舍：
 * - **参数显式给 `--root`**：不靠 cwd 猜（宿主进程的 cwd 不是工作区），避免"跑到了别的项目上"；
 * - **`--json` 的 `written` 就是排队数**：`propose` 的 JSON 输出里 `written` / `rejected` / `duplicates`
 *   分得很清楚，直接读它比事后猜盘上文件更准；
 * - **超时必杀**：一次生成要等模型，但卡死不能变成僵尸进程；超时如实报，不当作成功；
 * - **失败只回报，不抛**：调用方是定时任务，抛出去会被吞进日志黑箱。
 */

export interface EvolutionProposeInput {
  readonly workspacePath: string;
  /** 信号窗口天数（1–365）；缺省让 CLI 用它自己的默认值。 */
  readonly days?: number | undefined;
}

/** 命令行参数：一次性子命令（不是 app-server），所以**不复用** `command.args`。 */
export function buildEvolutionProposeArgs(input: EvolutionProposeInput): string[] {
  return [
    "evolution",
    "propose",
    "--via-agent",
    "--root",
    input.workspacePath,
    "--json",
    ...(input.days === undefined ? [] : ["--days", String(input.days)]),
  ];
}

export interface EvolutionProposeOutcome {
  readonly ok: boolean;
  readonly exitCode: number | null;
  /** 失败/超时时的一句可读原因（stderr 末尾或超时说明）。 */
  readonly detail?: string | undefined;
  /** 本轮落盘（= 排队等审批）的提案数；解析不出 JSON 时为 undefined。 */
  readonly writtenProposalCount?: number | undefined;
}

export interface RunEvolutionProposeOnceOptions {
  /** 已解析好的 agent 命令（二进制/入口 + 基础环境）；它的 `args` 会被替换成子命令参数。 */
  readonly command: LuanAgentCommand;
  readonly input: EvolutionProposeInput;
  readonly spawnImpl?: typeof nodeSpawn | undefined;
  /** 超时（默认 10 分钟）：到点强制结束并如实报超时。 */
  readonly timeoutMs?: number | undefined;
}

/** stderr/stdout 只留末尾一段：报错原因在前面，堆栈尾部通常更长，两头都留会撑爆日志。 */
const STDERR_TAIL_CHARS = 2_000;

/** `evolution propose --json` 的输出形状（只认我们要用的那两个字段）。 */
interface ProposeSummary {
  readonly written?: unknown;
}

function readWrittenProposalCount(stdout: string): number | undefined {
  try {
    const parsed = JSON.parse(stdout) as ProposeSummary;
    const written = parsed.written;
    return Array.isArray(written) ? written.length : undefined;
  } catch {
    return undefined;
  }
}

export async function runEvolutionProposeOnce(
  options: RunEvolutionProposeOnceOptions,
): Promise<EvolutionProposeOutcome> {
  const spawnImpl = options.spawnImpl ?? nodeSpawn;
  const timeoutMs = options.timeoutMs ?? 10 * 60 * 1000;

  return await new Promise<EvolutionProposeOutcome>((resolve) => {
    let settled = false;
    let stderr = "";
    let stdout = "";
    const finish = (outcome: EvolutionProposeOutcome): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(outcome);
    };

    let child: ReturnType<typeof nodeSpawn>;
    try {
      child = spawnImpl(options.command.command, buildEvolutionProposeArgs(options.input), {
        cwd: options.input.workspacePath,
        env: { ...process.env, ...options.command.env },
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      });
    } catch (error) {
      resolve({
        detail: `无法启动进化命令：${error instanceof Error ? error.message : String(error)}`,
        exitCode: null,
        ok: false,
      });
      return;
    }

    const timer = setTimeout(() => {
      // 先判定再杀：`kill()` 可能同步触发 `close`，反过来写会让超时被记成"退出码 null"，
      // 于是定时任务看到的是"跑完了但没产出"，而不是'卡住被杀'。
      finish({
        detail: `自动进化超时（${Math.round(timeoutMs / 1000)} 秒）已终止`,
        exitCode: null,
        ok: false,
      });
      child.kill();
    }, timeoutMs);

    child.stdout?.on("data", (chunk: Buffer | string) => {
      stdout = `${stdout}${chunk.toString()}`.slice(-STDERR_TAIL_CHARS);
    });
    child.stderr?.on("data", (chunk: Buffer | string) => {
      stderr = `${stderr}${chunk.toString()}`.slice(-STDERR_TAIL_CHARS);
    });
    child.on?.("error", (error: Error) => {
      finish({ detail: `自动进化进程出错：${error.message}`, exitCode: null, ok: false });
    });
    child.on("close", (code: number | null) => {
      const writtenProposalCount = readWrittenProposalCount(stdout.trim());
      if (code !== 0) {
        const tail = stderr.trim() || stdout.trim();
        finish({
          detail: tail === "" ? `自动进化退出码 ${String(code)}` : tail,
          exitCode: code,
          ok: false,
        });
        return;
      }
      finish({
        exitCode: code,
        ok: true,
        ...(writtenProposalCount === undefined ? {} : { writtenProposalCount }),
      });
    });
  });
}
