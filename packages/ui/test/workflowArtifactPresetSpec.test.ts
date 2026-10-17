import assert from "node:assert/strict";
import { test } from "vitest";
import {
  artifactFieldLabel,
  chartSeriesFields,
  parseArtifactPresetSpec,
  type ArtifactField,
  type ArtifactPresetKind,
  type BoardSpec,
  type ChartSpec,
  type MetricsSpec,
  type TableSpec,
} from "../src/app-shell/workflow-artifacts/presets/spec.js";

/**
 * 预置产物 spec（chart / table / metrics / board）的宽松解析层。
 *
 * 它是「引擎里的 zod 权威校验」与「renderer 手里的 `unknown`」之间唯一的桥：投影到达时类型已经
 * 退化成 `unknown`，可能是新 CLI 写的合法 spec、老 CLI 写的少字段 spec，也可能是被截断或篡改的
 * 一行。契约就两条：
 *
 * 1. **能渲染就归一化**：`chart.y` 一律是数组、`chart.type` / `chart.scale` 一律有值、空串与纯空白
 *    一律当缺席、未知键与坏掉的可选项一律丢掉 —— 下游（`apply.ts` 与四个渲染器）因此不必再兜底。
 * 2. **不能渲染就 `undefined`**：必填字段缺失或形状不对时返回 `undefined`，既不抛异常，也不返回
 *    半成品（比如一条序列都没有的图），由调用方降级成「无法渲染」的占位卡。
 *
 * 「宽松」的边界只在**可选项**上：数组里的坏条目单独丢弃，但坏到没有一项可用时整张 spec 仍判不可
 * 渲染。下面每个负例之前都有一条同结构的合法输入先通过，避免负例因为别的原因失败而假通过。
 */

/** 解析并窄化到 chart / table / metrics / board；`undefined` 直接判失败，后续断言不落在空值上。 */
function asChart(spec: unknown): ChartSpec {
  const parsed = parseArtifactPresetSpec("chart", spec);
  assert.ok(parsed, `chart spec 应可渲染：${JSON.stringify(spec)}`);
  return parsed as ChartSpec;
}

function asTable(spec: unknown): TableSpec {
  const parsed = parseArtifactPresetSpec("table", spec);
  assert.ok(parsed, `table spec 应可渲染：${JSON.stringify(spec)}`);
  return parsed as TableSpec;
}

function asMetrics(spec: unknown): MetricsSpec {
  const parsed = parseArtifactPresetSpec("metrics", spec);
  assert.ok(parsed, `metrics spec 应可渲染：${JSON.stringify(spec)}`);
  return parsed as MetricsSpec;
}

function asBoard(spec: unknown): BoardSpec {
  const parsed = parseArtifactPresetSpec("board", spec);
  assert.ok(parsed, `board spec 应可渲染：${JSON.stringify(spec)}`);
  return parsed as BoardSpec;
}

/** 四种 kind 的全量合法样本，供幂等与「入参不被改动」两条不变量整体遍历。 */
const parseableSpecs: ReadonlyArray<readonly [ArtifactPresetKind, unknown]> = [
  ["chart", { x: "t", y: "v" }],
  [
    "chart",
    {
      title: "延迟",
      description: "每轮",
      type: "bar",
      x: { field: "t", label: "时间", unit: "ms" },
      y: [{ field: "p99", unit: "ms" }, "p50"],
      scale: "log",
      baseline: { field: "budget", label: "预算" },
    },
  ],
  [
    "table",
    { title: "明细", columns: ["step", { field: "ms", label: "耗时", unit: "ms" }], key: "id" },
  ],
  ["metrics", { metrics: ["p99", { field: "n", label: "轮数" }] }],
  [
    "board",
    {
      title: "进度",
      key: "id",
      status: "state",
      columns: ["todo", "done"],
      cardTitle: "name",
      detail: ["owner", { field: "eta", label: "预计", unit: "d" }],
    },
  ],
];

