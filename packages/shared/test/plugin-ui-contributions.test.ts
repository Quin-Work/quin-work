import assert from "node:assert/strict";
import test from "node:test";
import {
  parsePluginUiContributions,
  PLUGIN_UI_MAX_ITEMS_PER_SECTION,
  PLUGIN_UI_MAX_SECTIONS,
} from "../src/plugin-ui-contributions.js";

/**
 * 插件的声明式 UI 贡献（PRD-Luan-Work.md FR-11：插件此前没有 UI 扩展点）。
 *
 * 唯一不能破的约束是"插件不能往界面塞代码"，所以这里的断言几乎全是**拒绝**：
 * 非数据形态、超限、控制字符、id 不合法/重复，都必须进 issues 而不是被渲染出来。
 */

const validManifest = {
  name: "demo-plugin",
  ui: {
    settingsSections: [
      {
        id: "demo.status",
        items: [
          { label: "服务地址", value: "http://127.0.0.1:9000" },
          { label: "版本", value: "1.2.3" },
        ],
        title: "Demo 插件",
        description: "这个插件把本地服务接进 Luan Work。",
      },
    ],
  },
};

test("合法清单：解析出分区与条目，且没有问题", () => {
  const { contributions, problems } = parsePluginUiContributions(validManifest);

  assert.deepEqual(problems, []);
  assert.equal(contributions.settingsSections.length, 1);
  assert.deepEqual(contributions.settingsSections[0]?.items, [
    { label: "服务地址", value: "http://127.0.0.1:9000" },
    { label: "版本", value: "1.2.3" },
  ]);
});

test("没有 ui 字段：返回空贡献（绝大多数插件都不会有）", () => {
  const { contributions, problems } = parsePluginUiContributions({ name: "plain" });

  assert.deepEqual(contributions.settingsSections, []);
  assert.deepEqual(problems, []);
});

test("形态不对：ui / settingsSections / 分区 / 条目 不是对象或数组时都进 issues", () => {
  assert.match(parsePluginUiContributions({ ui: "yes" }).problems[0] ?? "", /ui 必须是对象/u);
  assert.match(
    parsePluginUiContributions({ ui: { settingsSections: "no" } }).problems[0] ?? "",
    /必须是数组/u,
  );
  assert.match(
    parsePluginUiContributions({ ui: { settingsSections: ["nope"] } }).problems[0] ?? "",
    /必须是对象/u,
  );
  // items 是数组、但元素不是对象：逐条报告"第 N 条不是对象"（比笼统的"items 必须是数组"更有用）
  assert.match(
    parsePluginUiContributions({
      ui: { settingsSections: [{ id: "a.b", items: ["nope"], title: "T" }] },
    }).problems.join("；"),
    /不是对象/u,
  );
});

test("id 规则：必须是 [a-z0-9._-]，且同一插件内不许重复", () => {
  const badId = parsePluginUiContributions({
    ui: { settingsSections: [{ id: "Bad ID", title: "T", items: [] }] },
  });
  assert.match(badId.problems[0] ?? "", /\[a-z0-9\._-\]/u);
  assert.deepEqual(badId.contributions.settingsSections, []);

  const duplicated = parsePluginUiContributions({
    ui: {
      settingsSections: [
        { id: "same.id", items: [], title: "A" },
        { id: "same.id", items: [], title: "B" },
      ],
    },
  });
  assert.equal(duplicated.contributions.settingsSections.length, 1);
  assert.match(duplicated.problems.join("；"), /id 重复/u);
});

test("上限：分区数与条目数超限一律拒绝（不静默截断）", () => {
  const tooManySections = parsePluginUiContributions({
    ui: {
      settingsSections: Array.from({ length: PLUGIN_UI_MAX_SECTIONS + 1 }, (_unused, index) => ({
        id: `s${index}`,
        items: [],
        title: `分区 ${index}`,
      })),
    },
  });
  assert.deepEqual(tooManySections.contributions.settingsSections, []);
  assert.match(tooManySections.problems[0] ?? "", new RegExp(String(PLUGIN_UI_MAX_SECTIONS), "u"));

  const tooManyItems = parsePluginUiContributions({
    ui: {
      settingsSections: [
        {
          id: "s",
          items: Array.from({ length: PLUGIN_UI_MAX_ITEMS_PER_SECTION + 1 }, (_unused, index) => ({
            label: `l${index}`,
            value: `v${index}`,
          })),
          title: "T",
        },
      ],
    },
  });
  // 分区保留（标题/说明仍有意义），但条目整批拒绝——不静默截断成"前 20 条"。
  assert.equal(tooManyItems.contributions.settingsSections.length, 1);
  assert.deepEqual(tooManyItems.contributions.settingsSections[0]?.items, []);
  assert.match(tooManyItems.problems.join("；"), /items 最多/u);
});

test("控制字符与超长文本被拒：宿主只渲染单行纯文本", () => {
  const newline = parsePluginUiContributions({
    ui: { settingsSections: [{ id: "s", items: [{ label: "a\nb", value: "v" }], title: "T" }] },
  });
  assert.deepEqual(newline.contributions.settingsSections[0]?.items, []);
  assert.match(newline.problems.join("；"), /控制字符/u);

  const tooLong = parsePluginUiContributions({
    ui: {
      settingsSections: [{ id: "s", title: "T", items: [{ label: "a", value: "x".repeat(501) }] }],
    },
  });
  assert.deepEqual(tooLong.contributions.settingsSections[0]?.items, []);
  assert.match(tooLong.problems.join("；"), /超过 500 字符/u);
});

test("缺 title 的分区被拒，但同一次解析里合法的分区仍然保留", () => {
  const { contributions, problems } = parsePluginUiContributions({
    ui: {
      settingsSections: [
        { id: "missing.title", items: [], title: "   " },
        { id: "ok.one", items: [], title: "正常分区" },
      ],
    },
  });

  assert.deepEqual(
    contributions.settingsSections.map((section) => section.id),
    ["ok.one"],
  );
  assert.match(problems.join("；"), /缺少 title/u);
});
