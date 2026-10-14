import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { ADMX_REGISTRY_KEY_LABEL, buildAdmxTemplate, buildMacosPolicyProfile } from "@quin/adapters/config";
import { runPolicyCommand } from "../src/policy-command.js";

/**
 * `quin policy templates`（PRD-Quin-Work.md FR-9.11 的命令层）。
 *
 * 命令层要守的不是 XML 生成（那在 adapters 的用例里），而是三件边界：
 *   ① 内容与生成器**逐字一致**（命令层不得自己拼模板）；
 *   ② 策略内容非法时**一个文件都不写**（半套模板比报错更难查）；
 *   ③ 不给 `--from` 时只说"没生成描述文件"，而不是替你猜一份策略内容。
 */

function captureContext() {
  const out: string[] = [];
  const err: string[] = [];
  return {
    ctx: {
      stderr: { write: (chunk: string) => err.push(chunk) },
      stdout: { write: (chunk: string) => out.push(chunk) },
    } as never,
    stderr: () => err.join(""),
    stdout: () => out.join(""),
  };
}

function makeOutDir(): string {
  return mkdtempSync(join(tmpdir(), "quin-policy-cli-"));
}

const deps = (cwd: string): never => ({ cwd: () => cwd }) as never;

test("用法：没有子命令时打印用法并以 0 退出；未知子命令以非零退出", async () => {
  const { ctx, stdout, stderr } = captureContext();
  assert.equal(await runPolicyCommand(ctx, deps(process.cwd()), []), 0);
  assert.match(stdout(), /quin policy templates/u);

  const unknown = captureContext();
  assert.equal(await runPolicyCommand(unknown.ctx, deps(process.cwd()), ["nope"]), 1);
  assert.match(unknown.stderr(), /policy/u);
  assert.equal(stderr(), "");
});

test("templates：写出 ADMX 与两份 ADML，内容与生成器逐字一致，且不生成描述文件", async () => {
  const outDir = makeOutDir();
  const { ctx, stdout } = captureContext();
  const code = await runPolicyCommand(ctx, deps(outDir), ["templates", "--out", outDir]);
  assert.equal(code, 0);

  const template = buildAdmxTemplate();
  assert.equal(readFileSync(join(outDir, "QuinWork.admx"), "utf8"), template.admx);
  assert.equal(readFileSync(join(outDir, "en-US", "QuinWork.adml"), "utf8"), template.adml["en-US"]);
  assert.equal(readFileSync(join(outDir, "zh-CN", "QuinWork.adml"), "utf8"), template.adml["zh-CN"]);
  assert.equal(existsSync(join(outDir, "QuinWork.mobileconfig")), false);
  assert.match(stdout(), /--from/u, "没给 --from 时要说清为什么没有描述文件");
  assert.match(stdout(), new RegExp(ADMX_REGISTRY_KEY_LABEL.replace(/\\/gu, "\\\\"), "u"));
});

test("templates --from：描述文件与生成器逐字一致（同一份策略内容）", async () => {
  const workDir = makeOutDir();
  const policyPath = join(workDir, "policy.json");
  writeFileSync(policyPath, JSON.stringify({ fallbackMode: "plan", requireSandbox: true }), "utf8");

  const { ctx, stdout } = captureContext();
  assert.equal(await runPolicyCommand(ctx, deps(workDir), ["templates", "--out", "templates", "--from", "policy.json"]), 0);
  const outDir = join(workDir, "templates");
  const profile = buildMacosPolicyProfile({ policies: { fallbackMode: "plan", requireSandbox: true } });
  assert.equal(profile.ok, true);
  if (!profile.ok) return;
  assert.equal(readFileSync(join(outDir, "QuinWork.mobileconfig"), "utf8"), profile.profile);
  assert.match(stdout(), /MDM/u);
});

test("策略内容非法时非零退出，且一个文件都不写（先算完再落盘）", async () => {
  const workDir = makeOutDir();
  const unknownKey = join(workDir, "unknown.json");
  writeFileSync(unknownKey, JSON.stringify({ nope: true }), "utf8");
  const outDir = join(workDir, "out");

  const unknown = captureContext();
  assert.equal(await runPolicyCommand(unknown.ctx, deps(workDir), ["templates", "--out", outDir, "--from", unknownKey]), 1);
  assert.match(unknown.stderr(), /未知键/u);
  assert.equal(existsSync(join(outDir, "QuinWork.admx")), false, "失败的运行不该留下半套模板");

  const brokenJson = join(workDir, "broken.json");
  writeFileSync(brokenJson, "{", "utf8");
  const broken = captureContext();
  assert.equal(await runPolicyCommand(broken.ctx, deps(workDir), ["templates", "--out", outDir, "--from", brokenJson]), 1);
  assert.match(broken.stderr(), /不是合法 JSON/u);
  assert.equal(existsSync(join(outDir, "QuinWork.admx")), false);

  const missing = captureContext();
  assert.equal(await runPolicyCommand(missing.ctx, deps(workDir), ["templates", "--out", outDir, "--from", join(workDir, "nope.json")]), 1);
  assert.match(missing.stderr(), /读不到/u);
  assert.equal(existsSync(join(outDir, "QuinWork.admx")), false);
});

test("--json：输出可解析，含输出目录、注册表位置与每个文件", async () => {
  const outDir = makeOutDir();
  const { ctx, stdout } = captureContext();
  assert.equal(await runPolicyCommand(ctx, deps(outDir), ["templates", "--out", outDir, "--json"]), 0);
  const parsed = JSON.parse(stdout()) as { files: { path: string }[]; outDir: string; registryKey: string };
  assert.equal(parsed.outDir, outDir);
  assert.equal(parsed.registryKey, ADMX_REGISTRY_KEY_LABEL);
  assert.deepEqual(
    parsed.files.map((file) => file.path).slice().sort(),
    [join(outDir, "QuinWork.admx"), join(outDir, "en-US", "QuinWork.adml"), join(outDir, "zh-CN", "QuinWork.adml")].sort(),
  );
});

test("重复运行覆盖同名文件（管理员改了策略重跑一次即可）", async () => {
  const outDir = makeOutDir();
  const first = captureContext();
  assert.equal(await runPolicyCommand(first.ctx, deps(outDir), ["templates", "--out", outDir]), 0);
  writeFileSync(join(outDir, "QuinWork.admx"), "占位内容", "utf8");
  const second = captureContext();
  assert.equal(await runPolicyCommand(second.ctx, deps(outDir), ["templates", "--out", outDir]), 0);
  assert.equal(readFileSync(join(outDir, "QuinWork.admx"), "utf8"), buildAdmxTemplate().admx);
});