test("主路径：四种 kind 的合法 spec 都解析成可渲染的归一化形状", () => {
  // 老 CLI 的最简形状：只给 x / y，两个默认值由解析层补上
  assert.deepEqual(parseArtifactPresetSpec("chart", { x: "t", y: "v" }), {
    type: "line",
    x: { field: "t" },
    y: [{ field: "v" }],
    scale: "linear",
  });
  // 字段用字符串简写，单条与多条序列混写
  assert.deepEqual(
    parseArtifactPresetSpec("chart", {
      title: "延迟",
      description: "每轮",
      type: "scatter",
      x: { field: "t", label: "时间", unit: "ms" },
      y: [{ field: "p99", unit: "ms" }, "p50"],
      scale: "log",
      baseline: "budget",
    }),
    {
      title: "延迟",
      description: "每轮",
      type: "scatter",
      x: { field: "t", label: "时间", unit: "ms" },
      y: [{ field: "p99", unit: "ms" }, { field: "p50" }],
      scale: "log",
      baseline: { field: "budget" },
    },
  );
  assert.deepEqual(
    parseArtifactPresetSpec("table", {
      title: "明细",
      columns: ["step", { field: "ms", label: "耗时", unit: "ms" }],
      key: "id",
    }),
    {
      title: "明细",
      columns: [{ field: "step" }, { field: "ms", label: "耗时", unit: "ms" }],
      key: "id",
    },
  );
  assert.deepEqual(
    parseArtifactPresetSpec("metrics", { metrics: ["p99", { field: "n", label: "轮数" }] }),
    {
      metrics: [{ field: "p99" }, { field: "n", label: "轮数" }],
    },
  );
  assert.deepEqual(
    parseArtifactPresetSpec("board", {
      title: "进度",
      key: "id",
      status: "state",
      columns: ["todo", "done"],
      cardTitle: "name",
      detail: ["owner", { field: "eta", label: "预计", unit: "d" }],
    }),
    {
      title: "进度",
      key: "id",
      status: "state",
      columns: ["todo", "done"],
      cardTitle: "name",
      detail: [{ field: "owner" }, { field: "eta", label: "预计", unit: "d" }],
    },
  );
});

test("不变量：解析过的 chart 只带规范化后的键，y 恒为数组且 type / scale 恒有值", () => {
  const parsed = asChart({ x: "t", y: "v" });
  // 键集合即契约：多一个透传的键，渲染器就会拿到它没兜底的形状
  assert.deepEqual(Object.keys(parsed).sort(), ["scale", "type", "x", "y"]);
  assert.equal(Array.isArray(parsed.y), true);
  assert.equal(parsed.type, "line");
  assert.equal(parsed.scale, "linear");
  assert.deepEqual(chartSeriesFields(parsed), [{ field: "v" }]);
  // 单序列与多序列在解析后是同一种形状：下游不必再分叉
  assert.deepEqual(chartSeriesFields(asChart({ x: "t", y: "a" })), [{ field: "a" }]);
  assert.deepEqual(chartSeriesFields(asChart({ x: "t", y: ["a", "b"] })), [
    { field: "a" },
    { field: "b" },
  ]);
  assert.ok(Array.isArray(asChart({ x: "t", y: ["a", "b"] }).y));
  // 读法本身两种形状都接：手工构造的单对象 y（老形状）读出来仍是一条序列
  assert.deepEqual(chartSeriesFields({ x: { field: "t" }, y: { field: "solo" } }), [
    { field: "solo" },
  ]);
});

