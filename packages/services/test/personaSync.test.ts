import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { getUserCliConfigPath, syncPersonaToAgentConfig } from "../src/setting/personaSync.js";

/**
 * 称呼与身份同步进 agent 配置（PRD-Quin-Work.md N7）。
 *
 * 这一层最怕的是**把别人的字段写丢**：`~/.quin/cli/config.json` 里还有 MCP 服务器、
 * 权限模式等字段，读改写时必须原样保留。所以这里的断言不只看 persona 写没写进去，
 * 还要看**其它键有没有被保住**。
 */

async function withHome<T>(run: (homeDir: string) => Promise<T>): Promise<T> {
  const homeDir = await mkdtemp(join(tmpdir(), "quin-persona-"));
  try {
    return await run(homeDir);
  } finally {
    await rm(homeDir, { force: true, recursive: true });
  }
}

const readConfig = async (homeDir: string) =>
  JSON.parse(await readFile(getUserCliConfigPath(homeDir), "utf8")) as Record<string, unknown>;

test("写入 persona：值进入 agent 配置，且**其它键原样保留**", async () => {
  await withHome(async (homeDir) => {
    const path = getUserCliConfigPath(homeDir);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(
      path,
      JSON.stringify({
        mcp: { servers: { node_repl: { type: "stdio" } } },
        permission: { mode: "build" },
      }),
      "utf8",
    );

    const result = await syncPersonaToAgentConfig(
      { assistantName: "Quin Work", autonomy: "balanced", userName: "老板" },
      { homeDir },
    );

    assert.equal(result.written, true);
    const config = await readConfig(homeDir);
    assert.deepEqual(config["persona"], {
      assistantName: "Quin Work",
      autonomy: "balanced",
      userName: "老板",
    });
    assert.deepEqual(config["mcp"], { servers: { node_repl: { type: "stdio" } } });
    assert.deepEqual(config["permission"], { mode: "build" });
  });
});

test("清空 persona：把键整个删掉，而不是留一个空对象", async () => {
  await withHome(async (homeDir) => {
    await syncPersonaToAgentConfig({ userName: "老板" }, { homeDir });
    const result = await syncPersonaToAgentConfig({ userName: "   " }, { homeDir });

    assert.equal(result.written, true);
    const config = await readConfig(homeDir);
    assert.equal(Object.hasOwn(config, "persona"), false, "空对象会让'没配'看起来像'配过'");
  });
});

test("没配 persona 且文件里本来就没有：不写文件（避免无谓的磁盘写与副作用）", async () => {
  await withHome(async (homeDir) => {
    const result = await syncPersonaToAgentConfig(undefined, { homeDir });
    assert.equal(result.written, false);
  });
});

test("配置文件不存在或被写坏：从空配置开始，不抛异常", async () => {
  await withHome(async (homeDir) => {
    const path = getUserCliConfigPath(homeDir);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, "{ 这不是 JSON", "utf8");

    const result = await syncPersonaToAgentConfig({ tone: "concise" }, { homeDir });

    assert.equal(result.written, true);
    const config = await readConfig(homeDir);
    assert.deepEqual(config["persona"], { tone: "concise" });
  });
});

test('逐字段清理：只剩空串的字段不进配置（不会写出 ""）', async () => {
  await withHome(async (homeDir) => {
    await syncPersonaToAgentConfig({ assistantName: "", tone: "warm", userName: "" }, { homeDir });
    const config = await readConfig(homeDir);
    assert.deepEqual(config["persona"], { tone: "warm" });
  });
});

test("同一次写入也带上 outputStyleRef（FR-19.18）：一个写者，两个键", async () => {
  await withHome(async (homeDir) => {
    const result = await syncPersonaToAgentConfig(
      { assistantName: "小囊" },
      { homeDir, outputStyleRef: "demo@inline:深夜专注" },
    );
    const config = await readConfig(homeDir);

    assert.equal(result.outputStyleRef, "demo@inline:深夜专注");
    assert.equal(config["outputStyleRef"], "demo@inline:深夜专注");
    assert.deepEqual(config["persona"], { assistantName: "小囊" });
  });
});

test("没传 outputStyleRef 时不动这一项（只改 persona 不能顺手清掉选择）", async () => {
  await withHome(async (homeDir) => {
    await syncPersonaToAgentConfig(undefined, { homeDir, outputStyleRef: "demo@inline:专注" });
    await syncPersonaToAgentConfig({ userName: "老板" }, { homeDir });

    const config = await readConfig(homeDir);
    assert.equal(config["outputStyleRef"], "demo@inline:专注");
    assert.deepEqual(config["persona"], { userName: "老板" });
  });
});

