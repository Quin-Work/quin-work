import { spawn, type ChildProcess } from "node:child_process";
import { DEFAULT_GIT_COMMAND_TIMEOUT_MS, DEFAULT_GIT_OUTPUT_BYTES } from "../config.js";
import {
  createGitEnvironmentProvider,
  supportsGitConfigCount,
  type GitEnvironmentProvider,
  type GitVersion,
} from "./gitEnvironmentProvider.js";
import { buildImmediateFailureResult } from "./gitFailureResult.js";
import type {
  GitCommandExecutionOptions,
  GitCommandExecutionResult,
  GitCommandProvider,
} from "./gitCommandTypes.js";
import {
  buildFilterOverrideInjection,
  buildProductGitArgs,
  FILTER_CONFIG_DISCOVERY_ARGS,
  mergeCommandEnv,
  mergeGitConfigEnv,
  parseGitFilterDriverNames,
  shouldDisableGitFilters,
} from "./gitFilterGuard.js";

export type {
  GitCommandExecutionOptions,
  GitCommandExecutionResult,
  GitCommandProvider,
} from "./gitCommandTypes.js";
export type { FilterOverrideInjection } from "./gitFilterGuard.js";
export {
  buildDisabledFilterConfigEntries,
  buildFilterOverrideInjection,
  buildProductGitArgs,
  mergeCommandEnv,
  mergeGitConfigEnv,
  parseGitFilterDriverNames,
  shouldDisableGitFilters,
} from "./gitFilterGuard.js";

const DEFAULT_TIMEOUT_KILL_GRACE_MS = 2_000;
const DEFAULT_TIMEOUT_FORCE_KILL_GRACE_MS = 2_000;
const WINDOWS_TASKKILL_TIMEOUT_MS = 2_000;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function forceKillChildProcess(child: ChildProcess, platform: NodeJS.Platform): void {
  if (platform === "win32" && typeof child.pid === "number") {
    const killer = spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
      windowsHide: true,
    });
    const timer = setTimeout(() => {
      killer.kill();
    }, WINDOWS_TASKKILL_TIMEOUT_MS);
    const cleanup = () => {
      clearTimeout(timer);
    };
    killer.once("error", cleanup);
    killer.once("close", cleanup);
    return;
  }

  child.kill("SIGKILL");
}


