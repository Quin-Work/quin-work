import type { GitCommandExecutionResult } from "./gitCommandTypes.js";

export function buildImmediateFailureResult(params: {
  binaryPath: string;
  cwd: string;
  args: string[];
  stderr: string;
  exitCode: number | null;
  startedAt: number;
  timedOut?: boolean;
  timeoutMs?: number;
  timeoutElapsedMs?: number;
  timeoutCloseDelayMs?: number;
  forceKillAttempted?: boolean;
  orphaned?: boolean;
  outputTruncated?: boolean;
}): GitCommandExecutionResult {
  return {
    binaryPath: params.binaryPath,
    cwd: params.cwd,
    args: params.args,
    stdout: "",
    stderr: params.stderr,
    exitCode: params.exitCode,
    signal: null,
    durationMs: Date.now() - params.startedAt,
    timedOut: params.timedOut ?? false,
    timeoutMs: params.timeoutMs,
    timeoutElapsedMs: params.timeoutElapsedMs,
    timeoutCloseDelayMs: params.timeoutCloseDelayMs,
    forceKillAttempted: params.forceKillAttempted,
    orphaned: params.orphaned,
    outputTruncated: params.outputTruncated ?? false,
  };
}