test("不变量：规范化结果二次解析稳定，且解析不改动入参、每次返回新对象", () => {
  assert.ok(parseableSpecs.length >= 5, "语料被清空会让下面的遍历静默通过");
  for (const [kind, spec] of parseableSpecs) {
    const snapshot = JSON.stringify(spec);
    const once = parseArtifactPresetSpec(kind, spec);
    assert.ok(once, `${kind} 的基准样本应可渲染`);
    const twice = parseArtifactPresetSpec(kind, once);
    assert.deepEqual(twice, once, `${kind}：规范化后的 spec 必须幂等，重放才可能得到同一张图`);
    assert.equal(JSON.stringify(spec), snapshot, `${kind}：解析不得改动入参`);
    assert.notEqual(parseArtifactPresetSpec(kind, spec), once, `${kind}：每次解析返回新对象`);
  }
});

test("边界：空串与纯空白一律当缺席，而非空字符串里的空白原样保留", () => {
  // 基准：同结构里带值的 key / title / description 都被保留下来
  const filled = asTable({ columns: ["a"], key: "id", title: "T", description: "D" });
  assert.deepEqual(filled, { title: "T", description: "D", columns: [{ field: "a" }], key: "id" });
  // 空白即缺席：字段不是以 undefined 留在结果里，而是根本没有这个键
  for (const blank of ["", " ", "\t", "\n", "  \u3000  "]) {
    const parsed = asTable({ columns: ["a"], key: blank, title: blank, description: blank });
    assert.deepEqual(parsed, { columns: [{ field: "a" }] }, JSON.stringify(blank));
    assert.equal(Object.hasOwn(parsed, "key"), false, JSON.stringify(blank));
    assert.equal(Object.hasOwn(parsed, "title"), false, JSON.stringify(blank));
    assert.equal(
      parseArtifactPresetSpec("chart", { x: blank, y: "v" }),
      undefined,
      JSON.stringify(blank),
    );
    assert.equal(parseArtifactPresetSpec("metrics", { metrics: [blank] }), undefined);
  }
  // 非空但带外侧空白的值不走 trim：判定只看非空，不改写值本身
  assert.equal(asTable({ title: "  T  ", columns: ["a"] }).title, "  T  ");
  assert.deepEqual(asChart({ x: "  t  ", y: " v " }).x, { field: "  t  " });
  assert.deepEqual(asChart({ x: "  t  ", y: " v " }).y, [{ field: " v " }]);
  // 数字串是合法路径，不被当成空值
  assert.deepEqual(asChart({ x: "0", y: "1" }), {
    type: "line",
    x: { field: "0" },
    y: [{ field: "1" }],
    scale: "linear",
  });
});

test("宽松：坏掉的可选项单独丢弃，未知键不透传，枚举值落默认", () => {
  // 基准：同结构的干净 spec 通过，证明下面丢掉的确实只是坏条目
  assert.ok(parseArtifactPresetSpec("chart", { x: "t", y: ["a"] }));
  assert.ok(parseArtifactPresetSpec("table", { columns: ["a"] }));
  assert.ok(parseArtifactPresetSpec("board", { key: "k", status: "s", columns: ["a"] }));
  // 数组里的坏条目逐个丢弃，好条目按原顺序留下
  assert.deepEqual(
    asChart({
      x: "t",
      y: [
        "a",
        42,
        "",
        "   ",
        null,
        {},
        [],
        ["nested"],
        { label: "只有标签" },
        { field: "b", label: "B" },
      ],
    }).y,
    [{ field: "a" }, { field: "b", label: "B" }],
  );
  assert.deepEqual(
    asTable({ columns: ["a", 3, null, [], { label: "L" }, { field: "b", unit: "u" }] }).columns,
    [{ field: "a" }, { field: "b", unit: "u" }],
  );
  assert.deepEqual(
    asBoard({ key: "k", status: "s", columns: ["a", 3, "", { id: "x" }, "b"] }).columns,
    ["a", "b"],
  );
  // 坏掉的可选字段整体丢掉（不是留个 undefined），必填仍然成立
  assert.deepEqual(
    asChart({ x: "t", y: "v", type: "pie", scale: 9, title: 42, description: null, baseline: "" }),
    { type: "line", x: { field: "t" }, y: [{ field: "v" }], scale: "linear" },
  );
  assert.deepEqual(
    asBoard({ key: "k", status: "s", columns: ["a"], detail: [1, ""], cardTitle: "  " }),
    {
      key: "k",
      status: "s",
      columns: ["a"],
    },
  );
  assert.deepEqual(asTable({ columns: ["a"], key: 3 }), { columns: [{ field: "a" }] });
  // 未知键（含嵌套字段对象里的）不透传到渲染层
  assert.deepEqual(asChart({ x: { field: "t", bogus: 1 }, y: "v", surprise: true, z: [1] }), {
    type: "line",
    x: { field: "t" },
    y: [{ field: "v" }],
    scale: "linear",
  });
  assert.deepEqual(Object.keys(asTable({ columns: ["a"], key: "id", extra: "x" })).sort(), [
    "columns",
    "key",
  ]);
});

