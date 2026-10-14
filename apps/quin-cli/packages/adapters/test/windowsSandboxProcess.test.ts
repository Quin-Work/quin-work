import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createWindowsLowIntegritySandbox } from "../src/sandbox/windows-sandbox.js";
import { createWindowsSandboxSpawner } from "../src/sandbox/windows-sandbox-process.js";

/**
 * Windows 低完整性进程的**流式**封装（PRD-Quin-Work.md FR-6.2）。
 *
 * 为什么这一层要单独存在：真实的工具执行要的是 `ChildProcess` 那套契约——边跑边收输出、
 * 有退出码、能取消。上一版后端只有"跑完再读"，接不进那条路径；本模块把它补出来。
 *
 * 用例全是真机（Windows + koffi 才跑），钉五件事：输出能收到、退出码对、超时能终止、
 * 取消能终止、**被终止的是整棵树而不是直接子进程**（最后这条是本文件存在的理由，见下面注释）。
 * **没有钉**的：stdin、信号语义（Windows 本来没有）、大量输出的背压。
 */

const spawner = createWindowsSandboxSpawner();
const runnable = process.platform === "win32" && spawner.available;

const comspec = (): string => process.env.ComSpec ?? "C:\\Windows\\System32\\cmd.exe";

function collect(stream: NodeJS.ReadableStream): Promise<string> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

function cleanupTolerantly(dir: string): void {
  // 进程树被终止后，cwd 的句柄释放有一小段延迟；重试几次即可。
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      rmSync(dir, { force: true, recursive: true });
      return;
    } catch {
      const until = Date.now() + 100;
      while (Date.now() < until) { /* 短暂等待句柄释放 */ }
    }
  }
}

/**
 * 查"按命令行标记匹配的 ping 幸存者"。
 *
 * 为什么需要它：上一版把进程挂进 Job 是在 `CreateProcess` **之后**异步做的，而 Job 成员资格是
 * 创建时继承的——`cmd` 在这段窗口里已经起了 `ping`，于是 `ping` 不在 Job 里；终止之后它变成孤儿
 * 继续跑（实测就是这么发现的）。所以"退出码非零、很快返回"**不足以**证明终止生效，必须真的去
 * 系统里找一个可能活下来的后代进程。用 `-w` 的毫秒数给每条用例一个独一无二的标记。
 */
async function pingSurvivors(marker: string): Promise<string[]> {
  const { execFile } = await import("node:child_process");
  const script =
    "Get-CimInstance Win32_Process -Filter \"Name='ping.exe'\" | " +
    "Where-Object { $_.CommandLine -like '*" + marker + "*' } | " +
    "Select-Object -ExpandProperty CommandLine";
  return new Promise((resolve) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-Command", script],
      { timeout: 20_000, windowsHide: true },
      (error, stdout) => resolve(error ? [] : stdout.split(/\r?\n/).filter((line) => line.trim().length > 0)),
    );
  });
}

async function waitForTreeGone(marker: string, budgetMs: number): Promise<string[]> {
  const deadline = Date.now() + budgetMs;
  let survivors = await pingSurvivors(marker);
  while (survivors.length > 0 && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    survivors = await pingSurvivors(marker);
  }
  return survivors;
}

test("可用性如实报告", () => {
  if (process.platform !== "win32") {
    assert.equal(spawner.available, false);
    assert.ok(spawner.unavailableReason);
    return;
  }
  assert.equal(spawner.available, true, spawner.unavailableReason ?? "");
});

test("同一进程里同时加载「流式封装」与「后端」两个入口不会互相踩（koffi 类型名是进程级全局）", () => {
  // 这条用例是给一次真实故障留的护栏：曾有两个模块各自声明 `SID_AND_ATTRIBUTES` / `HANDLE` 等
  // 同名 koffi 类型，单独跑都正常，同一个进程里一起加载就抛 `Duplicate type name`——表现为
  // "沙箱莫名其妙不可用"。现在声明只在绑定模块里出现一次。
  const backend = createWindowsLowIntegritySandbox();
  if (process.platform !== "win32") {
    assert.equal(backend.available, false);
    return;
  }
  assert.equal(backend.available, true, backend.unavailableReason ?? "");
  assert.equal(spawner.available, true, spawner.unavailableReason ?? "");
});

