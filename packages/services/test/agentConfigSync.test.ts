import assert from "node:assert/strict";
import test from "node:test";
import type { AppSettings } from "@quin/shared";
import {
  agentConfigSyncPlanIsEmpty,
  planAgentConfigSync,
} from "../src/setting/agentConfigSync.js";

/**
 * 设置 → agent 配置的搬运计划（FR-6.5 的落盘半边，也是 N7 / FR-10.6 / FR-10.7 共用的那条路）。
 *
 * 这段逻辑的错法都是**静默**的：搬错方向的后果是"界面里设了、agent 侧没变"
 * （或反过来，"本来没动的东西被写了一次默认值"）。所以这里钉三件事：
 *   ① 只有补丁**真的提到**的键才进计划（其余是 `undefined` = 不动）；
 *   ② **清空也是变更**：`sandbox.presets: []` 表示用户显式选了"不设限制"，必须搬运，
 *      而不是被当成"没提这个键"跳过（那会让界面选了 none 但 agent 还按默认档跑）；
 *   ③ 计划全空时跳过整次文件读改写。
 */

const baseSettings = (): AppSettings => ({ locale: "zh-CN", recentProjects: [] }) as AppSettings;

test("只提到 sandbox 时，只有沙箱项进计划", () => {
  const merged = { ...baseSettings(), sandbox: { presets: ["read-only"] } };
  const plan = planAgentConfigSync({ sandbox: { presets: ["read-only"] } }, merged);
  assert.deepEqual(plan.sandboxPresets, ["read-only"]);
  assert.equal(plan.persona, undefined);
  assert.equal(plan.usageBudget, undefined);
  assert.equal(plan.usageRouting, undefined);
  assert.equal(plan.outputStyleRef, undefined);
});

test("没提到 sandbox 时不动沙箱项（不写默认值进去）", () => {
  const merged = { ...baseSettings(), sandbox: { presets: ["read-only"] } };
  const plan = planAgentConfigSync({ locale: "en-US" }, merged);
  assert.equal(plan.sandboxPresets, undefined);
});

test("清空沙箱也是变更：显式空列表必须搬运，而不是被当成「没提到」", () => {
  const merged = { ...baseSettings(), sandbox: { presets: [] } };
  const plan = planAgentConfigSync({ sandbox: { presets: [] } }, merged);
  assert.deepEqual(plan.sandboxPresets, []);
  assert.equal(plan.sandboxPresets === undefined, false);
});

test("合并结果里没有 sandbox 字段也是清空语义（写空列表，不回落到默认档）", () => {
  const merged = baseSettings();
  const plan = planAgentConfigSync({ sandbox: undefined }, merged);
  assert.deepEqual(plan.sandboxPresets, []);
});

test("计划全空时跳过文件写（改无关开关不该多写一个文件）", () => {
  const plan = planAgentConfigSync({ locale: "en-US" }, baseSettings());
  assert.equal(agentConfigSyncPlanIsEmpty(plan), true);
  assert.equal(
    agentConfigSyncPlanIsEmpty(planAgentConfigSync({ sandbox: { presets: ["strict"] } }, {
      ...baseSettings(),
      sandbox: { presets: ["strict"] },
    })),
    false,
  );
});

test("多键同批：各走各的，互不覆盖", () => {
  const merged = {
    ...baseSettings(),
    outputStyleRef: "style-1",
    sandbox: { presets: ["read-only", "network-deny"] },
    usageRouting: { strategy: "cheapest" as const },
  };
  const plan = planAgentConfigSync(
    {
      outputStyleRef: "style-1",
      sandbox: { presets: ["read-only", "network-deny"] },
      usageRouting: { strategy: "cheapest" },
    },
    merged,
  );
  assert.equal(plan.outputStyleRef, "style-1");
  assert.deepEqual(plan.sandboxPresets, ["read-only", "network-deny"]);
  assert.deepEqual(plan.usageRouting, { strategy: "cheapest" });
});

/**
 * OS 沙箱开关的搬运（PRD-Quin-Work.md FR-6.2）。
 *
 * 这一层最容易出的错是**"界面勾了、agent 不知道"**：设置存在 AppSettings 里，而 agent 读的是
 * 配置文件，中间靠这里搬运。另一个坑是 `sandbox` 整块替换——只写一个字段会把另一个抹掉
 * （用户刚开的 OS 沙箱会在改档位时被清掉）。
 */

test("计划：触及 sandbox 时同时带出 osEnabled 与 presets", () => {
  const plan = planAgentConfigSync(
    { sandbox: { osEnabled: true, presets: ["workspace-write"] } },
    { sandbox: { osEnabled: true, presets: ["workspace-write"] } } as never,
  );
  assert.equal(plan.sandboxOsEnabled, true);
  assert.deepEqual(plan.sandboxPresets, ["workspace-write"]);
  assert.equal(agentConfigSyncPlanIsEmpty(plan), false);
});

test("计划：没触及 sandbox 时两项都是 undefined（本次不动它）", () => {
  const plan = planAgentConfigSync({}, { sandbox: { osEnabled: true, presets: [] } } as never);
  assert.equal(plan.sandboxOsEnabled, undefined);
  assert.equal(plan.sandboxPresets, undefined);
});

/**
 * 本地生成内容过滤的搬运（PRD-Quin-Work.md FR-15.10）。
 *
 * 与预算/路由同一条路径：设置存在 AppSettings 里，agent 读的是配置文件。
 * 这里要钉住的是"三件一组"的语义——开关、地址、阈值同批搬运，缺哪一个都不该半份生效。
 */
test("imageSafety：同批搬运开关、地址与阈值", () => {
  const merged = {
    ...baseSettings(),
    imageSafety: { classifierUrl: "http://127.0.0.1:9000/check", enabled: true, threshold: 0.7 },
  };
  const plan = planAgentConfigSync(
    { imageSafety: { classifierUrl: "http://127.0.0.1:9000/check", enabled: true, threshold: 0.7 } },
    merged,
  );
  assert.deepEqual(plan.imageSafety, {
    classifierUrl: "http://127.0.0.1:9000/check",
    enabled: true,
    threshold: 0.7,
  });
  // 同批里没有别的项被顺带写进去。
  assert.equal(plan.sandboxPresets, undefined);
  assert.equal(plan.usageRouting, undefined);
});

test("imageSafety：只提开关时也要搬运（保持同一份文档里三个字段的现状）", () => {
  const merged = { ...baseSettings(), imageSafety: { enabled: true } };
  const plan = planAgentConfigSync({ imageSafety: { enabled: true } }, merged);
  assert.deepEqual(plan.imageSafety, { enabled: true });
});

test("imageSafety：没提到时不动它（不写默认值进去）", () => {
  const merged = { ...baseSettings(), imageSafety: { enabled: true } };
  const plan = planAgentConfigSync({ locale: "en-US" }, merged);
  assert.equal(plan.imageSafety, undefined);
  assert.equal(agentConfigSyncPlanIsEmpty(plan), true);
});