test("传 null / 空串表示清掉选择（跟随身份文件）", async () => {
  await withHome(async (homeDir) => {
    await syncPersonaToAgentConfig(undefined, { homeDir, outputStyleRef: "demo@inline:专注" });

    await syncPersonaToAgentConfig(undefined, { homeDir, outputStyleRef: null });
    assert.equal("outputStyleRef" in (await readConfig(homeDir)), false);

    await syncPersonaToAgentConfig(undefined, { homeDir, outputStyleRef: "   " });
    assert.equal("outputStyleRef" in (await readConfig(homeDir)), false);
  });
});

test("同一次写入也带上 usageBudget（FR-10.6）：一个写者，三个键", async () => {
  await withHome(async (homeDir) => {
    const result = await syncPersonaToAgentConfig(
      { assistantName: "小囊" },
      {
        homeDir,
        outputStyleRef: "demo@inline:深夜专注",
        usageBudget: { day: { action: "block", limit: 5 }, month: { limit: 100 } },
      },
    );
    const config = await readConfig(homeDir);

    assert.deepEqual(result.usageBudget, {
      day: { action: "block", limit: 5 },
      month: { limit: 100 },
    });
    assert.deepEqual(config["usageBudget"], {
      day: { action: "block", limit: 5 },
      month: { limit: 100 },
    });
    // 三个键互不干扰：改预算不该顺手清掉人设。
    assert.deepEqual(config["persona"], { assistantName: "小囊" });
    assert.equal(config["outputStyleRef"], "demo@inline:深夜专注");
  });
});

test("清空预算：删键（空对象在 schema 里合法但无意义，会让「没配」看起来像「配过」）", async () => {
  await withHome(async (homeDir) => {
    await syncPersonaToAgentConfig(undefined, { homeDir, usageBudget: { day: { limit: 5 } } });
    assert.deepEqual((await readConfig(homeDir))["usageBudget"], { day: { limit: 5 } });

    await syncPersonaToAgentConfig(undefined, { homeDir, usageBudget: {} });
    assert.equal("usageBudget" in (await readConfig(homeDir)), false);
  });
});

test("没传 usageBudget 时不动这一项（只改预算不能顺手清掉预算、也不该反复写盘）", async () => {
  await withHome(async (homeDir) => {
    await syncPersonaToAgentConfig(undefined, { homeDir, usageBudget: { month: { limit: 50 } } });

    const untouched = await syncPersonaToAgentConfig({ userName: "老板" }, { homeDir });
    assert.equal(untouched.written, true, "persona 变了，文件仍要写");
    assert.deepEqual((await readConfig(homeDir))["usageBudget"], { month: { limit: 50 } });
  });
});

test("同一次写入也带上 usageRouting（FR-10.7）：四个键互不干扰", async () => {
  await withHome(async (homeDir) => {
    const result = await syncPersonaToAgentConfig(
      { assistantName: "小囊" },
      {
        homeDir,
        outputStyleRef: "demo@inline:专注",
        usageBudget: { day: { limit: 5 } },
        usageRouting: { strategy: "cheapest" },
      },
    );
    const config = await readConfig(homeDir);

    assert.deepEqual(result.usageRouting, { strategy: "cheapest" });
    assert.deepEqual(config["usageRouting"], { strategy: "cheapest" });
    assert.deepEqual(config["usageBudget"], { day: { limit: 5 } });
    assert.deepEqual(config["persona"], { assistantName: "小囊" });
    assert.equal(config["outputStyleRef"], "demo@inline:专注");
  });
});

test("清空路由策略：删键（让 agent 用它自己的缺省，而不是把默认值写死进配置）", async () => {
  await withHome(async (homeDir) => {
    await syncPersonaToAgentConfig(undefined, { homeDir, usageRouting: { strategy: "fixed" } });
    assert.deepEqual((await readConfig(homeDir))["usageRouting"], { strategy: "fixed" });

    await syncPersonaToAgentConfig(undefined, { homeDir, usageRouting: {} as never });
    assert.equal("usageRouting" in (await readConfig(homeDir)), false);
  });
});

test("没传 usageRouting 时不动这一项（只改预算不能顺手改路由）", async () => {
  await withHome(async (homeDir) => {
    await syncPersonaToAgentConfig(undefined, { homeDir, usageRouting: { strategy: "cheapest" } });

    await syncPersonaToAgentConfig(undefined, { homeDir, usageBudget: { month: { limit: 9 } } });
    assert.deepEqual((await readConfig(homeDir))["usageRouting"], { strategy: "cheapest" });
  });
});

/**
 * 沙箱档位同步进 agent 配置（FR-6.5）：这一段是"界面里设了、agent 侧没变"的落盘半边。
 */
