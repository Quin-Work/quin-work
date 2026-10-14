/**
 * 低完整性（Low IL）沙箱绑定的**唯一入口**（PRD-Luan-Work.md FR-6.2）。
 *
 * 这里只做组合：把令牌、目录标签、进程三块绑定拼成沙箱需要的那一个接口，并把"不可用原因"归一化
 * 向上传。绑定声明分别在 `windows-low-integrity-token.ts` / `-label.ts` / `-process.ts`。
 *
 * **为什么强调"唯一入口"**：koffi 的命名类型是**进程级全局**的，同名重复声明会抛
 * `Duplicate type name`（本机实测）。此前 `windows-sandbox.ts` 与 `windows-sandbox-process.ts`
 * 各自声明一份 `SID_AND_ATTRIBUTES` / `STARTUPINFOW` / `HANDLE`，两个模块同时被加载（CLI 就是这种
 * 形态）就会撞，结果是**沙箱莫名其妙地"不可用"**。现在所有声明都在本目录的绑定模块里，名字带
 * `LUAN_` 前缀分区，且只声明一次。
 */

import { bindLowIntegrityLabelApi, type LowIntegrityLabelApi } from "./windows-low-integrity-label.js";
import {
  bindLowIntegrityProcessApi,
  type LowIntegrityProcessApi,
  type LowIntegritySpawnInput,
  type LowIntegritySuspendedChild,
} from "./windows-low-integrity-process.js";
import { bindLowIntegrityTokenApi, type LowIntegrityTokenApi } from "./windows-low-integrity-token.js";

export type {
  LowIntegrityJob,
  LowIntegritySpawnInput,
  LowIntegritySuspendedChild,
} from "./windows-low-integrity-process.js";

export interface LowIntegrityFfi
  extends Pick<
    LowIntegrityProcessApi,
    "assignToKillOnCloseJob" | "createPipe" | "lastErrorCode" | "openInheritableWriteHandle" | "resumeThread"
  > {
  closeHandle(handle: unknown): void;
  createLowIntegrityToken(): unknown | undefined;
  exitCodeOf(hProcess: unknown): number;
  hasExited(hProcess: unknown): boolean;
  labelDirectoryLow(path: string): boolean;
  peekAvailable(pipeRead: unknown): number;
  read(pipeRead: unknown, maxBytes: number): Uint8Array;
  spawnSuspended(input: LowIntegritySpawnInput): LowIntegritySuspendedChild | undefined;
  terminateProcess(hProcess: unknown, exitCode: number): void;
}

export type LowIntegrityFfiLoad =
  | { readonly ok: true; readonly ffi: LowIntegrityFfi }
  | { readonly ok: false; readonly reason: string };

let cached: LowIntegrityFfiLoad | undefined;

/** 加载（并缓存）绑定。不可用时**如实给出原因**，不假装能用。 */
export function loadLowIntegrityFfi(): LowIntegrityFfiLoad {
  cached ??= createLowIntegrityFfi();
  return cached;
}

function createLowIntegrityFfi(): LowIntegrityFfiLoad {
  const token = bindLowIntegrityTokenApi();
  if (!token.ok) return { ok: false, reason: token.reason };
  const label = bindLowIntegrityLabelApi();
  if (!label.ok) return { ok: false, reason: label.reason };
  const processApi = bindLowIntegrityProcessApi();
  if (!processApi.ok) return { ok: false, reason: processApi.reason };
  return { ok: true, ffi: compose(token.api, label.api, processApi.api) };
}

function compose(
  token: LowIntegrityTokenApi,
  label: LowIntegrityLabelApi,
  processApi: LowIntegrityProcessApi,
): LowIntegrityFfi {
  return {
    assignToKillOnCloseJob: (hProcess) => processApi.assignToKillOnCloseJob(hProcess),
    closeHandle: (handle) => {
      token.closeHandle(handle);
    },
    createLowIntegrityToken: () => token.createLowIntegrityToken(),
    createPipe: () => processApi.createPipe(),
    lastErrorCode: () => processApi.lastErrorCode(),
    openInheritableWriteHandle: (path) => processApi.openInheritableWriteHandle(path),
    exitCodeOf: (hProcess) => processApi.exitCodeOf(hProcess),
    hasExited: (hProcess) => processApi.hasExited(hProcess),
    labelDirectoryLow: (path) => label.labelDirectoryLow(path),
    peekAvailable: (pipeRead) => processApi.peekAvailable(pipeRead),
    read: (pipeRead, maxBytes) => processApi.read(pipeRead, maxBytes),
    resumeThread: (hThread) => processApi.resumeThread(hThread),
    spawnSuspended: (input) => processApi.spawnSuspended(input),
    terminateProcess: (hProcess, exitCode) => processApi.terminateProcess(hProcess, exitCode),
  };
}
