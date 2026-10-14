/**
 * `plugins/setHookTrust` 的真机冒烟（PRD-Quin-Work.md FR-6.12）。
 *
 * 验证的是**整条链**：协议 → handler → 配置写入 → 重新装载后 hook 的 runnable 变化。
 * 这条链的失败形态很隐蔽——命令返回成功、配置却写错位置，用户以为授权了而 hook 仍不跑，
 * 所以这里每一步都重新 `plugins/list` 核对结果，而不是相信写入接口的返回值。
 *
 * 全程在一个**临时 HOME** 里跑：hook 授权按设计只能写用户配置（工作区配置随仓库分发，
 * 不能替用户授权），所以必须隔离 home，否则会往真实 `~/.quin/cli/config.json` 里写字。
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const AGENT = process.argv[2];
if (!AGENT) throw new Error("usage: node smoke-plugin-hook-trust.mjs <path-to-quin.cjs>");

// 路径在这一步要"洗一遍"不是洁癖：Git Bash 传进来的 TEMP 是 8.3 短名
// （`C:\Users\AUT-DE~1\...`），而 agent 启动时会挂文件监听，libuv 在 Windows 上对短名
// 路径会触发 `fs-event.c` 断言并**直接崩掉子进程**（0xC0000409）。
// 必须用 `realpathSync.native`：普通 `realpathSync` 在这里原样返回短名（实测），
// 只有 native 走 `GetFinalPathNameByHandle` 才拿到长名。
const root = realpathSync.native(mkdtempSync(join(tmpdir(), "quin-hook-trust-smoke-")));
const home = join(root, "home");
const workspace = join(root, "ws");
const pluginRoot = join(root, "plugins", "acme");
mkdirSync(join(home, ".quin", "cli"), { recursive: true });
mkdirSync(join(workspace, ".quin"), { recursive: true });
mkdirSync(join(pluginRoot, ".quin-plugin"), { recursive: true });
writeFileSync(
  join(pluginRoot, ".quin-plugin", "plugin.json"),
  JSON.stringify({
    hooks: { PreToolUse: [{ matcher: "Bash", hooks: [{ command: "node", type: "command" }] }] },
    name: "acme",
    version: "1.0.0",
  }),
  "utf8",
);
writeFileSync(
  join(workspace, ".quin", "config.json"),
  JSON.stringify({ plugins: { dirs: [pluginRoot.replaceAll("\\", "/")] } }),
  "utf8",
);

const child = spawn(process.execPath, [AGENT, "agent-server", "--stdio"], {
  env: { ...process.env, HOME: home, USERPROFILE: home },
  stdio: ["pipe", "pipe", "pipe"],
});

let buffer = "";
const responses = new Map();
child.stdout.on("data", (chunk) => {
  buffer += chunk.toString("utf8");
  let index;
  while ((index = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, index).trim();
    buffer = buffer.slice(index + 1);
    if (line === "") continue;
    try {
      const frame = JSON.parse(line);
      if (frame.id !== undefined && ("result" in frame || "error" in frame)) {
        responses.set(frame.id, frame);
      }
    } catch {
      /* 非 JSON 行不是协议帧 */
    }
  }
});

const send = (id, method, params) =>
  child.stdin.write(`${JSON.stringify({ id, method, params })}\n`);
const waitFor = (id, ms) =>
  new Promise((resolve) => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (responses.has(id) || Date.now() - started > ms) {
        clearInterval(timer);
        resolve(responses.get(id) ?? null);
      }
    }, 200);
  });

const workspaceRef = {
  workspaceKey: workspace.replaceAll("\\", "/"),
  workspacePath: workspace.replaceAll("\\", "/"),
};
const acmeOf = (frame) => (frame?.result?.plugins ?? []).find((p) => p.name === "acme");

const verdict = [];
try {
  await waitFor(-1, 1500);
  send(1, "plugins/list", { workspace: workspaceRef });
  const before = await waitFor(1, 60_000);
  const acmeBefore = acmeOf(before);

  send(2, "plugins/setHookTrust", { workspace: workspaceRef, pluginId: "acme@inline", trusted: true });
  const trusted = await waitFor(2, 60_000);

  send(3, "plugins/list", { workspace: workspaceRef });
  const after = await waitFor(3, 60_000);
  const acmeAfter = acmeOf(after);

  send(4, "plugins/setHookTrust", {
    workspace: workspaceRef,
    pluginId: "acme@inline",
    trusted: false,
  });
  const revoked = await waitFor(4, 60_000);

  // 未知字段必须被拒（写通道 strict，防止"传错了字段却静默成功"）。
  send(5, "plugins/setHookTrust", {
    workspace: workspaceRef,
    pluginId: "acme@inline",
    trusted: true,
    scope: "workspace",
  });
  const strict = await waitFor(5, 60_000);

  const userConfigPath = join(home, ".quin", "cli", "config.json");
  let writtenTrust = null;
  try {
    const parsed = JSON.parse(readFileSync(userConfigPath, "utf8"));
    writtenTrust = parsed?.plugins?.trustedHookPlugins ?? null;
  } catch (error) {
    writtenTrust = `unreadable: ${error instanceof Error ? error.message : String(error)}`;
  }

  console.log("--- verdict");
  console.log(
    "before:",
    acmeBefore
      ? `hookTrusted=${String(acmeBefore.hookTrusted)} runnable=${String(acmeBefore.hookDetails?.[0]?.runnable)}`
      : "acme not discovered",
  );
  verdict.push(acmeBefore?.hookTrusted === false);
  console.log(
    "after trust:",
    acmeAfter
      ? `hookTrusted=${String(acmeAfter.hookTrusted)} runnable=${String(acmeAfter.hookDetails?.[0]?.runnable)}`
      : "acme not discovered",
  );
  verdict.push(acmeAfter?.hookTrusted === true && acmeAfter?.hookDetails?.[0]?.runnable === true);
  console.log(
    "setHookTrust result:",
    trusted?.error
      ? `ERROR ${JSON.stringify(trusted.error).slice(0, 200)}`
      : `trusted=${String(trusted?.result?.trusted)} hooks=${String(trusted?.result?.hooks?.length)} plugin=${String(trusted?.result?.plugin?.id)}`,
  );
  verdict.push(trusted?.result?.trusted === true && (trusted?.result?.hooks?.length ?? 0) === 1);
  console.log("revoke result:", revoked?.error ? "ERROR" : `trusted=${String(revoked?.result?.trusted)}`);
  verdict.push(revoked?.result?.trusted === false);
  console.log(
    "strict (extra scope field):",
    strict?.error ? `rejected ${String(strict.error.data?.message ?? "").slice(0, 80)}` : "NOT rejected",
  );
  verdict.push(Boolean(strict?.error));
  console.log("config written:", JSON.stringify(writtenTrust));
  console.log("all steps ok:", verdict.every(Boolean));
} finally {
  child.kill();
  try {
    rmSync(root, { force: true, recursive: true });
  } catch {
    /* 临时目录清不掉不影响结论 */
  }
}
