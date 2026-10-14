import assert from "node:assert/strict";
import test from "node:test";
import { isTelemetryEnabled, resolveTelemetryEnabled } from "../src/telemetry/telemetryPolicy.js";

/**
 * 遥测启用的运行期判定（PRD-Luan-Work.md FR-3.6：默认关闭 + 设置页开关 + 显式同意）。
 *
 * 这条判定的重要性在于它**决定要不要往外发数据**。所以三条边界都要钉住：
 * 1. 端点是前提——编译产物不内嵌端点，没配就不该初始化 SDK；
 * 2. 用户设置是唯一的"同意"来源（或运维 env 显式打开）；
 * 3. 读设置失败**当成关闭**（失败关闭），而不是当成开启或沿用上一次的结果。
 *
 * 注意模块级状态：判定结果被缓存供多个消费点共用，所以每条用例都用**不同的期望值**
 * 覆盖它，测试之间不依赖执行顺序。
 */

test("端点未配置：无论设置怎么写都不启用（编译产物不内嵌端点）", async () => {
  assert.equal(
    await resolveTelemetryEnabled({
      endpointConfigured: false,
      readSettings: async () => ({ telemetryEnabled: true }),
    }),
    false,
  );
  assert.equal(isTelemetryEnabled(), false);
});

test("端点已配置但用户没开：不启用（默认关闭）", async () => {
  assert.equal(
    await resolveTelemetryEnabled({
      endpointConfigured: true,
      readSettings: async () => ({ telemetryEnabled: false }),
    }),
    false,
  );
  assert.equal(isTelemetryEnabled(), false);
});

test("用户显式打开：启用", async () => {
  assert.equal(
    await resolveTelemetryEnabled({
      endpointConfigured: true,
      readSettings: async () => ({ telemetryEnabled: true }),
    }),
    true,
  );
  assert.equal(isTelemetryEnabled(), true);
});

test("设置字段缺省（老用户没有这个键）：当成没开（不是跟随默认值）", async () => {
  assert.equal(
    await resolveTelemetryEnabled({
      endpointConfigured: true,
      readSettings: async () => ({}) as { telemetryEnabled?: boolean },
    }),
    false,
  );
});

test("读设置失败：失败关闭，不启用", async () => {
  assert.equal(
    await resolveTelemetryEnabled({
      endpointConfigured: true,
      readSettings: async () => {
        throw new Error("settings file unreadable");
      },
    }),
    false,
    "读不到用户意图时不该替他决定上报",
  );
  assert.equal(isTelemetryEnabled(), false);
});
