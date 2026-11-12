import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import type {
  PluginSyncArchiveExportResult,
  PluginSyncCandidate,
  PluginSyncCandidateListResult,
  PluginSyncComponentType,
  PluginSyncImportResult,
  PluginSyncImportResultItem,
  PluginSyncImportStatus,
  PluginSyncMarketplaceSourceArchiveExportResult,
  PluginSyncMarketplaceSourceImportResult,
  PluginSyncRemoteStatus,
  PluginSyncRemoteStatusResult,
} from "../src/plugin-sync.js";

/**
 * `packages/shared/src/plugin-sync.ts` 的可观察契约。
 *
 * 这个模块只声明类型（`export type` / `export interface`），编译后不留任何运行时代码：
 * 运行时可观察的只有「导入成功、命名空间为空、类型名不是值」。真正的契约在类型层，
 * 而 `pnpm typecheck` 只覆盖各包的 `src`（`test/` 不在 tsconfig 的 `include` 里），
 * 所以本文件用两半把契约钉住：
 *
 * 1. **运行时**：零值导出面。任何新增的运行时成员（含非枚举属性）都会让断言失败。
 * 2. **类型层**：用仓库自带的 TypeScript 编译**本文件自身**。下面的合法基准必须 0
 *    诊断，越界样本必须命中 `@ts-expect-error`；一旦样本不再报错，tsc 会报 TS2578
 *    （未使用的 `@ts-expect-error`），所以负例不会因为「根本没报错」而假通过。
 *
 * 每个负例都写成「基准样本 + 只改那一处」，保证它报错的原因就是那一处越界。
 */

// ---------------------------------------------------------------------------
// 类型层判定工具
// ---------------------------------------------------------------------------

/** 联合类型要先用元组包一层再比较，否则 `extends` 会按成员分发。 */
type IsExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
/** 断言必须成立：`AssertTrue<false>` 会在编译期报错。 */
type AssertTrue<T extends true> = T;
/** 断言必须不成立：用来证明上面两个工具不是恒真。 */
type AssertFalse<T extends false> = T;

// 控制组：联合类型少一个成员时 `IsExact` 必须判 false，否则下面的精确断言都是废话。
type _IsExactDetectsMissingMember = AssertFalse<
  IsExact<PluginSyncImportStatus, "synced" | "skipped">
>;
// 控制组：多一个成员同样必须被判 false。
type _IsExactDetectsExtraMember = AssertFalse<
  IsExact<PluginSyncComponentType, "skills" | "commands" | "hooks" | "mcp" | "themes">
>;

/** 导入状态恰好三个字面量：新增状态会让这条断言失败。 */
type _ImportStatusIsExactlyThreeLiterals = AssertTrue<
  IsExact<PluginSyncImportStatus, "synced" | "skipped" | "failed">
>;
/** 组件类型恰好四个字面量。 */
type _ComponentTypesAreExactlyFourLiterals = AssertTrue<
  IsExact<PluginSyncComponentType, "skills" | "commands" | "hooks" | "mcp">
>;
/** 可选属性 `reason` 的索引访问会带上 `undefined`：消费方必须自己处理缺席的情况。 */
type _RemoteReasonIsOptionalUnion = AssertTrue<
  IsExact<PluginSyncRemoteStatus["reason"], "samePluginId" | "targetExists" | undefined>
>;
/** 市场源导入的状态被排除掉 `failed`：失败走异常，不走状态值。 */
type _MarketplaceSourceImportExcludesFailed = AssertTrue<
  IsExact<PluginSyncMarketplaceSourceImportResult["status"], "synced" | "skipped">
>;

// ---------------------------------------------------------------------------
// 合法基准样本（与 pluginSyncService 的真实产出同形）
// ---------------------------------------------------------------------------

/** 本文件里的类型样本是纯编译期产物，运行时不需要读取，按仓库约定用 `_` 前缀。 */
const _candidateWithAllOptionals: PluginSyncCandidate = {
  id: "5f1d0c4b9a8e7f6d5c4b3a29180f7e6d5c4b3a29180f7e6d5c4b3a29180f7e6d",
  name: "demo",
  pluginId: "demo@inline",
  directoryName: "demo",
  description: "示例插件",
  version: "1.0.0",
  path: "/home/demo/.quin/plugins/demo",
  sizeBytes: 2048,
  enabled: true,
  enabledOverride: false,
  componentTypes: ["skills", "commands", "hooks", "mcp"],
};