test("负例：必填字段缺失或形状不对时一律返回 undefined，且不跨 kind 混用", () => {
  // 基准：四种 kind 的最小合法输入全部通过
  assert.ok(parseArtifactPresetSpec("chart", { x: "t", y: "v" }));
  assert.ok(parseArtifactPresetSpec("table", { columns: ["a"] }));
  assert.ok(parseArtifactPresetSpec("metrics", { metrics: ["a"] }));
  assert.ok(parseArtifactPresetSpec("board", { key: "k", status: "s", columns: ["a"] }));

  const unrenderable: ReadonlyArray<readonly [ArtifactPresetKind, unknown]> = [
    // chart：x 与 y 缺一不可；y 空数组或全坏条目也算不可渲染，而不是一张空图
    ["chart", { y: "v" }],
    ["chart", { x: "t" }],
    ["chart", { x: "t", y: undefined }],
    ["chart", { x: "t", y: [] }],
    ["chart", { x: "t", y: [42, {}, { label: "L" }, ""] }],
    ["chart", { x: "t", y: 42 }],
    ["chart", { x: 42, y: "v" }],
    ["chart", { x: { field: "  ", label: "L" }, y: "v" }],
    // table：columns 不是数组、为空、或一项都留不下
    ["table", {}],
    ["table", { columns: "a" }],
    ["table", { columns: [] }],
    ["table", { columns: [1, null, {}, { label: "L" }] }],
    // metrics：瓦片只有 field 是必填的，只给 label 不算
    ["metrics", {}],
    ["metrics", { metrics: "p99" }],
    ["metrics", { metrics: [] }],
    ["metrics", { metrics: [{ label: "只有标签" }] }],
    // board：key、status、列序三者缺一不可
    ["board", {}],
    ["board", { key: "k" }],
    ["board", { status: "s", columns: ["a"] }],
    ["board", { key: "k", status: "s" }],
    ["board", { key: "k", status: "s", columns: "a" }],
    ["board", { key: "k", status: "s", columns: [] }],
    ["board", { key: "k", status: "s", columns: ["", "  ", 3] }],
    ["board", { key: 7, status: 8, columns: ["a"] }],
    ["board", { key: "k", status: "", columns: ["a"] }],
    // 跨 kind 混用：别的预置的 spec 在这一个 kind 下不可渲染，而不是半个图
    ["chart", { columns: ["a"] }],
    ["table", { x: "t", y: "v" }],
    ["metrics", { key: "k", status: "s", columns: ["a"] }],
    ["board", { metrics: ["p99"] }],
  ];
  assert.ok(unrenderable.length >= 20, "语料被清空会让下面的遍历静默通过");
  for (const [kind, spec] of unrenderable) {
    assert.equal(parseArtifactPresetSpec(kind, spec), undefined, `${kind} ${JSON.stringify(spec)}`);
  }

  // spec 本身在 wire 上退化成非对象时同样只降级、不抛异常
  for (const spec of [undefined, null, 0, "", "spec", true, [], [{}], [{ field: "a" }]]) {
    for (const kind of ["chart", "table", "metrics", "board"] as const) {
      assert.equal(
        parseArtifactPresetSpec(kind, spec),
        undefined,
        `${kind} ${JSON.stringify(spec)}`,
      );
    }
  }

  // 未知 kind：spec 合法也拿不到东西，检查的是 kind 而不是 spec
  assert.equal(
    parseArtifactPresetSpec("histogram" as unknown as ArtifactPresetKind, { x: "t", y: "v" }),
    undefined,
  );
});

