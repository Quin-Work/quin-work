import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  BROWSER_STATE_CONFLICT_ERROR,
  BROWSER_STATE_REQUIRES_HEADLESS_ERROR,
  resolveBrowserStateSelection,
  validateBrowserStateFlags,
} from "../src/browser-state-option.js";

/**
 * `--browser-state` / `--no-browser-state` 的选项语义。
 *
 * 只测「标志校验 + 选择解析」这两件纯逻辑：上游那套驱动整个 `run()` 的集成用例依赖上游独有的
 * 夹具（模型与会话装配），Quin 侧由 CLI 冒烟另行覆盖。
 */
async function withFixture(
  run: (input: { root: string; home: string; defaultPath: string }) => Promise<void>,
): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "quin-browser-state-"));
  const home = join(root, "home");
  await mkdir(join(home, ".quin", "cli"), { recursive: true });
  try {
    await run({ root, home, defaultPath: join(home, ".quin", "cli", "browser-state.json") });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

test("状态标志必须与 --browser-use=headless 同时使用", () => {
  assert.equal(
    validateBrowserStateFlags({
      browserUse: undefined,
      explicitPath: "state.json",
      disabled: false,
    }),
    BROWSER_STATE_REQUIRES_HEADLESS_ERROR,
  );
  assert.equal(
    validateBrowserStateFlags({ browserUse: "headless", explicitPath: undefined, disabled: true }),
    undefined,
  );
});

test("两个状态标志互斥", () => {
  assert.equal(
    validateBrowserStateFlags({
      browserUse: "headless",
      explicitPath: "state.json",
      disabled: true,
    }),
    BROWSER_STATE_CONFLICT_ERROR,
  );
});

test("--no-browser-state 不读任何文件", async () => {
  await withFixture(async ({ root, home }) => {
    const result = await resolveBrowserStateSelection({
      explicitPath: undefined,
      disabled: true,
      launchCwd: root,
      env: { HOME: home },
      platform: "linux",
    });
    assert.deepEqual(result, { ok: true, notices: [] });
  });
});

test("默认文件不存在时静默跳过", async () => {
  await withFixture(async ({ root, home }) => {
    const result = await resolveBrowserStateSelection({
      explicitPath: undefined,
      disabled: false,
      launchCwd: root,
      env: { HOME: home },
      platform: "linux",
    });
    assert.deepEqual(result, { ok: true, notices: [] });
  });
});

test("默认文件存在时给出选择与提示", async () => {
  await withFixture(async ({ root, home, defaultPath }) => {
    await writeFile(defaultPath, JSON.stringify({ cookies: [], origins: [] }));
    const result = await resolveBrowserStateSelection({
      explicitPath: undefined,
      disabled: false,
      launchCwd: root,
      env: { HOME: home },
      platform: "linux",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.deepEqual(result.selection, { source: "default", path: defaultPath });
    // 过宽权限可能再补一条提示（取决于文件系统给的 mode），这里只钉「默认位置」那条。
    assert.ok(result.notices.some((notice) => /--no-browser-state/.test(notice)));
  });
});

test("显式相对路径按启动目录解析", async () => {
  await withFixture(async ({ root, home }) => {
    await writeFile(join(root, "state.json"), JSON.stringify({ cookies: [], origins: [] }));
    const result = await resolveBrowserStateSelection({
      explicitPath: "state.json",
      disabled: false,
      launchCwd: root,
      env: { HOME: home },
      platform: "linux",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.deepEqual(result.selection, { source: "explicit", path: join(root, "state.json") });
  });
});

test("显式文件缺失时报错并给出路径", async () => {
  await withFixture(async ({ root, home }) => {
    const result = await resolveBrowserStateSelection({
      explicitPath: "missing.json",
      disabled: false,
      launchCwd: root,
      env: { HOME: home },
      platform: "linux",
    });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.match(result.error, /not found/);
    assert.match(result.error, /missing\.json/);
  });
});

test("默认文件格式非法时 fail closed", async () => {
  await withFixture(async ({ root, home, defaultPath }) => {
    await writeFile(defaultPath, JSON.stringify({ cookies: [{ name: "a" }] }));
    const result = await resolveBrowserStateSelection({
      explicitPath: undefined,
      disabled: false,
      launchCwd: root,
      env: { HOME: home },
      platform: "linux",
    });
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.match(result.error, /does not match the Playwright storage state format/);
  });
});

test("未知字段给出一条提示", async () => {
  await withFixture(async ({ root, home, defaultPath }) => {
    await writeFile(defaultPath, JSON.stringify({ cookies: [], origins: [], extraField: true }));
    const result = await resolveBrowserStateSelection({
      explicitPath: undefined,
      disabled: false,
      launchCwd: root,
      env: { HOME: home },
      // 默认路径按平台取 HOME / USERPROFILE；显式给 linux 才能用上夹具里的 HOME。
      platform: "linux",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.ok(result.notices.some((notice) => notice.includes("extraField")));
  });
});
