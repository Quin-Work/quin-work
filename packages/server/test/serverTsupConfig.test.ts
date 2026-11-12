import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function readConfig(): string {
  return readFileSync(resolve(process.cwd(), "packages/server/tsup.config.ts"), "utf8");
}

/**
 * tsup 8 把「是否把 `node:xxx` 剥成 `xxx`」的选项从 `nodeProtocol` 改名为
 * `removeNodeProtocol`（布尔，默认 true）。
 *
 * 回归背景：配置里长期写着 `nodeProtocol: "preserve"`——旧键被静默忽略，tsup 继续按默认值剥离，
 * 于是 `node:sqlite` 变成 `sqlite`。`path`/`fs` 剥了照常能解析，但 `sqlite` **只有**
 * `node:sqlite` 一种写法，产物启动即 `ERR_MODULE_NOT_FOUND`，手机配对服务（entry-http 子进程）
 * 于是永远不就绪，界面报「mobile web service did not become ready in time」。
 */
describe("server tsup 配置", () => {
  it("关闭 node: 前缀剥离（tsup 8 的键名是 removeNodeProtocol）", () => {
    const source = readConfig();

    expect(source).toMatch(/^\s*removeNodeProtocol:\s*false,?$/m);
  });

  it("不再使用 tsup 8 里已不存在的 nodeProtocol 键", () => {
    const source = readConfig();

    expect(source).not.toMatch(/^\s*nodeProtocol:/m);
  });
});