/** 边界：可选字段全缺席、`componentTypes` 为空数组、`sizeBytes` 为 0 都合法。 */
const _candidateMinimal: PluginSyncCandidate = {
  id: "5f1d0c4b9a8e7f6d5c4b3a29180f7e6d5c4b3a29180f7e6d5c4b3a29180f7e6d",
  name: "demo",
  pluginId: "demo@inline",
  directoryName: "demo",
  path: "/home/demo/.quin/plugins/demo",
  sizeBytes: 0,
  enabled: true,
  componentTypes: [],
};

/** 负例：未声明的组件类型被拒（与 `_candidateMinimal` 只差数组元素）。 */
const _candidateWithUnknownComponentType: PluginSyncCandidate = {
  ..._candidateMinimal,
  // @ts-expect-error 组件类型只有 skills / commands / hooks / mcp
  componentTypes: ["themes"],
};

/** 负例：未知字段被拒（多余属性检查）。 */
const _candidateWithUnknownField: PluginSyncCandidate = {
  ..._candidateMinimal,
  // @ts-expect-error 候选上没有这个字段
  marketplaceId: "demo-marketplace",
};

/** 负例：缺必填字段被拒（与 `_candidateMinimal` 只少 `directoryName`）。 */
// @ts-expect-error 候选必须带 directoryName
const _candidateMissingRequiredField: PluginSyncCandidate = {
  id: "5f1d0c4b9a8e7f6d5c4b3a29180f7e6d5c4b3a29180f7e6d5c4b3a29180f7e6d",
  name: "demo",
  pluginId: "demo@inline",
  path: "/home/demo/.quin/plugins/demo",
  sizeBytes: 0,
  enabled: true,
  componentTypes: [],
};

const _candidateList: PluginSyncCandidateListResult = {
  candidates: [_candidateWithAllOptionals, _candidateMinimal],
  maxArchiveBytes: 50 * 1024 * 1024,
};

/** 边界：远端不存在时 `path` 与 `reason` 都缺席（真实产出就是这种形状）。 */
const _remoteStatusAbsent: PluginSyncRemoteStatus = {
  pluginId: "demo@inline",
  directoryName: "demo",
  exists: false,
};

const _remoteStatusTargetExists: PluginSyncRemoteStatus = {
  pluginId: "demo@inline",
  directoryName: "demo",
  exists: true,
  path: "/home/demo/.quin/plugins/demo",
  reason: "targetExists",
};

const _remoteStatusSamePluginId: PluginSyncRemoteStatus = {
  ..._remoteStatusTargetExists,
  reason: "samePluginId",
};

/** 负例：`reason` 只允许两个字面量（与上一个样本只差取值）。 */
const _remoteStatusWithUnknownReason: PluginSyncRemoteStatus = {
  ..._remoteStatusTargetExists,
  // @ts-expect-error reason 只有 samePluginId / targetExists
  reason: "samePlugin",
};

const _remoteStatusResult: PluginSyncRemoteStatusResult = {
  statuses: [_remoteStatusAbsent, _remoteStatusTargetExists, _remoteStatusSamePluginId],
};

/** 边界：`path` / `error` 是可选字段，成功项只带必填字段。 */
const _importItemSynced: PluginSyncImportResultItem = {
  name: "demo",
  pluginId: "demo@inline",
  directoryName: "demo",
  status: "synced",
  path: "/home/demo/.quin/plugins/demo",
};

const _importItemFailed: PluginSyncImportResultItem = {
  name: "demo",
  pluginId: "demo@inline",
  directoryName: "demo",
  status: "failed",
  error: "plugin archive is corrupted",
};

/** 负例：状态取值受限（与 `_importItemSynced` 只差状态字面量）。 */
const _importItemWithUnknownStatus: PluginSyncImportResultItem = {
  name: "demo",
  pluginId: "demo@inline",
  directoryName: "demo",
  // @ts-expect-error 导入状态只有 synced / skipped / failed
  status: "done",
};

const _importResult: PluginSyncImportResult = {
  results: [_importItemSynced, _importItemFailed],
};

const _marketplaceSourceImport: PluginSyncMarketplaceSourceImportResult = {
  marketplaceId: "demo-marketplace",
  path: "/home/demo/.quin/plugins/demo-marketplace",
  status: "skipped",
};

