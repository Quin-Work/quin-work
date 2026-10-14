import assert from "node:assert/strict";
import test from "node:test";
import {
  ProviderApiConfig,
  ProviderConfig,
  ProviderConfigMap,
} from "../src/config/provider-config.js";
import type { ProviderConfigRule } from "../src/config/provider-config.js";

/**
 * Provider 分层配置的合并契约（PRD-Luan-Work.md FR-13.2 的第 ⑥ 项）。
 *
 * 三层叠加是 builtin → personal → account；这一层的语义是声明式多厂商模型架构的地基：
 * 「缺省继承、Config 递归覆盖、其他值整体替换」。写错的表现是**静默的**——用户的个人覆盖
 * 被内置配置吃掉、或内置的模型清单被局部覆盖成残缺列表，都只会表现为「模型不见了」。
 *
 * 夹具自建而不读取 `config/provider/luan-builtin.json`：该文件里的 account 层条目是
 * D3/FR-4.14 的移除目标，把测试绑在它上面会随那次改造一起失效。
 */

const rule = (providerId: string, config: ProviderConfig): ProviderConfigRule =>
  ({ providerId, config }) as unknown as ProviderConfigRule;

const mapOf = (entries: Array<[string, ProviderConfig]>): ProviderConfigMap =>
  new ProviderConfigMap(entries.map(([id, config]) => rule(id, config)) as never);

test("缺省继承：overlay 未提供的字段保留基础层取值", () => {
  const base = mapOf([
    [
      "p1",
      new ProviderConfig({
        group: "vendor-family",
        api: new ProviderApiConfig({ type: "anthropic-messages", baseUrl: "https://api.example.com" }),
        builtinModelIds: ["m1", "m2", "m3"],
        visibility: "visible",
      }),
    ],
  ]);
  const overlay = mapOf([["p1", new ProviderConfig({ group: "personal-override" })]]);

  const merged = base.overlay(overlay).get("p1" as never);
  assert.ok(merged);
  assert.equal(merged.group, "personal-override", "overlay 提供的字段应生效");
  assert.deepEqual(merged.builtinModelIds, ["m1", "m2", "m3"], "未提供的字段应继承基础层");
  assert.equal(merged.visibility, "visible", "未提供的枚举字段应继承基础层");
});

test("Config 递归覆盖：只改 api.baseUrl，api.type 与 headers 继承", () => {
  const base = mapOf([
    [
      "p1",
      new ProviderConfig({
        api: new ProviderApiConfig({
          type: "openai-chat-completions",
          baseUrl: "https://cloud.example.com/v1",
          headers: { "x-builtin": "1" },
        }),
      }),
    ],
  ]);
  const overlay = mapOf([
    ["p1", new ProviderConfig({ api: new ProviderApiConfig({ baseUrl: "http://127.0.0.1:11434/v1" }) })],
  ]);

  const merged = base.overlay(overlay).get("p1" as never);
  assert.ok(merged?.api);
  assert.equal(merged.api.baseUrl, "http://127.0.0.1:11434/v1", "overlay 的 baseUrl 应生效");
  assert.equal(
    merged.api.type,
    "openai-chat-completions",
    "Config 类字段按递归覆盖，未提供部分继承",
  );
  assert.deepEqual(merged.api.headers, { "x-builtin": "1" }, "headers 未提供时应继承");
});

test("其他值整体替换：数组不逐元素合并", () => {
  const base = mapOf([
    ["p1", new ProviderConfig({ builtinModelIds: ["a", "b", "c"], modelOrder: ["a", "b", "c"] })],
  ]);
  const overlay = mapOf([["p1", new ProviderConfig({ builtinModelIds: ["z"] })]]);

  const merged = base.overlay(overlay).get("p1" as never);
  assert.ok(merged);
  assert.deepEqual(merged.builtinModelIds, ["z"], "数组必须整体替换，不做并集");
  assert.deepEqual(merged.modelOrder, ["a", "b", "c"], "未提供的数组字段应继承");
});

test("overlay 可引入基础层没有的 provider，且不影响已有条目", () => {
  const base = mapOf([["p1", new ProviderConfig({ group: "g1" })]]);
  const overlay = mapOf([["p2", new ProviderConfig({ group: "personal" })]]);

  const merged = base.overlay(overlay);
  assert.deepEqual(merged.keys().sort(), ["p1", "p2"], "overlay 的新 provider 应被并入");
  assert.equal(merged.get("p1" as never)?.group, "g1", "已有条目不应被新条目影响");
  assert.equal(merged.get("p2" as never)?.group, "personal");
});

test("重复 provider key 在构造期即失败", () => {
  assert.throws(
    () =>
      new ProviderConfigMap([
        rule("dup", new ProviderConfig({ group: "a" })),
        rule("dup", new ProviderConfig({ group: "b" })),
      ] as never),
    /重复 Provider key/,
    "同一层级内重复 key 必须抛错，而不是静默取后者",
  );
});

test("enabled 可被上层覆盖，且 false 是有效覆盖值", () => {
  const base = mapOf([["p1", new ProviderConfig({ group: "g" })]]);
  const overlay = mapOf([["p1", new ProviderConfig({})]]);

  const mergedWithFlag = new ProviderConfigMap([
    { providerId: "p1", enabled: true, config: new ProviderConfig({ group: "g" }) },
  ] as never).overlay(
    new ProviderConfigMap([
      { providerId: "p1", enabled: false, config: new ProviderConfig({}) },
    ] as never),
  );

  assert.equal(mergedWithFlag.getRule("p1" as never)?.enabled, false, "false 必须能覆盖 true");
  assert.equal(base.overlay(overlay).get("p1" as never)?.group, "g");
});

test("overlay 不修改参与合并的任一侧（不可变）", () => {
  const base = mapOf([["p1", new ProviderConfig({ builtinModelIds: ["a"] })]]);
  const overlay = mapOf([["p1", new ProviderConfig({ builtinModelIds: ["b"] })]]);

  const merged = base.overlay(overlay);

  assert.deepEqual(base.get("p1" as never)?.builtinModelIds, ["a"], "基础层不得被就地修改");
  assert.deepEqual(overlay.get("p1" as never)?.builtinModelIds, ["b"], "覆盖层不得被就地修改");
  assert.deepEqual(merged.get("p1" as never)?.builtinModelIds, ["b"]);
  assert.equal(Object.isFrozen(base.get("p1" as never)), true, "ProviderConfig 应被冻结");
});

test("删除与重排是有序的显式操作，不依赖 overlay", () => {
  const base = mapOf([
    ["p1", new ProviderConfig({ group: "g1" })],
    ["p2", new ProviderConfig({ group: "g2" })],
    ["p3", new ProviderConfig({ group: "g3" })],
  ]);

  assert.deepEqual(base.delete("p2" as never).keys(), ["p1", "p3"]);
  assert.deepEqual(base.reorder(["p3", "p1"] as never).keys(), ["p3", "p1", "p2"]);
  // reorder 对不存在的 id 静默忽略，且不丢原有条目
  assert.deepEqual(base.reorder(["p3", "missing"] as never).keys(), ["p3", "p1", "p2"]);
});