export function createGitCommandProvider(options?: {
  environmentProvider?: GitEnvironmentProvider;
  platform?: NodeJS.Platform;
  timeoutKillGraceMs?: number;
  timeoutForceKillGraceMs?: number;
}): GitCommandProvider {
  const environmentProvider = options?.environmentProvider ?? createGitEnvironmentProvider();
  const platform = options?.platform ?? process.platform;
  const timeoutKillGraceMs = options?.timeoutKillGraceMs ?? DEFAULT_TIMEOUT_KILL_GRACE_MS;
  const timeoutForceKillGraceMs =
    options?.timeoutForceKillGraceMs ?? DEFAULT_TIMEOUT_FORCE_KILL_GRACE_MS;
  // 仅合并同一 cwd 的进行中探测（例如 getStatus 三条并行查询）；结束后立即清理，不跨轮缓存。
  const inFlightFilterProbes = new Map<string, Promise<GitCommandExecutionResult>>();

  async function spawnGitProcess(params: {
    binaryPath: string;
    cwd: string;
    spawnArgs: string[];
    logicalArgs: string[];
    env: NodeJS.ProcessEnv;
    timeoutMs: number;
    maxOutputBytes: number;
    onOutput?: (chunk: { stream: "stdout" | "stderr"; text: string }) => void;
  }): Promise<GitCommandExecutionResult> {
    const startedAt = Date.now();

    return await new Promise<GitCommandExecutionResult>((resolve) => {
      let stdout = "";
      let stderr = "";
      let stdoutBytes = 0;
      let stderrBytes = 0;
      let timedOut = false;
      let timeoutElapsedMs: number | undefined;
      let forceKillAttempted = false;
      let orphaned = false;
      let outputTruncated = false;
      let settled = false;

      const child = spawn(params.binaryPath, params.spawnArgs, {
        cwd: params.cwd,
        env: params.env,
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      });

      function buildResult(
        exitCode: number | null,
        signal: NodeJS.Signals | null,
      ): GitCommandExecutionResult {
        const durationMs = Date.now() - startedAt;
        return {
          binaryPath: params.binaryPath,
          cwd: params.cwd,
          args: params.logicalArgs,
          stdout,
          stderr,
          exitCode,
          signal,
          durationMs,
          timedOut,
          timeoutMs: params.timeoutMs,
          timeoutElapsedMs,
          timeoutCloseDelayMs:
            timedOut && timeoutElapsedMs !== undefined
              ? Math.max(durationMs - timeoutElapsedMs, 0)
              : undefined,
          forceKillAttempted,
          orphaned,
          outputTruncated,
        };
      }

      function settle(result: GitCommandExecutionResult): void {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        child.stdout?.off("data", appendStdoutChunk);
        child.stderr?.off("data", appendStderrChunk);
        child.removeAllListeners("error");
        child.removeAllListeners("close");
        if (result.orphaned) {
          // Windows 上 Git helper/filter 可能拖住 stdout/stderr 句柄，
          // 如果超时后仍未 close，先断开本进程对管道和子进程句柄的引用，避免 checkpoint 继续卡住主链路。
          child.stdout?.destroy();
          child.stderr?.destroy();
          child.unref();
        }
        resolve(result);
      }

      async function handleTimeout(): Promise<void> {
        if (settled) {
          return;
        }
        timedOut = true;
        timeoutElapsedMs = Date.now() - startedAt;
        child.kill();

        await wait(timeoutKillGraceMs);
        if (settled) {
          return;
        }

        forceKillAttempted = true;
        forceKillChildProcess(child, platform);

        await wait(timeoutForceKillGraceMs);
        if (settled) {
          return;
        }

        orphaned = true;
        settle(buildResult(null, null));
      }

      const timer = setTimeout(() => {
        void handleTimeout();
      }, params.timeoutMs);

      const appendChunk = (chunk: Buffer, target: "stdout" | "stderr") => {
        if (outputTruncated) {
          return;
        }

        const byteLength = chunk.byteLength;
        const currentBytes = target === "stdout" ? stdoutBytes : stderrBytes;
        if (currentBytes + byteLength > params.maxOutputBytes) {
          outputTruncated = true;
          child.kill();
          return;
        }

        const text = chunk.toString("utf-8");
        params.onOutput?.({ stream: target, text });
        if (target === "stdout") {
          stdout += text;
          stdoutBytes += byteLength;
        } else {
          stderr += text;
          stderrBytes += byteLength;
        }
      };

      const appendStdoutChunk = (chunk: Buffer) => appendChunk(chunk, "stdout");
      const appendStderrChunk = (chunk: Buffer) => appendChunk(chunk, "stderr");

      child.once("error", (error) => {
        // 当 cwd 被并发删除或运行环境瞬时缺失 git 时，spawn 会直接抛错进入 "error" 事件。
        // 之前这里 reject 会在某些 fire-and-forget 调用链里变成 unhandled rejection，
        // 进而让 Vitest 出现整批超时假红。这里统一降级为“命令失败结果”，
        // 由上层按既有 ensureGitCommandSucceeded 语义处理，避免把异常泄漏成进程级未捕获拒绝。
        stderr = error instanceof Error ? error.message : String(error);
        settle(buildResult(-2, null));
      });
      child.stdout?.on("data", appendStdoutChunk);
      child.stderr?.on("data", appendStderrChunk);
      child.once("close", (exitCode, signal) => {
        settle(buildResult(exitCode, signal));
      });
    });
  }

  function probeConfiguredFilterDrivers(params: {
    binaryPath: string;
    cwd: string;
    env: NodeJS.ProcessEnv;
    timeoutMs: number;
    coalesce: boolean;
  }): Promise<GitCommandExecutionResult> {
    if (params.coalesce) {
      const existing = inFlightFilterProbes.get(params.cwd);
      if (existing) {
        return existing;
      }
    }

    const request = spawnGitProcess({
      binaryPath: params.binaryPath,
      cwd: params.cwd,
      spawnArgs: buildProductGitArgs(FILTER_CONFIG_DISCOVERY_ARGS),
      logicalArgs: [...FILTER_CONFIG_DISCOVERY_ARGS],
      env: params.env,
      timeoutMs: Math.min(params.timeoutMs, DEFAULT_GIT_COMMAND_TIMEOUT_MS),
      maxOutputBytes: DEFAULT_GIT_OUTPUT_BYTES,
    });

    if (params.coalesce) {
      inFlightFilterProbes.set(params.cwd, request);
      const cleanup = () => {
        if (inFlightFilterProbes.get(params.cwd) === request) {
          inFlightFilterProbes.delete(params.cwd);
        }
      };
      void request.then(cleanup, cleanup);
    }

    return request;
  }

  return {
    async resolveGitBinary(): Promise<string | null> {
      return await environmentProvider.resolveGitBinary();
    },

    async run(command: GitCommandExecutionOptions): Promise<GitCommandExecutionResult> {
      const gitBinary = await environmentProvider.resolveGitBinary();
      if (!gitBinary) {
        throw new Error("Git binary is not available");
      }
      const binaryPath = gitBinary;

      const timeoutMs = command.timeoutMs ?? DEFAULT_GIT_COMMAND_TIMEOUT_MS;
      const maxOutputBytes = command.maxOutputBytes ?? DEFAULT_GIT_OUTPUT_BYTES;
      const baseEnv = mergeCommandEnv(environmentProvider.createCommandEnv(), command.env);
      const startedAt = Date.now();

      let effectiveEnv = baseEnv;
      let extraConfigArgs: string[] = [];

      if (shouldDisableGitFilters(command.args)) {
        // 漏洞修复：自动/只读 status、diff 等命令会触发 .gitattributes 声明的 Git filter（clean/process），
        // 执行本地或全局 Git 配置中的任意命令。执行前先纯读取配置列出全部 filter driver，再覆写为空实现。
        const probe = await probeConfiguredFilterDrivers({
          binaryPath,
          cwd: command.cwd,
          env: baseEnv,
          timeoutMs,
          coalesce: command.env === undefined,
        });

        if (
          probe.timedOut ||
          probe.outputTruncated ||
          (probe.exitCode !== 0 && probe.exitCode !== 1)
        ) {
          return buildImmediateFailureResult({
            binaryPath,
            cwd: command.cwd,
            args: command.args,
            stderr:
              probe.exitCode === -2
                ? probe.stderr
                : probe.stderr.trim() ||
                  "Failed to inspect Git filter configuration before read-only Git command.",
            exitCode: probe.exitCode,
            startedAt,
            timedOut: probe.timedOut,
            timeoutMs: probe.timeoutMs,
            timeoutElapsedMs: probe.timeoutElapsedMs,
            timeoutCloseDelayMs: probe.timeoutCloseDelayMs,
            forceKillAttempted: probe.forceKillAttempted,
            orphaned: probe.orphaned,
            outputTruncated: probe.outputTruncated,
          });
        }

        const drivers = probe.exitCode === 0 ? parseGitFilterDriverNames(probe.stdout) : [];
        if (drivers === null) {
          return buildImmediateFailureResult({
            binaryPath,
            cwd: command.cwd,
            args: command.args,
            stderr: "Failed to parse Git filter configuration output.",
            exitCode: -1,
            startedAt,
          });
        }

        if (drivers.length > 0) {
          const gitVersion = environmentProvider.resolveGitVersion
            ? await environmentProvider.resolveGitVersion()
            : null;
          const injection = buildFilterOverrideInjection(drivers, gitVersion);
          if (!injection.ok) {
            return buildImmediateFailureResult({
              binaryPath,
              cwd: command.cwd,
              args: command.args,
              stderr: injection.error,
              exitCode: -1,
              startedAt,
            });
          }

          effectiveEnv = mergeGitConfigEnv(baseEnv, injection.envEntries);
          extraConfigArgs = injection.configArgs;
        }
      }

      return await spawnGitProcess({
        binaryPath,
        cwd: command.cwd,
        spawnArgs: [...extraConfigArgs, ...buildProductGitArgs(command.args)],
        logicalArgs: command.args,
        env: effectiveEnv,
        timeoutMs,
        maxOutputBytes,
        onOutput: command.onOutput,
      });
    },
  };
}
