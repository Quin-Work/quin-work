// 官方插件随 Agent bundle 的暂存清单与实现。
//
// dev 链（scripts/build-desktop-agent-cli.mjs → stage-agent-bundle.mjs）与打包链
// （prepare-agent-node-bundle.mjs）共用这一份清单与拷贝逻辑，两边内置插件集合不可能再漂移。
// 权威归属见 apps/quin-cli/packages/bootstrap/src/app/official-plugin-definitions.ts：
// name/version 必须与其逐一对应，否则 filesystem seed 会因 definition 匹配失败静默跳过该插件，
// 内置插件就不会进入 bundled 分区与插件市场。
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { basename, resolve } from "node:path";

const browserUseRequiredRuntimePaths = [
  "scripts/browser-client.mjs",
  "docs/api.json",
  "docs/documents.json",
  "docs/overview.md",
  // documents.json 已暴露 recording lookup，桌面包不能复用缺少正文的 runtime。
  "docs/recording.md",
  "docs/workflow.md",
  "skills/control-browser/SKILL.md",
  "skills/web-gui-tester/SKILL.md",
];

// 文档插件查看面板的构建产物：@quin/office-runtime 构建进各插件 dist/，插件包自身没有 TS 源码。
const officeViewerRuntimePaths = ["dist/server.mjs", "dist/ui/assets.json", "dist/ui/panel.html"];

/**
 * 全部 14 个官方插件包（含不进市场展示的 node-repl-host 宿主）。
 * requiresRuntime + runtimeBuildScript 仅用于打包链的「先构建再拷贝」；内容型插件
 * 随仓库携带产物（dist 为已发布的运行时），不参与构建。
 */
export const officialPluginBundlePackages = [
  {
    // browser-use 只携带自己的 client script 与 skill/docs；node_repl MCP runtime 归
    // @quin/node-repl-host。
    packageName: "@quin/browser-use-plugin",
    relativePath: "apps/quin-cli/packages/browser-use-plugin",
    requiresRuntime: true,
    requiredRuntimePaths: browserUseRequiredRuntimePaths,
    runtimeBuildScript: "scripts/build.mjs",
    stagedPath: "packages/browser-use-plugin",
  },
  {
    // node_repl 宿主：Browser Use 与 Computer Use 共用的 MCP runtime。它没有 listing
    // （不进插件市场展示面），但首启 seed 必须拿到它的 dist runtime，
    // 否则 bua/cua 任一开启时都会连不上 node_repl。
    packageName: "@quin/node-repl-host",
    relativePath: "apps/quin-cli/packages/node-repl-host",
    requiresRuntime: true,
    requiredRuntimePaths: ["dist/mcp/server.js"],
    runtimeBuildScript: "scripts/build.mjs",
    stagedPath: "packages/node-repl-host",
  },
  {
    packageName: "@quin/android-emulator-plugin",
    relativePath: "apps/quin-cli/packages/android-emulator-plugin",
    requiresRuntime: false,
    requiredSeedPaths: ["dist/mcp/server.js", ".quin-plugin/plugin.json"],
    stagedPath: "packages/android-emulator-plugin",
  },
  {
    // CUA 当前是不可用占位包（无 dist runtime，skill/SDK-only）。
    packageName: "@quin/quin-cua-plugin",
    relativePath: "apps/quin-cli/packages/quin-cua-plugin",
    requiresRuntime: false,
    requiredSeedPaths: [
      "docs/computer-use.md",
      "scripts/computer-use-client.mjs",
      "skills/computer-use/SKILL.md",
    ],
    stagedPath: "packages/quin-cua-plugin",
  },
  {
    packageName: "@quin/documents-plugin",
    relativePath: "apps/quin-cli/packages/documents-plugin",
    // 0.2.0 起带查看面板：构建 office-runtime 产物后再暂存，缺 server/panel 即失败。
    requiresRuntime: true,
    requiredRuntimePaths: officeViewerRuntimePaths,
    requiredSeedPaths: [
      "agents/visual-judge.md",
      "skills/docx/SKILL.md",
      "skills/docx-viewer/SKILL.md",
    ],
    runtimeBuildScript: "../office-runtime/scripts/build.mjs",
    stagedPath: "packages/documents-plugin",
  },
  {
    packageName: "@quin/image-search-plugin",
    relativePath: "apps/quin-cli/packages/image-search-plugin",
    requiresRuntime: false,
    requiredSeedPaths: [".mcp.json"],
    stagedPath: "packages/image-search-plugin",
  },
  {
    packageName: "@quin/ios-simulator-plugin",
    relativePath: "apps/quin-cli/packages/ios-simulator-plugin",
    requiresRuntime: false,
    requiredSeedPaths: ["dist/mcp/server.js", ".quin-plugin/plugin.json"],
    stagedPath: "packages/ios-simulator-plugin",
  },
  {
    packageName: "@quin/quin-guide-plugin",
    relativePath: "apps/quin-cli/packages/quin-guide-plugin",
    requiresRuntime: false,
    // `commands/workflow.md` 引用的 `dynamic-workflows` skill **不在本插件内**：
    // 它由 `apps/quin-cli/packages/bundled-skills` 提供，另经 prepare-agent-node-bundle.mjs
    // 单独 stage 到 `packages/bundled-skills`。过去这里误把这 3 个文件列为本插件的必带种子，
    // 校验必然失败（源目录里从来没有它们），直接挡住桌面端 dev 构建。
    requiredSeedPaths: ["commands/workflow.md"],
    stagedPath: "packages/quin-guide-plugin",
  },
  {
    packageName: "@quin/pdf-plugin",
    relativePath: "apps/quin-cli/packages/pdf-plugin",
    // 0.2.1 起带查看面板（含中日韩字体回退）。
    requiresRuntime: true,
    requiredRuntimePaths: officeViewerRuntimePaths,
    requiredSeedPaths: [
      "agents/visual-judge.md",
      "skills/pdf/SKILL.md",
      "skills/pdf-viewer/SKILL.md",
    ],
    runtimeBuildScript: "../office-runtime/scripts/build.mjs",
    stagedPath: "packages/pdf-plugin",
  },
  {
    packageName: "@quin/plugin-creator-plugin",
    relativePath: "apps/quin-cli/packages/plugin-creator-plugin",
    requiresRuntime: false,
    requiredSeedPaths: [
      "skills/plugin-creator/SKILL.md",
      "skills/plugin-creator/scripts/create-basic-plugin.mjs",
      "skills/plugin-creator/scripts/marketplace-files.mjs",
      "skills/plugin-creator/scripts/upsert-dev-marketplace.mjs",
      "skills/plugin-creator/scripts/scaffold-files.mjs",
      "skills/plugin-creator/scripts/validate-plugin.mjs",
      "skills/plugin-creator/references/plugin-json-spec.md",
      "skills/plugin-creator/references/installing-and-updating.md",
    ],
    stagedPath: "packages/plugin-creator-plugin",
  },
  {
    packageName: "@quin/presentations-plugin",
    relativePath: "apps/quin-cli/packages/presentations-plugin",
    requiresRuntime: true,
    requiredRuntimePaths: officeViewerRuntimePaths,
    requiredSeedPaths: [
      "agents/visual-judge.md",
      "skills/pptx/SKILL.md",
      "skills/pptx-viewer/SKILL.md",
    ],
    runtimeBuildScript: "../office-runtime/scripts/build.mjs",
    stagedPath: "packages/presentations-plugin",
  },
  {
    packageName: "@quin/restore-legacy-sessions-plugin",
    relativePath: "apps/quin-cli/packages/restore-legacy-sessions-plugin",
    requiresRuntime: false,
    requiredSeedPaths: [".quin-plugin/plugin.json"],
    stagedPath: "packages/restore-legacy-sessions-plugin",
  },
  {
    packageName: "@quin/skill-creator-plugin",
    relativePath: "apps/quin-cli/packages/skill-creator-plugin",
    requiresRuntime: false,
    requiredSeedPaths: [".quin-plugin/plugin.json"],
    stagedPath: "packages/skill-creator-plugin",
  },
  {
    packageName: "@quin/spreadsheets-plugin",
    relativePath: "apps/quin-cli/packages/spreadsheets-plugin",
    requiresRuntime: true,
    requiredRuntimePaths: officeViewerRuntimePaths,
    requiredSeedPaths: [
      "agents/visual-judge.md",
      "skills/xlsx/SKILL.md",
      "skills/xlsx-viewer/SKILL.md",
    ],
    runtimeBuildScript: "../office-runtime/scripts/build.mjs",
    stagedPath: "packages/spreadsheets-plugin",
  },
];

