import { appendFile, mkdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/**
 * 记忆巡检的**留痕**（PRD-Luan-Work.md FR-18.M3）。
 *
 * 与进化 journal 同一套惯例（NDJSON、一行一事件、读时跳过半截行），
 * 放在 `@luan/shared` 的理由也一样：**桌面端与 CLI 都要读它，而 CLI 不该依赖服务层**
 * （那会把 sqlite / pty 之类整套图拉进 CLI 的包）。
 *
 * 内容**只是一份报告**：定时巡检从不删除任何记忆，删除始终由人触发。
 */

const JOURNAL_FILE_NAME = "sweep-journal.jsonl";

export interface MemorySweepDecisionRecord {
  detail: string;
  id: string;
  reason: string;
  supersededBy?: string;
}

export interface MemorySweepReportWorkspace {
  decisions: MemorySweepDecisionRecord[];
  keep: string[];
  label: string;
  workspaceId: string;
}

export interface MemorySweepReport {
  atIso: string;
  atMs: number;
  /** 全部 workspace 加起来一共建议淘汰多少条（一眼能看的那个数）。 */
  decisionCount: number;
  trigger: "manual" | "scheduled";
  workspaces: MemorySweepReportWorkspace[];
}

/**
 * 留痕路径：**传 `.../memories/projects`（所有 workspace 记忆的父目录）**，留痕落在它的同级，
 * 即 `<...>/memories/sweep-journal.jsonl`。
 *
 * 传"某个 workspace 的记忆根"会得到错误的位置——CLI 的 workspace 记忆根是
 * `.../memories/projects/<slug>-<hash>/memory`，比这里深三层（这条差异踩过一次，写成注释）。
 */
export function resolveMemorySweepJournalPath(projectsRoot: string): string {
  return join(dirname(projectsRoot), JOURNAL_FILE_NAME);
}

/** 追加一条留痕（NDJSON，一行一事件）。 */
export async function appendMemorySweepJournal(
  report: MemorySweepReport,
  journalPath: string,
): Promise<void> {
  await mkdir(dirname(journalPath), { recursive: true });
  await appendFile(journalPath, `${JSON.stringify(report)}\n`, { encoding: "utf-8", flag: "a" });
}

/** 读留痕（新的在前）。半截行（崩在写入中途）跳过，不让整份历史读不出来。 */
export async function readMemorySweepJournal(options: {
  journalPath: string;
  limit?: number;
}): Promise<MemorySweepReport[]> {
  let content: string;
  try {
    content = await readFile(options.journalPath, { encoding: "utf-8" });
  } catch {
    return [];
  }
  const reports: MemorySweepReport[] = [];
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.length === 0) continue;
    try {
      const parsed = JSON.parse(trimmed) as MemorySweepReport;
      if (typeof parsed?.atMs === "number") reports.push(parsed);
    } catch {
      continue;
    }
  }
  const sorted = reports.sort((left, right) => right.atMs - left.atMs);
  return options.limit === undefined ? sorted : sorted.slice(0, options.limit);
}
