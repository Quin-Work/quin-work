import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  WindowsCuaDevRuntimeResolutionError,
  resolveWindowsCuaRuntime,
} from "../src/cua-permission-broker/windowsCuaDevRuntime.js";
import { buildCuaRuntime } from "../../../scripts/build-cua-runtime.mjs";

/**
 * 产线 runtime 的打包与校验（PRD FR-7 的产线契约）。
 *
 * 这一层的价值全在"清单与文件**真的**对得上"：宿主在产线模式下按清单校验哈希，
 * 哈希对不上就起不来——而这类问题如果只在打包机上发现，代价是"发版后 Computer Use 全挂"。
 * 所以这里不测"函数被调用了"，而是**真的打一份 runtime，再让真实的校验器去验它**。
 */

/**
 * 测试用的临时产物根：**放系统临时目录**，不落在仓库里。
 *
 * 为什么强调这一点：打包产物里有 1.3MB 的 `helper-entry.cjs`（三万多行），
 * 留在仓库根会被 lint 的 `max-lines` 与 knip 的"未使用文件"各报一次——
 * 库里的测试跑一遍就把门禁弄红，是最没必要的那种红。
 */
const fixtures = join(tmpdir(), "luan-cua-runtime-test");

/**
 * 产线布局：校验器找的是 `<resources>/tools/cua-helper`（见 `PRODUCT_RUNTIME_SEGMENTS`），
 * 所以测试也按这个布局摆，而不是"随便找个目录"。
 */
async function buildPackagedFixture(label: string) {
  const resourcesPath = join(fixtures, label, "resources");
  const runtimeDir = join(resourcesPath, "tools", "cua-helper");
  const result = await buildCuaRuntime({ arch: "x64", out: runtimeDir });
  // 校验器要求"配置的资源目录就是它的物理路径"（防 symlink/junction 逃逸）：
  // Windows 的临时目录常被短名/联接绕一圈，所以这里先 realpath 再交进去。
  const resources = await realpath(resourcesPath);
  return { resources, result };
}

test("打包：清单字段与真实哈希都齐（entry/addon 必须不同且有 64 位十六进制哈希）", async () => {
  const { result } = await buildPackagedFixture("fields");

  assert.equal(result.manifest.schemaVersion, 1);
  assert.equal(result.manifest.packageName, "@luan/cua");
  assert.equal(result.manifest.platform, "win32");
  assert.match(result.manifest.sha256.entry, /^[0-9a-f]{64}$/u);
  assert.match(result.manifest.sha256.addon, /^[0-9a-f]{64}$/u);
  assert.notEqual(result.manifest.entry, result.manifest.addon);

  // 清单里的哈希必须是**文件此刻**的哈希（构建期算的，不是抄的）。
  const entryBytes = await readFile(result.entryPath);
  assert.equal(createHash("sha256").update(entryBytes).digest("hex"), result.manifest.sha256.entry);
});

test("产物能过真实校验器：按 <resources>/tools/cua-helper 布局落地", async () => {
  const { resources, result } = await buildPackagedFixture("ok");
  const runtime = await resolveWindowsCuaRuntime({
    arch: "x64",
    electronVersion: result.manifest.electronVersion,
    platform: "win32",
    resourcesPath: resources,
  });
  assert.equal(runtime.entryPath.endsWith("helper-entry.cjs"), true);
  assert.equal(runtime.addonPath.endsWith("helper-addon.cjs"), true);
  assert.equal(runtime.commandEnv.ELECTRON_RUN_AS_NODE, "1");
});

test("篡改一个字节：校验器必须报 artifact-integrity-mismatch（不是静默放过）", async () => {
  const { resources, result } = await buildPackagedFixture("tampered");
  await writeFile(result.addonPath, "// tampered\n", "utf8");

  await assert.rejects(
    () =>
      resolveWindowsCuaRuntime({
        arch: "x64",
        electronVersion: result.manifest.electronVersion,
        platform: "win32",
        resourcesPath: resources,
      }),
    (error: unknown) => {
      assert.ok(error instanceof WindowsCuaDevRuntimeResolutionError);
      assert.equal(error.reason, "artifact-integrity-mismatch");
      return true;
    },
  );
});

test("清单与运行时版本不符：报 incompatible-runtime-manifest（宁可起不来也不降级）", async () => {
  const { resources } = await buildPackagedFixture("wrong-version");
  await assert.rejects(
    () =>
      resolveWindowsCuaRuntime({
        arch: "x64",
        electronVersion: "0.0.0-not-this-one",
        platform: "win32",
        resourcesPath: resources,
      }),
    (error: unknown) => {
      assert.ok(error instanceof WindowsCuaDevRuntimeResolutionError);
      assert.equal(error.reason, "incompatible-runtime-manifest");
      return true;
    },
  );
});

// 跑完清掉临时产物（1.3MB × 4 份留在磁盘上没有意义；下次运行会重建）。
test.after(async () => {
  await rm(fixtures, { force: true, recursive: true }).catch(() => undefined);
});
