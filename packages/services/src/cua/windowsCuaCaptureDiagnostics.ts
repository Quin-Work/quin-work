/**
 * CUA **采集超时诊断**（对齐上游 `capture-app-timeout-diagnostics` 契约）。
 *
 * 上游在 native 侧有 `captureAppDiagnostic`；Quin 的采集是 PowerShell 子进程，
 * 结构相同：脚本在阶段边界往 stderr 写一行**只有阶段信息**的进度标记，执行器记住最后一条，
 * 超时时把它连同实测耗时一起抛出去。
 *
 * 一条不能破的纪律：**诊断里不出现控件文本、剪贴板、窗口标题或其他用户内容**。
 * 阶段名与操作名是写死的白名单形状（`phase=[a-z_]`、`op=[A-Za-z.]`），任何不符合的行走不进来——
 * 所以就算 PowerShell 把异常堆栈（可能含窗口标题）写进 stderr，也进不了诊断。
 */

/** 进度标记的固定前缀（脚本侧与解析侧共用这一份字面量）。 */
export const CUA_PROGRESS_MARKER_PREFIX = "[quin-cua-progress]";

/** 超时诊断。字段名与上游逐字一致，便于对照取证。 */
export interface CuaCaptureTimeoutDiagnostic {
  readonly phase: string;
  readonly last_ax_operation: string | null;
  readonly nodes_visited: number;
  readonly elapsed_ms: number;
  readonly deadline_exceeded: boolean;
}

export interface CuaProgressMarker {
  readonly last_ax_operation: string;
  readonly nodes_visited: number;
  readonly phase: string;
}

const MARKER_PATTERN =
  /^\[quin-cua-progress\] phase=([a-z_]{1,40}) op=([A-Za-z][A-Za-z0-9.]{0,59}) nodes=(\d{1,9})$/u;

/**
 * 解析一行进度标记。只认**整行精确匹配**：前缀/形状不对（包括被拼进异常文本的行）一律忽略。
 */
export function parseCuaProgressMarker(line: string): CuaProgressMarker | undefined {
  const match = MARKER_PATTERN.exec(line.trim());
  if (match === null) return undefined;
  return {
    last_ax_operation: match[2] ?? "",
    nodes_visited: Number(match[3]),
    phase: match[1] ?? "",
  };
}

/** 从 stderr 里取**最后一条**合法标记（脚本是顺序写的，最后一条就是卡住的地方）。 */
export function findLastCuaProgressMarker(stderr: string): CuaProgressMarker | undefined {
  const lines = stderr.split(/\r?\n/u);
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const marker = parseCuaProgressMarker(lines[index] ?? "");
    if (marker !== undefined) return marker;
  }
  return undefined;
}

export function buildCuaCaptureTimeoutDiagnostic(input: {
  readonly elapsedMs: number;
  readonly stderr: string;
  readonly timedOut: boolean;
}): CuaCaptureTimeoutDiagnostic {
  const marker = findLastCuaProgressMarker(input.stderr);
  return {
    deadline_exceeded: input.timedOut,
    elapsed_ms: Math.max(0, Math.round(input.elapsedMs)),
    // 没收到过标记 = 卡在进程启动/脚本加载之前；如实说 "spawn"，不编一个更"好看"的阶段。
    last_ax_operation: marker?.last_ax_operation ?? null,
    nodes_visited: marker?.nodes_visited ?? 0,
    phase: marker?.phase ?? "spawn",
  };
}

/** 超时错误：`diagnostic` 是结构化的；`message` 只由诊断字段拼成，不带 stderr 原文。 */
export class CuaCaptureTimeoutError extends Error {
  readonly diagnostic: CuaCaptureTimeoutDiagnostic;

  constructor(diagnostic: CuaCaptureTimeoutDiagnostic) {
    super(
      `Computer Use 采集超过 ${String(diagnostic.elapsed_ms)}ms 未返回` +
        `（phase=${diagnostic.phase}，last_ax_operation=${diagnostic.last_ax_operation ?? "none"}，` +
        `nodes_visited=${String(diagnostic.nodes_visited)}）`,
    );
    this.name = "CuaCaptureTimeoutError";
    this.diagnostic = diagnostic;
  }
}
