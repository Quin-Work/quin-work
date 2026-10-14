import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { runUsageCommand, type UsageCommandDependencies } from "../src/usage-command.js";

/**
 * `luan usage recost`（PRD-Luan-Work.md FR-10.4 的命令层）。
 *
 * 命令层要守的不是算术（那在 core 与 bootstrap 的用例里），而是三件边界：
 *   ① 默认 **不写库**——`--apply` 缺席时必须带着 `apply: false` 调用动作；
 *   ② 参数校验发生在读价格表之前（错参数不该启动 provider runtime）；
 *   ③ 价格表读不到就失败退出，而不是报一堆"无价格"让人误以为重算无效。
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

const options = {} as never;

const REPORT = {
  applied: false,
  scanned: 3,
  skippedNoPricing: 1,
  skippedNoUsage: 0,
  unchanged: 1,
  updated: 1,
};

/** 假 provider runtime：只实现命令用到的两个面（getModel 与 dispose）。 */
function fakeRuntime(onGetModel?: (providerId: string, modelId: string) => void) {
  const disposed: number[] = [];
  return {
    disposed,
    runtime: {
      runtime: {
        registryService: {
          getModel: (providerId: string, modelId: string) => {
            onGetModel?.(providerId, modelId);
            return {
              config: {
                pricing: { text: { inputPerMillionTokens: 1, outputPerMillionTokens: 2 } },
              },
            };
          },
        },
      },
      dispose: () => disposed.push(1),
    } as never,
  };
}

test("子命令缺失或拼错：给出用法并以 1 退出（不读价格表、不开账本）", async () => {
  const capture = captureContext();
  let started = 0;
  const deps: UsageCommandDependencies = {
    startProviderRegistryRuntime: (async () => {
      started += 1;
      return fakeRuntime().runtime;
    }) as never,
  };

  assert.equal(await runUsageCommand(capture.ctx, options, deps, [], { json: false }), 1);
  assert.equal(await runUsageCommand(capture.ctx, options, deps, ["recalc"], { json: false }), 1);
  assert.equal(started, 0);
  assert.match(capture.stderr(), /Usage:[\s\S]*luan usage recost/u);
});

test("非法 --limit / --since：在启动 provider runtime 之前就拒绝", async () => {
  const capture = captureContext();
  let started = 0;
  const deps: UsageCommandDependencies = {
    startProviderRegistryRuntime: (async () => {
      started += 1;
      return fakeRuntime().runtime;
    }) as never,
  };

  const badLimit = await runUsageCommand(capture.ctx, options, deps, ["recost"], {
    json: false,
    limit: "0",
  });
  const badSince = await runUsageCommand(capture.ctx, options, deps, ["recost"], {
    json: false,
    since: "昨天",
  });

  assert.equal(badLimit, 1);
  assert.equal(badSince, 1);
  assert.equal(started, 0);
  assert.match(capture.stderr(), /--limit 需要/u);
  assert.match(capture.stderr(), /--since \/ --until 需要/u);
});

test("缺省是 dry run：apply 为 false，且人类输出说明这是计划", async () => {
  const capture = captureContext();
  const fake = fakeRuntime();
  const calls: Array<Record<string, unknown>> = [];

  const code = await runUsageCommand(
    capture.ctx,
    options,
    {
      recost: (async (input: Record<string, unknown>) => {
        calls.push(input);
        return { ...REPORT, dbPath: "D:/data/db.sqlite" };
      }) as never,
      startProviderRegistryRuntime: (async () => fake.runtime) as never,
    },
    ["recost"],
    { json: false },
  );

  assert.equal(code, 0);
  assert.equal(calls[0]?.apply, false);
  assert.equal(calls[0]?.limit, 10_000);
  assert.match(capture.stdout(), /账本：D:\/data\/db\.sqlite/u);
  assert.match(capture.stdout(), /扫描 3 行：待重算 1、价格未变 1、无价格 1、无 token 0/u);
  assert.match(capture.stdout(), /dry run/u);
  // runtime 必须被释放：CLI 是短命进程，泄漏的定时器会让它退不干净。
  assert.deepEqual(fake.disposed, [1]);
});

test("--apply --json：把 apply 传下去并输出机器可读报告", async () => {
  const capture = captureContext();
  const fake = fakeRuntime();
  const calls: Array<Record<string, unknown>> = [];

  const code = await runUsageCommand(
    capture.ctx,
    options,
    {
      recost: (async (input: Record<string, unknown>) => {
        calls.push(input);
        return { ...REPORT, applied: true, updated: 1 };
      }) as never,
      startProviderRegistryRuntime: (async () => fake.runtime) as never,
    },
    ["recost"],
    { apply: true, json: true },
  );

  assert.equal(code, 0);
  assert.equal(calls[0]?.apply, true);
  assert.deepEqual(JSON.parse(capture.stdout()), { ...REPORT, applied: true });
});