// 与 bootstrap filesystem seed 的顶层白名单保持一致：多带目录会让 seed 之外的
// 仓库内容进入安装包；漏带（如 agents）会让首启 seed 永久缺少子代理。
const includedOfficialPluginTopLevelPaths = new Set([
  ".mcp.json",
  ".quin-plugin",
  "README.md",
  "agents",
  "commands",
  "dist",
  "docs",
  "hooks",
  "output-styles",
  "package.json",
  "scripts",
  "skills",
  "templates",
]);

const excludedOfficialPluginAssetNames = new Set([
  ".DS_Store",
  ".venv",
  "__pycache__",
  "node_modules",
]);

export function shouldCopyOfficialPluginAsset(sourcePath) {
  const name = basename(sourcePath);
  return !excludedOfficialPluginAssetNames.has(name) && !name.endsWith(".pyc");
}

/**
 * 把官方插件包按 bootstrap rootCandidates 期望拷到 glm/packages/*-plugin，
 * 使 Electron Node 运行 quin.cjs 时 filesystem seed 能原地解析全部内置插件。
 */
export function stageOfficialPluginPackages({ glmDir, log = () => {}, repoRoot }) {
  for (const plugin of officialPluginBundlePackages) {
    const sourceRoot = resolve(repoRoot, plugin.relativePath);
    const manifestPath = resolve(sourceRoot, ".quin-plugin", "plugin.json");
    if (!existsSync(manifestPath)) {
      throw new Error(`[stage:official-plugins] missing official plugin manifest: ${manifestPath}`);
    }

    const targetRoot = resolve(glmDir, plugin.stagedPath);
    mkdirSync(targetRoot, { recursive: true });
    for (const entryName of includedOfficialPluginTopLevelPaths) {
      const sourcePath = resolve(sourceRoot, entryName);
      if (!existsSync(sourcePath)) continue;
      cpSync(sourcePath, resolve(targetRoot, entryName), {
        recursive: true,
        filter: shouldCopyOfficialPluginAsset,
      });
    }
    for (const relativePath of plugin.requiredSeedPaths ?? []) {
      const stagedAssetPath = resolve(targetRoot, ...relativePath.split("/"));
      if (!existsSync(stagedAssetPath)) {
        throw new Error(
          `[stage:official-plugins] missing staged official plugin seed asset: ${stagedAssetPath}`,
        );
      }
    }
    log(`[stage:official-plugins] staged official plugin ${plugin.stagedPath}`);
  }
}