test("枚举：chart 的 type 与 scale 只认精确字面量，近似值落默认", () => {
  for (const type of ["line", "bar", "scatter"] as const) {
    assert.equal(asChart({ x: "t", y: "v", type }).type, type);
  }
  for (const scale of ["linear", "log"] as const) {
    assert.equal(asChart({ x: "t", y: "v", scale }).scale, scale);
  }
  // 大小写、外侧空白、近邻值与错误类型都不归一，一律落默认
  for (const type of ["LINE", "Line", " line", "area", "pie", "", null, 9, {}, []]) {
    assert.equal(asChart({ x: "t", y: "v", type }).type, "line", JSON.stringify(type));
  }
  for (const scale of ["LOG", "Log", "log10", " log", "", null, 9, {}, []]) {
    assert.equal(asChart({ x: "t", y: "v", scale }).scale, "linear", JSON.stringify(scale));
  }
});

test("顺序：字段与列的声明顺序原样保留，解析层不排序也不去重", () => {
  assert.deepEqual(
    asBoard({ key: "k", status: "s", columns: ["done", "todo", "blocked"] }).columns,
    ["done", "todo", "blocked"],
  );
  assert.deepEqual(
    asTable({ columns: ["c", "a", "b"] }).columns.map((column) => column.field),
    ["c", "a", "b"],
  );
  assert.deepEqual(
    asMetrics({ metrics: ["b", "a"] }).metrics.map((metric) => metric.field),
    ["b", "a"],
  );
  assert.deepEqual(
    chartSeriesFields(asChart({ x: "t", y: ["z", "a"] })).map((field) => field.field),
    ["z", "a"],
  );
  assert.deepEqual(asBoard({ key: "k", status: "s", columns: ["a", "b", "a"] }).columns, [
    "a",
    "b",
    "a",
  ]);
});

test("字段名读法：显式 label 优先，否则用点路径本身，且解析产出的字段名永不为空", () => {
  assert.equal(artifactFieldLabel({ field: "timing.after" }), "timing.after");
  assert.equal(artifactFieldLabel({ field: "timing.after", label: "之后" }), "之后");
  assert.equal(artifactFieldLabel({ field: "latencyMs", unit: "ms" }), "latencyMs");
  const fields: ArtifactField[] = [
    ...chartSeriesFields(
      asChart({ x: { field: "a", label: "A" }, y: [{ field: "b" }, { field: "c", unit: "ms" }] }),
    ),
    asChart({ x: "x.path", y: "v" }).x,
    ...asTable({ columns: [{ field: "a" }, { field: "b", label: "B", unit: "ms" }, "c"] }).columns,
    ...asMetrics({ metrics: ["p99", { field: "n", label: "N" }] }).metrics,
    ...(asBoard({
      key: "k",
      status: "s",
      columns: ["a"],
      detail: ["d", { field: "e", label: "E" }],
    }).detail ?? []),
  ];
  assert.ok(fields.length >= 8, "字段语料被清空会让下面的遍历静默通过");
  for (const field of fields) {
    assert.ok(field.field.trim().length > 0, "解析产出的字段路径不得为空白");
    assert.ok(artifactFieldLabel(field).length > 0, `${field.field} 的显示名不应为空`);
  }
});