/** 负例：市场源导入不可能是 `failed`（与上一个样本只差状态字面量）。 */
const _marketplaceSourceImportFailed: PluginSyncMarketplaceSourceImportResult = {
  marketplaceId: "demo-marketplace",
  path: "/home/demo/.quin/plugins/demo-marketplace",
  // @ts-expect-error 市场源导入的状态被排除掉 failed
  status: "failed",
};

/** 归档载荷是 `Uint8Array`，插件条目上的 `enabled` 可以缺席。 */
const _archiveExport: PluginSyncArchiveExportResult = {
  archive: new Uint8Array([7, 8, 9]),
  archiveBytes: 3,
  plugins: [
    {
      id: "5f1d0c4b9a8e7f6d5c4b3a29180f7e6d5c4b3a29180f7e6d5c4b3a29180f7e6d",
      name: "demo",
      pluginId: "demo@inline",
      directoryName: "demo",
    },
    {
      id: "5f1d0c4b9a8e7f6d5c4b3a29180f7e6d5c4b3a29180f7e6d5c4b3a29180f7e6d",
      name: "demo-2",
      pluginId: "demo2@inline",
      directoryName: "demo-2",
      enabled: false,
    },
  ],
};

const _marketplaceSourceArchiveExport: PluginSyncMarketplaceSourceArchiveExportResult = {
  archive: new Uint8Array([1, 2, 3]),
  archiveBytes: 3,
  marketplaceId: "demo-marketplace",
  pluginNames: ["demo", "demo-2"],
};

// ---------------------------------------------------------------------------
// 运行时契约
// ---------------------------------------------------------------------------

// 上游 v3.17.x 起该文件带两个运行时常量/函数（同步上限 + 可移植 options 投影），
// 其余仍然是纯类型声明。这条用例把「运行时导出面」钉死在这两个名字上。
test("运行时导出面只有同步上限与可移植 options 投影，其余都是类型声明", async () => {
  const namespace = (await import("../src/plugin-sync.js")) as unknown as Record<string, unknown>;

  assert.deepEqual(Object.keys(namespace).sort(), [
    "PLUGIN_DATA_SYNC_MAX_ITEM_BYTES",
    "pickPortablePluginOptions",
  ]);
  assert.equal("default" in namespace, false);
});

test("声明的十一个名字在运行时都不是值成员（类型不会变成值）", async () => {
  const namespace = (await import("../src/plugin-sync.js")) as unknown as Record<string, unknown>;

  for (const name of [
    "PluginSyncImportStatus",
    "PluginSyncComponentType",
    "PluginSyncCandidate",
    "PluginSyncCandidateListResult",
    "PluginSyncRemoteStatus",
    "PluginSyncRemoteStatusResult",
    "PluginSyncArchiveExportResult",
    "PluginSyncMarketplaceSourceArchiveExportResult",
    "PluginSyncMarketplaceSourceImportResult",
    "PluginSyncImportResultItem",
    "PluginSyncImportResult",
  ]) {
    assert.equal(name in namespace, false, `${name} 不应是运行时值成员`);
  }
});

/** 与本包 `tsconfig.base.json` 对齐的严格开关；`--ignoreConfig` 是 TS6 在命令行传文件时的要求。 */
const TSC_TYPE_CHECK_ARGS = [
  "--ignoreConfig",
  "--noEmit",
  "--pretty",
  "false",
  "--strict",
  "--target",
  "es2024",
  "--module",
  "nodenext",
  "--moduleResolution",
  "nodenext",
  "--verbatimModuleSyntax",
  "--isolatedModules",
  "--noUncheckedIndexedAccess",
  "--skipLibCheck",
  "--types",
  "node",
];

/**
 * 类型层样本的验收：用仓库自带的 TypeScript 编译本文件。
 * 非法样本若不再报错会变成「未使用的 @ts-expect-error」；合法样本若被写坏会直接报错。
 */
test("类型契约：用仓库自带 tsc 编译本文件必须 0 诊断", () => {
  const testFilePath = fileURLToPath(import.meta.url);
  const tscEntry = createRequire(import.meta.url).resolve("typescript/bin/tsc");
  const result = spawnSync(process.execPath, [tscEntry, ...TSC_TYPE_CHECK_ARGS, testFilePath], {
    cwd: path.dirname(testFilePath),
    encoding: "utf8",
  });

  assert.equal(
    result.status,
    0,
    `tsc 诊断（合法基准不合法，或越界样本没被 @ts-expect-error 覆盖）：\n${result.stdout}${result.stderr}`,
  );
});
