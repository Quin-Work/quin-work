import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { OWNER_ONLY_DIRECTORY_MODE, ensureOwnerOnlyDirectory } from "@quin/shared/node";
import {
  ensurePrivateQuinDataDirectories,
  getAppConfigDir,
  getQuinDataRootDir,
  setDataBaseDir,
} from "../src/paths.js";

/**
 * 数据目录权限 0700（PRD-Quin-Work.md FR-3.10）。
 *
 * 这条要求的实际价值在 POSIX 上：`~/.quin/v2` 里放着账号库（口令哈希、会话表）、设置、
 * 审计日志与崩溃记录，同机其它用户不该读到。Windows 没有 POSIX 权限位，`chmod` 对目录
 * 不生效——那里只断言"目录存在"，并且**显式**说明为什么跳过（而不是静默通过）。
 *
 * 另一条同样重要：**已存在的目录也要收紧**。升级上来的用户目录是早先版本按默认
 * umask（常见 0755）建的，只做 `mkdir(mode)` 对他们完全没有效果。
 */

const isPosix = process.platform !== "win32";

async function modeOf(path: string): Promise<number> {
  return (await stat(path)).mode & 0o777;
}

test("ensureOwnerOnlyDirectory：新建目录是 0700（POSIX）", async () => {
  const dir = await mkdtemp(join(tmpdir(), "quin-private-dir-"));
  const target = join(dir, "fresh", "nested");
  try {
    await ensureOwnerOnlyDirectory(target);
    assert.equal((await stat(target)).isDirectory(), true);
    if (isPosix) {
      assert.equal(await modeOf(target), 0o700);
    } else {
      // Windows：没有 POSIX 权限位，这里能验证的只有"目录建出来了"。
      assert.equal(process.platform, "win32");
    }
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});

test("ensureOwnerOnlyDirectory：已存在的宽松目录会被收紧（升级路径）", async () => {
  const dir = await mkdtemp(join(tmpdir(), "quin-private-dir-existing-"));
  const target = join(dir, "loose");
  try {
    // 模拟旧版本用默认 umask 建的目录。
    await mkdir(target, { recursive: true, mode: 0o755 });
    if (isPosix) {
      await assert.doesNotReject(async () => {
        assert.equal(await modeOf(target), 0o755, "前提：先有一个宽松目录");
      });
    }
    await ensureOwnerOnlyDirectory(target);
    if (isPosix) {
      assert.equal(await modeOf(target), 0o700, "已存在的目录必须被 chmod 收紧");
    }
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});

test("ensurePrivateQuinDataDirectories：~/.quin 与 ~/.quin/v2 都在且被收紧", async () => {
  const base = await mkdtemp(join(tmpdir(), "quin-data-root-"));
  const previous = getAppConfigDir();
  void previous;
  setDataBaseDir(base);
  try {
    await ensurePrivateQuinDataDirectories();
    const root = getQuinDataRootDir();
    const config = getAppConfigDir();
    assert.equal((await stat(root)).isDirectory(), true);
    assert.equal((await stat(config)).isDirectory(), true);
    if (isPosix) {
      assert.equal(await modeOf(root), 0o700);
      assert.equal(await modeOf(config), 0o700);
    }
  } finally {
    setDataBaseDir(null);
    await rm(base, { force: true, recursive: true });
  }
});

test("chmod 0700 的逻辑在任意平台上都可验证（注入替身，不依赖 posix 权限位）", async () => {
  const calls: Array<{ mode: number; path: string }> = [];
  const mkdirCalls: Array<{ mode: number; path: string }> = [];

  // posix：mkdir 带 0700，且真的 chmod 0700（已存在目录靠这一条收紧）。
  await ensureOwnerOnlyDirectory("/data/.quin", {
    chmod: async (path, mode) => {
      calls.push({ mode, path });
    },
    mkdir: async (path, options) => {
      mkdirCalls.push({ mode: options.mode, path });
    },
    platform: "linux",
  });
  assert.deepEqual(mkdirCalls, [{ mode: OWNER_ONLY_DIRECTORY_MODE, path: "/data/.quin" }]);
  assert.deepEqual(calls, [{ mode: OWNER_ONLY_DIRECTORY_MODE, path: "/data/.quin" }]);

  // windows：仍然带上 0700 去 mkdir（新目录走这条），但不 chmod——那里没有 POSIX 权限位。
  calls.length = 0;
  mkdirCalls.length = 0;
  await ensureOwnerOnlyDirectory("C:/data/.quin", {
    chmod: async (path, mode) => {
      calls.push({ mode, path });
    },
    mkdir: async (path, options) => {
      mkdirCalls.push({ mode: options.mode, path });
    },
    platform: "win32",
  });
  assert.equal(mkdirCalls.length, 1);
  assert.equal(mkdirCalls[0]?.mode, OWNER_ONLY_DIRECTORY_MODE);
  assert.deepEqual(calls, [], "Windows 不做 chmod：那是操作系统事实，不是静默跳过");
});
