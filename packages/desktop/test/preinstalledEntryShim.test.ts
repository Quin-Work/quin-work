import { spawn } from "node:child_process";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

/**
 * Windows 预装工具入口 shim 的行为契约。
 *
 * shim 是构建产物（`pnpm --filter @quin/desktop prepare:preinstalled-entry-shim`），
 * 没有产物时整组跳过，避免在未构建的机器上误报。上游 shim.c 的语义在这里逐条固定：
 * 同名 .shim 配置、目标退出码透传、env 的 set/default/unset、失败固定 127、
 * 以及作业对象的「shim 结束 → 目标一起结束」与「目标正常退出 → 后台后代保留」。
 */
const shimPath = fileURLToPath(
  new URL(`../bundled-tools/win32-${process.arch}/preinstalled-entry-shim/quin-preinstalled-entry-shim.exe`, import.meta.url),
);
const available = process.platform === "win32" && existsSync(shimPath);
const cmdTarget = join(process.env.SystemRoot ?? "C:\\Windows", "System32", "cmd.exe");
const nodeTarget = process.execPath;
const revealArguments = ["-e", "console.log(JSON.stringify(process.argv.slice(1)))"];

let workDir = "";

beforeEach(() => {
  workDir = mkdtempSync(join(tmpdir(), "quin-preinstalled-shim-"));
});

afterEach(() => {
  rmSync(workDir, { recursive: true, force: true });
});

function installEntry(name: string, config?: unknown): string {
  const entry = join(workDir, `${name}.exe`);
  copyFileSync(shimPath, entry);
  if (config !== undefined)
    writeFileSync(join(workDir, `${name}.shim`), JSON.stringify(config), "utf8");
  return entry;
}

function runEntry(entry: string, args: string[] = [], env?: NodeJS.ProcessEnv): string {
  return execFileSync(entry, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env });
}