test("写入 sandbox.presets：值进入 agent 配置，且其它键与既有设置原样保留", async () => {
  await withHome(async (homeDir) => {
    const path = getUserCliConfigPath(homeDir);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(
      path,
      JSON.stringify({
        mcp: { servers: { node_repl: { type: "stdio" } } },
        usageRouting: { strategy: "cheapest" },
      }),
      "utf8",
    );

    await syncPersonaToAgentConfig(undefined, {
      homeDir,
      sandboxPresets: ["read-only", "network-deny"],
    });

    const config = await readConfig(homeDir);
    assert.deepEqual(config.sandbox, { presets: ["read-only", "network-deny"] });
    assert.deepEqual(config.usageRouting, { strategy: "cheapest" }, "别的设置不能被写丢");
    assert.deepEqual(config.mcp, { servers: { node_repl: { type: "stdio" } } });
  });
});

test("显式空列表写一行空的 presets（= 用户选了不设限制），不是删键", async () => {
  await withHome(async (homeDir) => {
    // 先写一个只读档，再清空：清空必须落成显式空列表，否则 agent 侧会回落到默认档
    // （workspace-write + network-deny），与用户刚选的"不设限制"相反。
    await syncPersonaToAgentConfig(undefined, { homeDir, sandboxPresets: ["read-only"] });
    await syncPersonaToAgentConfig(undefined, { homeDir, sandboxPresets: [] });
    const config = await readConfig(homeDir);
    assert.deepEqual(config.sandbox, { presets: [] });
  });
});

test("OS 沙箱开关写进 agent 配置；改档位不会把开关抹掉，反之亦然（sandbox 是整块替换）", async () => {
  await withHome(async (homeDir) => {
    const path = getUserCliConfigPath(homeDir);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, "{}", "utf8");

    // 第一步：开启 OS 沙箱（同时带档位）。
    await syncPersonaToAgentConfig(undefined, {
      homeDir,
      sandboxOsEnabled: true,
      sandboxPresets: ["workspace-write"],
    });
    assert.deepEqual((await readConfig(homeDir)).sandbox, {
      osEnabled: true,
      presets: ["workspace-write"],
    });

    // 第二步：只改档位 —— 开关**必须还在**（sandbox 整块替换，漏了就被抹掉）。
    await syncPersonaToAgentConfig(undefined, {
      homeDir,
      sandboxPresets: ["read-only"],
    });
    assert.deepEqual((await readConfig(homeDir)).sandbox, {
      osEnabled: true,
      presets: ["read-only"],
    });

    // 第三步：只关开关 —— 档位也必须还在。
    await syncPersonaToAgentConfig(undefined, { homeDir, sandboxOsEnabled: false });
    assert.deepEqual((await readConfig(homeDir)).sandbox, {
      osEnabled: false,
      presets: ["read-only"],
    });
  });
});

/**
 * 过滤设置写进 CLI 配置（PRD-Quin-Work.md FR-15.10）。
 *
 * 两条与"字段多"无关、与"静默不一致"有关的口径：
 * ① 三个字段是**一组策略**，整段替换——逐字段合并会让"用户清空地址"变成"地址还留着"，
 *    表现是界面空了、agent 还在往旧地址发图；
 * ② 显式清空要**删掉 media.imageSafety**，而不是写一个空对象（空对象在 schema 里合法但无意义，
 *    会让"没配"看起来像"配过"）。
 */
test("imageSafety：整段写入，且与 persona 共用一次读改写", async () => {
  await withHome(async (homeDir) => {
    const result = await syncPersonaToAgentConfig(
      { assistantName: "小小囊" },
      {
        homeDir,
        imageSafety: { classifierUrl: "http://127.0.0.1:9000/check", enabled: true, threshold: 0.7 },
      },
    );
    assert.equal(result.written, true);
    const written = await readConfig(homeDir);
    assert.deepEqual((written["media"] as { imageSafety?: unknown } | undefined)?.imageSafety, {
      classifierUrl: "http://127.0.0.1:9000/check",
      enabled: true,
      threshold: 0.7,
    });
    // persona 与它同批写入，互不覆盖。
    assert.deepEqual(written["persona"], { assistantName: "小小囊" });
  });
});

test("imageSafety：写两次时第二次整段替换（不残留上一版的地址）", async () => {
  await withHome(async (homeDir) => {
    await syncPersonaToAgentConfig(
      { assistantName: "小小囊" },
      { homeDir, imageSafety: { enabled: true } },
    );
    await syncPersonaToAgentConfig(
      { assistantName: "小小囊" },
      {
        homeDir,
        imageSafety: { classifierUrl: "http://127.0.0.1:9100/check", enabled: true },
      },
    );
    const written = await readConfig(homeDir);
    assert.deepEqual((written["media"] as { imageSafety?: unknown } | undefined)?.imageSafety, {
      classifierUrl: "http://127.0.0.1:9100/check",
      enabled: true,
    });
  });
});