test("流式读取 stdout 与退出码", async () => {
  if (!runnable) return;
  const cwd = mkdtempSync(join(tmpdir(), "quin-sbx-stream-"));
  try {
    const child = spawner.spawn({
      commandLine: `"${comspec()}" /c echo streamed-output`,
      cwd,
    });
    const [code, stdout] = await Promise.all([child.exited, collect(child.stdout)]);
    assert.equal(code, 0);
    assert.match(stdout, /streamed-output/);
    assert.equal(child.treeTermination, "job-object");
  } finally {
    cleanupTolerantly(cwd);
  }
});

test("退出码透传：命令失败时拿到非零（工具侧要据此判成败）", async () => {
  if (!runnable) return;
  const cwd = mkdtempSync(join(tmpdir(), "quin-sbx-code-"));
  try {
    const child = spawner.spawn({ commandLine: `"${comspec()}" /c exit 7`, cwd });
    assert.equal(await child.exited, 7);
  } finally {
    cleanupTolerantly(cwd);
  }
});

test("超时终止：长命令到点被杀，不会挂着不放，且整个进程树都停掉", async () => {
  if (!runnable) return;
  const cwd = mkdtempSync(join(tmpdir(), "quin-sbx-timeout-"));
  // `-w 901` 只是给这条用例一个独一无二的命令行标记，好让"幸存者"查询只认自己起的那个 ping。
  const marker = "-w 901";
  try {
    // 用 `ping` 当"长命令"：`timeout /t` 在无控制台的沙箱里会立刻报错退出，
    // 那样测的就不是超时路径了（第一版正是这样，218ms 就"通过"）。
    const child = spawner.spawn({
      commandLine: `"${comspec()}" /c ping -n 30 ${marker} 127.0.0.1 >nul`,
      cwd,
      pollIntervalMs: 20,
      timeoutMs: 500,
    });
    const started = Date.now();
    const code = await child.exited;
    const elapsed = Date.now() - started;
    assert.notEqual(code, 0, "被终止的进程退出码应当非零");
    assert.ok(elapsed < 15_000, `应当在超时后很快结束（实际 ${elapsed}ms），而不是等命令自己跑完`);

    const survivors = await waitForTreeGone(marker, 10_000);
    assert.deepEqual(survivors, [], "终止必须作用在整棵进程树上：`cmd` 起的那层 `ping` 不该活下来");
  } finally {
    cleanupTolerantly(cwd);
  }
});

test("主动取消：kill() 后 exited 立刻结算，且整个进程树都停掉", async () => {
  if (!runnable) return;
  const cwd = mkdtempSync(join(tmpdir(), "quin-sbx-kill-"));
  const marker = "-w 902";
  try {
    const child = spawner.spawn({
      commandLine: `"${comspec()}" /c ping -n 30 ${marker} 127.0.0.1 >nul`,
      cwd,
      pollIntervalMs: 20,
    });
    const started = Date.now();
    child.kill();
    const code = await child.exited;
    assert.notEqual(code, 0);
    assert.ok(Date.now() - started < 10_000, "取消后不该还要等命令自己结束");

    const survivors = await waitForTreeGone(marker, 10_000);
    assert.deepEqual(survivors, [], "取消必须作用在整棵进程树上");
  } finally {
    cleanupTolerantly(cwd);
  }
});