function runFailure(entry: string, args: string[] = []): { status: number | null; stderr: string } {
  try {
    execFileSync(entry, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { status: 0, stderr: "" };
  } catch (error) {
    const failure = error as { status?: number | null; stderr?: unknown };
    return { status: failure.status ?? null, stderr: String(failure.stderr ?? "") };
  }
}

const shellConfig = (args: string[], env: unknown[] = []) => ({
  schemaVersion: 1,
  target: cmdTarget,
  args,
  env,
});

describe.skipIf(!available)("preinstalled entry shim", () => {
  it("按配置启动目标并原样追加调用方参数", () => {
    const entry = installEntry("passthrough", shellConfig(["/c", "echo", "base"]));
    expect(runEntry(entry, ["extra", "second"])).toContain("base extra second");
  });

  it("透传目标退出码", () => {
    const entry = installEntry("exitcode", shellConfig(["/c", "exit", "42"]));
    expect(runFailure(entry).status).toBe(42);
  });

  it("set / default / unset 三种环境操作", () => {
    const entry = installEntry("envops", shellConfig(["/c", "echo", "[%QUIN_SHIM_SET%][%QUIN_SHIM_DEF%][%QUIN_SHIM_UNSET%]"], [
      { name: "QUIN_SHIM_SET", action: "set", value: "set-value" },
      { name: "QUIN_SHIM_DEF", action: "default", value: "default-value" },
      { name: "QUIN_SHIM_UNSET", action: "unset" },
    ]));
    const env = { ...process.env, QUIN_SHIM_UNSET: "should-disappear" };
    delete env.QUIN_SHIM_DEF;
    const output = runEntry(entry, [], env);
    expect(output).toContain("[set-value][default-value]");
    expect(output).not.toContain("should-disappear");
  });

  it("default 不覆盖已存在的变量（含空值）", () => {
    // 用 node 观测：cmd 对空值变量同样按未定义展开，无法区分「存在但为空」。
    const entry = installEntry("envdefault", {
      schemaVersion: 1,
      target: nodeTarget,
      args: ["-e", "console.log(JSON.stringify(process.env.QUIN_SHIM_KEEP))"],
      env: [{ name: "QUIN_SHIM_KEEP", action: "default", value: "inner" }],
    });
    const read = (value: string) => JSON.parse(runEntry(entry, [], { ...process.env, QUIN_SHIM_KEEP: value }).trim());
    expect(read("outer")).toBe("outer");
    expect(read("")).toBe("");
  });

  it("配置参数与调用方参数都按 CommandLineToArgvW 规则往返", () => {
    const configured = ["a b", 'c"d', "e\\f", "trail\\", "", "tab\there", "中文-参数"];
    const entry = installEntry("quoting", {
      schemaVersion: 1,
      target: nodeTarget,
      args: [...revealArguments, ...configured],
      env: [],
    });
    expect(JSON.parse(runEntry(entry).trim())).toEqual(configured);

    const caller = ["a b", 'c"d', "e\\f", "中文-参数"];
    const passthroughEntry = installEntry("quoting-caller", {
      schemaVersion: 1,
      target: nodeTarget,
      args: revealArguments,
      env: [],
    });
    expect(JSON.parse(runEntry(passthroughEntry, caller).trim())).toEqual(caller);
  });

  it("缺少配置、目标不存在或配置非法时以 127 失败并写明原因", () => {
    const missingConfig = installEntry("missing-config");
    const missingConfigFailure = runFailure(missingConfig);
    expect(missingConfigFailure.status).toBe(127);
    expect(missingConfigFailure.stderr).toContain("quin-preinstalled-entry-shim:");

    const badTarget = installEntry("bad-target", {
      schemaVersion: 1,
      target: join(workDir, "no-such-target.exe"),
      args: [],
      env: [],
    });
    expect(runFailure(badTarget).stderr).toContain("target not found");

    const unknownField = installEntry("unknown-field", shellConfig([], []));
    writeFileSync(
      join(workDir, "unknown-field.shim"),
      JSON.stringify({ schemaVersion: 1, target: cmdTarget, args: [], env: [], extra: 1 }),
      "utf8",
    );
    expect(runFailure(unknownField).stderr).toContain("unexpected field extra");

    const badSchema = installEntry("bad-schema", shellConfig([], []));
    writeFileSync(
      join(workDir, "bad-schema.shim"),
      JSON.stringify({ schemaVersion: 2, target: cmdTarget, args: [], env: [] }),
      "utf8",
    );
    expect(runFailure(badSchema).stderr).toContain("unsupported config schemaVersion");
  });

  it(
    "shim 被结束时目标一起结束，目标正常退出时后台后代保留",
    async () => {
      const pidFile = join(workDir, "target.pid");
      const entry = installEntry("job-lifecycle", {
        schemaVersion: 1,
        target: nodeTarget,
        args: ["-e", `require('fs').writeFileSync(process.env.QUIN_SHIM_PID_FILE, String(process.pid)); setTimeout(()=>{}, 60000);`],
        env: [{ name: "QUIN_SHIM_PID_FILE", action: "set", value: pidFile }],
      });
      const child = spawn(entry, [], { stdio: "ignore" });
      try {
        await waitFor(() => existsSync(pidFile), 10_000);
        const targetPid = Number(readFileSync(pidFile, "utf8"));
        expect(isRunning(targetPid)).toBe(true);
        child.kill("SIGKILL");
        await waitFor(() => !isRunning(targetPid), 10_000);
        expect(isRunning(targetPid)).toBe(false);
      } finally {
        child.kill("SIGKILL");
      }

      const grandFile = join(workDir, "grandchild.pid");
      const keepEntry = installEntry("keep-tree", {
        schemaVersion: 1,
        target: nodeTarget,
        args: [
          "-e",
          `const {spawn}=require('child_process');const p=spawn(process.execPath,['-e','setTimeout(()=>{},5000)'],{detached:true,stdio:'ignore'});p.unref();require('fs').writeFileSync(process.env.QUIN_SHIM_GRAND_FILE,String(p.pid));`,
        ],
        env: [{ name: "QUIN_SHIM_GRAND_FILE", action: "set", value: grandFile }],
      });
      try {
        execFileSync(keepEntry, [], { stdio: "ignore", timeout: 20_000 });
      } catch {
        // 目标自身的退出码不重要，只验证后台后代是否保留。
      }
      await waitFor(() => existsSync(grandFile), 10_000);
      const grandPid = Number(readFileSync(grandFile, "utf8"));
      try {
        expect(isRunning(grandPid)).toBe(true);
      } finally {
        try {
          execFileSync("taskkill", ["/PID", String(grandPid), "/F"], { stdio: "ignore" });
        } catch {
          // 已被回收时无需处理。
        }
      }
    },
    30_000,
  );
});

function isRunning(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    const output = execFileSync("tasklist", ["/FI", `PID eq ${pid}`, "/NH"], { encoding: "utf8" });
    return output.includes(String(pid));
  } catch {
    return false;
  }
}

async function waitFor(predicate: () => boolean, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("timed out waiting for condition");
}
