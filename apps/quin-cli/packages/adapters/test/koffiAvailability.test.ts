import assert from "node:assert/strict";
import test from "node:test";
import { isKoffiLoadable } from "../src/sandbox/koffi-availability.js";

/**
 * koffi 可用性探测（PRD-Quin-Work.md FR-6.1 的能力报告靠它）。
 *
 * 这个探测踩过一次真坑：第一版只用 `createRequire(import.meta.url)`，而**打包后的 agent 是
 * CJS 单文件**——`import.meta.url` 在那里被 esbuild 处理掉，于是 `createRequire` 抛错、
 * 探测返回 false，真机上明明能加载 koffi 却报告"koffi 不可用"。方向是把能力**说小**，
 * 但同样是错的：用户会以为连进程树约束都没有。
 *
 * 所以这里钉住的是"**在这台机器上、这个仓库里**，探测必须给出 true"——koffi 是
 * `@quin/adapters` 的声明依赖，Windows 上加载不了就是真出问题了（缺运行库、被拦截、
 * 解析基点选错）。非 Windows 平台没有 Job Object 可言，探测按设计返回 false。
 */

test("Windows：koffi 是声明依赖，探测必须为 true", () => {
  if (process.platform !== "win32") return;
  assert.equal(
    isKoffiLoadable(),
    true,
    "koffi 加载失败：检查解析基点（CJS 打包下 import.meta.url 不可用）与原生模块是否被拦截",
  );
});

test("探测是布尔且可重复调用（结果有缓存，不会每次加载原生模块）", () => {
  const first = isKoffiLoadable();
  const second = isKoffiLoadable();
  assert.equal(typeof first, "boolean");
  assert.equal(first, second);
});
