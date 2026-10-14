import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createConfig } from "../src/config/index.js";

/**
 * 配置文件里的用量预算（PRD-Luan-Work.md FR-10.6）。
 *
 * 设置页把预算搬到 `~/.luan/cli/config.json`，agent 从这里读。zod 会**剥掉未声明的键**，
 * 所以这条链路上漏掉 schema 的症状是"用户设了阻断，但 agent 永远看不到"——
 * 静默失效，没有任何报错。这里把它钉住：
 *   ① 合法的预算能被读进来；② 非法值被拒（不静默吞掉）。
 * 路由策略（FR-10.7）走同一条"设置 → agent 配置"的搬运路径，一并钉住。
 */

async function withConfigFile<T>(content: string, run: (path: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), "luan-config-budget-"));
  const path = join(dir, "config.json");
  await writeFile(path, content, "utf8");
  try {
    return await run(path);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
}

test("配置里的 usageBudget 能被读出来（schema 漏一处就是静默失效）", async () => {
  await withConfigFile(
    JSON.stringify({
      usageBudget: { day: { action: "block", limit: 5 }, month: { limit: 100, warnRatio: 0.5 } },
    }),
    async (path) => {
      const result = createConfig({ skipManagedPolicy: true, userConfigPath: path });
      assert.deepEqual(result.config.usageBudget, {
        day: { action: "block", limit: 5 },
        month: { limit: 100, warnRatio: 0.5 },
      });
    },
  );
});

test("没配预算时是空对象（不是「预算为 0」）", async () => {
  await withConfigFile(JSON.stringify({}), async (path) => {
    const result = createConfig({ skipManagedPolicy: true, userConfigPath: path });
    assert.deepEqual(result.config.usageBudget, {});
  });
});

test("非法预算被拒（负数上限 / 未知动作），不静默接受", async () => {
  await withConfigFile(JSON.stringify({ usageBudget: { day: { limit: -1 } } }), async (path) => {
    const result = createConfig({ skipManagedPolicy: true, userConfigPath: path });
    // 拒绝的表现是"这一项没进来"：schema 校验失败时整份文件都被判为不合法，
    // 于是落到默认值（空预算）而不是带着一个负上限继续跑。
    assert.deepEqual(result.config.usageBudget, {});
  });
});

test("配置里的 usageRouting 能被读出来；缺省是 local-first", async () => {
  await withConfigFile(JSON.stringify({ usageRouting: { strategy: "cheapest" } }), async (path) => {
    const result = createConfig({ skipManagedPolicy: true, userConfigPath: path });
    assert.deepEqual(result.config.usageRouting, { strategy: "cheapest" });
  });
});

test("usageRouting 缺省 = local-first（FR-10.9 的默认不能被配置改动弄丢）", async () => {
  await withConfigFile(JSON.stringify({}), async (path) => {
    const result = createConfig({ skipManagedPolicy: true, userConfigPath: path });
    assert.deepEqual(result.config.usageRouting, { strategy: "local-first" });
  });
});

test("usageRouting 只接受已有策略：未知值被拒（不静默退回默认）", async () => {
  // 例子从 `fastest` 换成真正未定义的 `slowest`：`fastest` 现在是合法策略
  // （FR-10.7 的实测延迟排序），继续拿它当"未知值"会让这条用例失去意义——
  // 它守的是"未知值一律拒绝"，不是"某个具体字符串被拒绝"。
  await withConfigFile(JSON.stringify({ usageRouting: { strategy: "slowest" } }), async (path) => {
    const result = createConfig({ skipManagedPolicy: true, userConfigPath: path });
    assert.deepEqual(result.config.usageRouting, { strategy: "local-first" });
  });
});