test("价格来自 provider registry：重算解析器按 provider/model 现取", async () => {
  const capture = captureContext();
  const asked: string[] = [];
  let captured: ((query: { providerId: string; modelId: string }) => unknown) | undefined;

  const code = await runUsageCommand(
    capture.ctx,
    options,
    {
      recost: (async (input: { resolvePricing: typeof captured }) => {
        captured = input.resolvePricing;
        return REPORT;
      }) as never,
      startProviderRegistryRuntime: (async () =>
        fakeRuntime((providerId, modelId) => asked.push(`${providerId}/${modelId}`))
          .runtime) as never,
    },
    ["recost"],
    { json: false },
  );

  assert.equal(code, 0);
  assert.deepEqual(captured?.({ modelId: "model-1", providerId: "provider-1" }), {
    text: { inputPerMillionTokens: 1, outputPerMillionTokens: 2 },
  });
  assert.deepEqual(asked, ["provider-1/model-1"]);
});

test("价格表读不到：以 1 退出并给出可操作提示", async () => {
  const capture = captureContext();

  const code = await runUsageCommand(
    capture.ctx,
    options,
    {
      recost: (async () => {
        throw new Error("不该被调用");
      }) as never,
      startProviderRegistryRuntime: (async () => {
        throw new Error("缺少 Provider Registry 路径");
      }) as never,
    },
    ["recost"],
    { json: false },
  );

  assert.equal(code, 1);
  assert.match(capture.stderr(), /无法读取价格表：缺少 Provider Registry 路径/u);
  assert.match(capture.stderr(), /model/u);
});

test("export 子命令：不需要价格表，账本原样导出（CSV）", async () => {
  const capture = captureContext();
  let started = 0;
  const calls: Array<Record<string, unknown>> = [];

  const code = await runUsageCommand(
    capture.ctx,
    options,
    {
      exportUsage: (async (input: Record<string, unknown>) => {
        calls.push(input);
        return {
          content: "a,b\r\n1,2\r\n",
          format: "csv",
          kind: "text",
          rowCount: 1,
          truncated: false,
        };
      }) as never,
      startProviderRegistryRuntime: (async () => {
        started += 1;
        throw new Error("导出不该启动 provider runtime");
      }) as never,
    },
    ["export"],
    { format: "csv", json: false },
  );

  assert.equal(code, 0);
  assert.equal(started, 0, "只读导出不需要价格表");
  assert.equal(calls[0]?.format, "csv");
  assert.equal(calls[0]?.kind, "text", "缺省导出模型账本");
  assert.equal(capture.stdout(), "a,b\r\n1,2\r\n", "正文原样打到 stdout");
  assert.match(
    capture.stderr(),
    new RegExp("已导出 1 行（text" + String.fromCharCode(47) + "csv）", "u"),
  );
});

test("export --format json --out <path>：写文件而不是污染 stdout 正文", async () => {
  const capture = captureContext();
  const dir = await mkdtemp(join(tmpdir(), "luan-usage-export-"));
  const out = join(dir, "costs.json");
  try {
    const code = await runUsageCommand(
      capture.ctx,
      options,
      {
        exportUsage: (async () => ({
          content: '{"columns":[],"rows":[]}\n',
          format: "json" as const,
          rowCount: 0,
          truncated: false,
        })) as never,
      },
      ["export"],
      { format: "json", json: true, out },
    );

    assert.equal(code, 0);
    assert.equal(await readFile(out, "utf8"), '{"columns":[],"rows":[]}\n');
    const summary = JSON.parse(capture.stdout()) as Record<string, unknown>;
    assert.equal(summary.format, "json");
    assert.equal(summary.rowCount, 0);
    assert.equal(summary.truncated, false);
    assert.equal(summary.contentWritten, out);
  } finally {
    await rm(dir, { force: true, recursive: true });
  }
});

test("export：达到上限时明确提示可能还有更早的记录", async () => {
  const capture = captureContext();
  const code = await runUsageCommand(
    capture.ctx,
    options,
    {
      exportUsage: (async () => ({
        content: "x",
        format: "csv" as const,
        kind: "text" as const,
        rowCount: 3,
        truncated: true,
      })) as never,
    },
    ["export"],
    { format: "csv", json: false, limit: "3" },
  );

  assert.equal(code, 0);
  assert.match(capture.stderr(), /可能还有更早的记录未导出/u);
});

test("export：非法格式在启动任何东西之前就被拒", async () => {
  const capture = captureContext();
  const code = await runUsageCommand(capture.ctx, options, {}, ["export"], {
    format: "xlsx",
    json: false,
  });

  assert.equal(code, 1);
  assert.match(capture.stderr(), /--format 只支持 csv 或 json/u);
});
