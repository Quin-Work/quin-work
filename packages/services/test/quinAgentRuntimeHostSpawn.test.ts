import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  QUIN_RUNTIME_HOST_DISABLE_ENV,
  resolveQuinAgentRuntimeSpawnStrategy,
  spawnQuinAgentRuntime,
  type QuinAgentRuntimeSpawnRequest,
} from "@quin/services/node";
import { WINDOWS_RUNTIME_HOST_MISSING_MESSAGE } from "@quin/services/windows-runtime-host";

// CLI 替身：立刻退出，只验证启动路径本身（stdin/stdout 由回退 spawn 真实建立）。
const EXITING_CLI_ARGV = ["-e", "process.exit(0)"];

function request(overrides: Partial<QuinAgentRuntimeSpawnRequest> = {}): QuinAgentRuntimeSpawnRequest {
  return {
    command: process.execPath,
    args: EXITING_CLI_ARGV,
    cwd: process.cwd(),
    env: process.env,
    signal: new AbortController().signal,
    workspaceKey: "test-workspace",
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Job host 启动策略选择", () => {
  it("非 Windows 直接判定为不支持", () => {
    expect(resolveQuinAgentRuntimeSpawnStrategy({}, "darwin")).toBe("unsupported-platform");
    expect(resolveQuinAgentRuntimeSpawnStrategy({}, "linux")).toBe("unsupported-platform");
  });

  it("Windows 下默认优先 Job host，显式开关可关闭", () => {
    expect(resolveQuinAgentRuntimeSpawnStrategy({}, "win32")).toBe("windows-runtime-host");
    expect(resolveQuinAgentRuntimeSpawnStrategy({ [QUIN_RUNTIME_HOST_DISABLE_ENV]: "1" }, "win32")).toBe(
      "disabled",
    );
    expect(
      resolveQuinAgentRuntimeSpawnStrategy({ [QUIN_RUNTIME_HOST_DISABLE_ENV]: "true" }, "win32"),
    ).toBe("disabled");
  });
});

describe("Job host 不可用时的回退", () => {
  it("显式禁用时回退到普通 spawn 并记录回退日志", async () => {
    vi.stubEnv(QUIN_RUNTIME_HOST_DISABLE_ENV, "1");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const result = await spawnQuinAgentRuntime(request());
    try {
      expect(result.windowsRuntime).toBeUndefined();
      expect(result.fallbackReason).toBe("disabled");
      expect(result.runtimeHostPid).toBeUndefined();
      expect(result.runtimePid).toBe(result.child.pid);
      // 回退必须留痕：日志里要能看出走的是 taskkill 进程树回收。
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("quin-agent"),
        expect.stringContaining("falling back to taskkill /T"),
        expect.objectContaining({ reason: "disabled" }),
      );
    } finally {
      result.child.kill();
    }
  });

  it("helper 缺失时回退，并保持 runtimePid 等于回退进程 pid", async () => {
    vi.stubEnv("QUIN_RUNTIME_HOST_PATH", join(tmpdir(), "quin-runtime-host-missing.exe"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const result = await spawnQuinAgentRuntime(request());
    try {
      expect(result.windowsRuntime).toBeUndefined();
      expect(result.fallbackReason).toBe("host-unavailable");
      expect(result.runtimePid).toBe(result.child.pid);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("quin-agent"),
        expect.stringContaining("falling back to taskkill /T"),
        expect.objectContaining({
          reason: "host-unavailable",
          stage: "spawn",
          // 回退原因必须可诊断：日志里要带上底层失败，而不是只有一句“不可用”。
          errorName: "Error",
          errorMessage: WINDOWS_RUNTIME_HOST_MISSING_MESSAGE,
        }),
      );
    } finally {
      result.child.kill();
    }
  });

  it("启动被取消时抛出而不是静默降级成回退进程", async () => {
    const controller = new AbortController();
    const reason = new Error("cancelled by test");
    controller.abort(reason);
    await expect(
      spawnQuinAgentRuntime(request({ signal: controller.signal })),
    ).rejects.toThrow("cancelled by test");
  });
});
