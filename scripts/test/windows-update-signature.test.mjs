import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import {
  buildWindowsRuntimeTools,
  isRuntimeHostReady,
  verifyRuntimeHostPe,
} from "../build-windows-runtime-host.mjs";

// 原生验签器的真实行为验收：构建产物、缓存判定与 WinVerifyTrust 分层结果。
// 只在本机装有 MSVC/CMake 的 Windows 上执行；不属于默认单测链路。
const run = promisify(execFile);
const VERIFIER_FILE = "quin-update-signature.exe";
const execOptions = { encoding: "buffer", windowsHide: true, timeout: 30_000 };
const decodeUtf8 = (bytes) => new TextDecoder("utf-8", { fatal: true }).decode(bytes);

async function verify(helper, fixture) {
  // 只启动仓库编译的验签器；样本 EXE 仅读取，绝不执行。
  const { stdout, stderr } = await run(helper, [fixture], execOptions);
  assert.equal(stderr.length, 0);
  return JSON.parse(decodeUtf8(stdout));
}

function expectFailure(result, expected) {
  assert.equal(result.result, expected, JSON.stringify(result));
  assert.ok(Number.isSafeInteger(result.code) && result.code !== 0, JSON.stringify(result));
  assert.deepEqual(Object.keys(result).sort(), ["code", "result"]);
}

function tamperCodeSection(bytes) {
  const pe = bytes.readUInt32LE(60);
  const sectionCount = bytes.readUInt16LE(pe + 6);
  let section = pe + 24 + bytes.readUInt16LE(pe + 20);
  for (let i = 0; i < sectionCount; i++, section += 40) {
    if (bytes.toString("ascii", section, section + 5) !== ".text") continue;
    const offset = bytes.readUInt32LE(section + 20);
    assert.ok(offset > 0 && offset < bytes.length, "invalid .text fixture offset");
    bytes[offset] ^= 1;
    return bytes;
  }
  assert.fail("embedded fixture must have a .text section");
}

test(
  "Windows 更新验签器：构建缓存与原生 Authenticode 分层结果",
  { skip: process.platform !== "win32", timeout: 300_000 },
  async (t) => {
    const outputDir = await mkdtemp(join(tmpdir(), "quin-update-signature-test-"));
    t.after(() => rm(outputDir, { recursive: true, force: true, maxRetries: 3 }));
    const arch = process.arch;
    const helper = join(outputDir, VERIFIER_FILE);

    await t.test("构建产物可缓存复用且带验签器摘要", async () => {
      await buildWindowsRuntimeTools({ arch, outputDir });
      assert.equal(await isRuntimeHostReady(outputDir, arch), true);
      verifyRuntimeHostPe(await readFile(helper), arch);
      // 缺少验签器摘要时必须判定未就绪，否则旧产物会被当成新验签器复用。
      const manifestPath = join(outputDir, "build.json");
      const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
      await writeFile(manifestPath, JSON.stringify({ ...manifest, updateSignature: "stale" }));
      assert.equal(await isRuntimeHostReady(outputDir, arch), false);
      await writeFile(manifestPath, JSON.stringify(manifest));
    });

    await t.test("未签名文件被判定为 invalid", async () => {
      expectFailure(await verify(helper, helper), "invalid");
    });

    await t.test("不存在的文件被判定为 unavailable", async () => {
      expectFailure(await verify(helper, join(outputDir, "missing.exe")), "unavailable");
    });

    await t.test("被篡改的签名文件被判定为 invalid", async () => {
      const source = join(process.env.SystemRoot, "System32", "notepad.exe");
      const signed = await verify(helper, source);
      if (signed.result !== "valid") {
        // 精简镜像可能不带签名样本；协议其余分支已由上面两例覆盖。
        t.diagnostic(`signed fixture unavailable: ${JSON.stringify(signed)}`);
        return;
      }
      assert.ok(typeof signed.subject === "string" && signed.subject.trim());
      const tampered = join(outputDir, "tampered.exe");
      await copyFile(source, tampered);
      await writeFile(tampered, tamperCodeSection(await readFile(tampered)));
      expectFailure(await verify(helper, tampered), "invalid");
    });
  },
);
