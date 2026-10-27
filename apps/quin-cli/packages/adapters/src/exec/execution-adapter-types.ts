import type { SpawnOptions } from "node:child_process";
import type { BashFileOutput } from "./bash-file-output.js";
import type { WindowsSandboxSpawner } from "../sandbox/windows-sandbox-process.js";
import type { NetworkEgressEnvPolicy } from "../network/subprocess-env.js";
import type { ResolvedSpawnCommand } from "./execution-command.js";
import type {
  BackgroundExecutionSnapshot,
  BackgroundExecutionStartResult,
  ExecutionResult,
  ExecutionRunOptions,
  ExecutionShellDialect,
} from "@quin/contracts";

export interface ExitState {
  code?: number;
  signal?: string;
  error?: Error;
}

export interface BackgroundTaskRecord extends BackgroundExecutionSnapshot {
  sessionId?: string;
  isBash: boolean;
  legacyOutputEncoding: string | null;
  completion: Promise<BackgroundExecutionSnapshot>;
  controller: AbortController;
  externalAbort?: () => void;
  resolveCompletion: (snapshot: BackgroundExecutionSnapshot) => void;
}

export interface ExecutionOutputPaths {
  outputPath?: string;
  stderrPersistedOutputPath?: string;
  stdoutPersistedOutputPath?: string;
}

export interface InternalExecutionRunOptions extends ExecutionRunOptions {
  /** spawn 前已准备好的 Bash 输出文件；执行接管后不再重新打开或降级。 */
  preparedBashOutput?: PreparedBashOutput;
  onOutputEncodingResolved?: (encoding: string | null) => void;
  /** Bash 移交时停止前台预览并重启文件 watchdog；不复制进程或输出。 */
  bashLifecycle?: {
    isBackgrounded: () => boolean;
    onBackgrounded?: () => void;
    onExit?: () => void;
  };
  onPersistedLimit?: () => void;
  sharePersistedOutputLimitAcrossStreams?: boolean;
  shouldStopOnPersistedLimit?: () => boolean;
  shouldRetainExecutionAfterRootExit?: () => boolean;
}

export interface PreparedBashOutput {
  file: BashFileOutput;
  legacyOutputEncoding: string | null;
  /** 准备与执行交接期间仍由 close() 等待，执行接管后释放准备记录。 */
  releasePreparation: () => void;
}

export type BashBackgroundLifecycleMode = "explicit" | "auto_on_timeout";

export type BashBackgroundLifecycleResult =
  | {
      kind: "foreground";
      result: ExecutionResult;
    }
  | {
      kind: "backgrounded";
      task: BackgroundExecutionStartResult;
    };

export interface PreparedChildSpawn {
  command: ResolvedSpawnCommand;
  cwdDialect: ExecutionShellDialect;
  cwdFilePath?: string;
  spawnOptions: SpawnOptions;
}

export interface ActiveExecutionRecord {
  completion: Promise<void>;
  resolveCompletion: () => void;
  stop: (reason: StopReason) => void;
}

export interface NodeExecutionAdapterOptions {
  /**
   * OS 级沙箱的根（PRD-Quin-Work.md FR-6.2）：**必须**是一个已经递归打过低标签的沙箱工作副本
   * （见 `sandbox-workspace.ts`）。
   *
   * 只有请求里显式要求沙箱（`request.sandbox.enabled`）时才会用到它；没配而请求又要沙箱时
   * **拒绝执行**（不静默退回非沙箱执行）。
   */
  sandboxRoot?: string;
  /** 注入用于测试；缺省用真实后端。 */
  sandboxSpawner?: WindowsSandboxSpawner;
  outputRootDir?: string;
  /** 仅 Bash 输出优先使用的临时父目录；不可用时复用 outputRootDir。 */
  bashOutputTempDir?: string;
  maxPersistedOutputBytes?: number;
  network?: NetworkEgressEnvPolicy;
  platform?: NodeJS.Platform;
  processEnv?: NodeJS.ProcessEnv;
  progressIntervalMs?: number;
  progressTailBytes?: number;
  progressThresholdMs?: number;
}

export type OutputPersistenceMode = "none" | "on_truncate" | "always";

export type StopReason = "timeout" | "cancelled" | "output_limit";