test("环境块：注入的变量在沙箱进程里可见（含中文，UTF-16 块没被 ANSI 解析）", async () => {
  if (!runnable) return;
  const cwd = mkdtempSync(join(tmpdir(), "quin-sbx-env-"));
  try {
    // 用 node 当子进程而不是 cmd：`cmd /c echo` 会按**控制台代码页**（本机 GBK）输出中文，
    // 测试侧按 UTF-8 解码只会得到乱码——那测的是编码，不是环境块。node 直接写 UTF-8 字节，
    // 于是这条用例同时验证两件事：变量注入生效、以及 UTF-16 块没被当 ANSI 解析（中文没烂）。
    const child = spawner.spawn({
      commandLine: `"${process.execPath}" -e "process.stdout.write(process.env.QUIN_SANDBOX_PROBE ?? 'MISSING')"`,
      cwd,
      env: {
        QUIN_SANDBOX_PROBE: "值-中文-ok",
        SystemRoot: process.env.SystemRoot ?? "C:\\Windows",
      },
    });
    const [code, stdout] = await Promise.all([child.exited, collect(child.stdout)]);
    assert.equal(code, 0);
    assert.match(stdout, /值-中文-ok/u, `注入的变量必须原样可见；stdout=${JSON.stringify(stdout)}`);
  } finally {
    cleanupTolerantly(cwd);
  }
});

test("环境块：只带注入的变量（父进程独有的变量不该漏进去）", async () => {
  if (!runnable) return;
  const cwd = mkdtempSync(join(tmpdir(), "quin-sbx-env2-"));
  process.env["QUIN_PARENT_ONLY_PROBE"] = "parent-value";
  try {
    const child = spawner.spawn({
      commandLine: `"${comspec()}" /c echo [%QUIN_PARENT_ONLY_PROBE%]`,
      cwd,
      env: { SystemRoot: process.env.SystemRoot ?? "C:\\Windows" },
    });
    const [code, stdout] = await Promise.all([child.exited, collect(child.stdout)]);
    assert.equal(code, 0);
    assert.doesNotMatch(
      stdout,
      /parent-value/u,
      "给了环境块就该按块来：父进程独有的变量不该出现（否则代理/凭据会意外泄漏进沙箱）",
    );
  } finally {
    delete process.env["QUIN_PARENT_ONLY_PROBE"];
    cleanupTolerantly(cwd);
  }
});

test("文件输出：输出直接落到文件，且退出之后文件内容完整（这正是工具适配器要的形态）", async () => {
  if (!runnable) return;
  const { readFileSync } = await import("node:fs");
  const cwd = mkdtempSync(join(tmpdir(), "quin-sbx-file-"));
  const outPath = join(cwd, "out.txt");
  try {
    const child = spawner.spawn({
      commandLine: `"${comspec()}" /c echo file-output-ok`,
      cwd,
      output: { mergedPath: outPath },
      pollIntervalMs: 20,
    });
    // 文件模式下没有可读流（与 child_process 的 stdout 被重定向到文件时 child.stdout === null 同义）。
    assert.equal(child.stdout, null);
    assert.equal(child.stderr, null);
    assert.equal(await child.exited, 0);
    // 关键：**退出之后**读文件必须拿到完整内容——工具适配器就是"等结束再读文件"。
    assert.match(readFileSync(outPath, "utf8"), /file-output-ok/u);
  } finally {
    cleanupTolerantly(cwd);
  }
});

test("文件输出：大批量输出不截断，且 stdout 与 stderr 合并到同一文件", async () => {
  if (!runnable) return;
  const { readFileSync, statSync } = await import("node:fs");
  const cwd = mkdtempSync(join(tmpdir(), "quin-sbx-file-big-"));
  const outPath = join(cwd, "big.txt");
  // 200KB：远超一次 ReadFile 的 64KB 块，任何"搬一半就通知上层"的实现都会在这里露馅。
  const bytes = 200 * 1024;
  try {
    const child = spawner.spawn({
      commandLine: `"${process.execPath}" -e "process.stdout.write('x'.repeat(${bytes})); process.stderr.write('ERR-MARK');"`,
      cwd,
      output: { mergedPath: outPath },
      pollIntervalMs: 20,
      timeoutMs: 60_000,
    });
    assert.equal(await child.exited, 0);
    assert.equal(statSync(outPath).size, bytes + "ERR-MARK".length, "文件大小必须与写入字节数一致（不截断）");
    const content = readFileSync(outPath, "utf8");
    assert.equal(content.length, bytes + 8);
    assert.match(content, /ERR-MARK$/u, "stderr 必须落在同一个文件里（合并输出）");
  } finally {
    cleanupTolerantly(cwd);
  }
});
