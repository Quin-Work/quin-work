import { posix } from "node:path";

export const REMOTE_AGENT_OFFICIAL_PLUGIN_DIR_NAME = "packages";

export const REMOTE_AGENT_OFFICIAL_PLUGIN_PACKAGE_NAMES = [
  "android-emulator-plugin",
  "browser-use-plugin",
  "quin-cua-plugin",
  "documents-plugin",
  "pdf-plugin",
  "presentations-plugin",
  "spreadsheets-plugin",
  "image-search-plugin",
  "ios-simulator-plugin",
  "restore-legacy-sessions-plugin",
  "skill-creator-plugin",
  "plugin-creator-plugin",
  "quin-guide-plugin",
  "visualize-plugin",
  "quin-site-plugin",
  "design-plugin",
] as const;

export const REMOTE_AGENT_OFFICIAL_PLUGIN_INCLUDED_TOP_LEVEL_PATHS = [
  ".mcp.json",
  ".quin-plugin",
  "README.md",
  // 开发态远程插件复制使用独立白名单，遗漏 agents 会只在远端丢失子代理。
  "agents",
  "commands",
  "dist",
  "docs",
  "hooks",
  "output-styles",
  "package.json",
  // Browser bootstrap 会从插件根目录动态导入 scripts/browser-client.mjs。
  // 开发态 SSH 部署若漏掉 scripts，会出现 MCP server 已启动但浏览器绑定无法初始化的半成品状态。
  "scripts",
  "skills",
  "templates",
] as const;

export const REMOTE_AGENT_OFFICIAL_PLUGIN_REQUIRED_RELATIVE_PATHS = [
  ...REMOTE_AGENT_OFFICIAL_PLUGIN_PACKAGE_NAMES.map(
    (packageName) => `${packageName}/.quin-plugin/plugin.json`,
  ),
  // 只校验 Browser Use manifest 会把“有插件壳”的残缺目录
  // 误判为可复用。生产 remote、开发态 remote 与 release source 校验共用这份必需资产合同。
  //
  // 这里只能列 browser-use **自己产出**的资产。node_repl 宿主抽成 @quin/node-repl-host 后
  // browser-use 不再产出 dist/mcp/server.js；
  // 本清单里指向不存在的文件，会让远端资产校验对着幽灵路径报缺失。
  // 远程工作区当前不承载 Browser Use / Computer Use，因此宿主 runtime 不进这份远端合同——
  // 要支持远程 bua/cua 时，应把 node-repl-host 补进上面的 PACKAGE_NAMES 并在此声明它的
  // dist/mcp/server.js，而不是把宿主产物挂回 browser-use 名下。
  "visualize-plugin/skills/visualize/SKILL.md",
  "visualize-plugin/skills/visualize/references/api.md",
  "visualize-plugin/skills/visualize/references/styles.md",
  "visualize-plugin/skills/visualize/tweak.md",
  "visualize-plugin/skills/visualize/LICENSE.md",
  "visualize-plugin/skills/visualize/scripts/render.py",
  "visualize-plugin/skills/visualize/assets/visualize.css",
  "visualize-plugin/skills/visualize/assets/visualize.html",
  "visualize-plugin/skills/visualize/assets/calendar.js",
  "visualize-plugin/skills/visualize/assets/runtime-manifest.json",
  "visualize-plugin/skills/visualize/scripts/vendor.py",
  "visualize-plugin/skills/visualize/assets/vendor/manifest.json",
  "visualize-plugin/skills/visualize/assets/vendor/floating-ui-core-1.7.3.min.js",
  "visualize-plugin/skills/visualize/assets/vendor/floating-ui-core-1.7.3.min.js.LICENSE",
  "visualize-plugin/skills/visualize/assets/vendor/floating-ui-dom-1.7.4.min.js",
  "visualize-plugin/skills/visualize/assets/vendor/floating-ui-dom-1.7.4.min.js.LICENSE",
  "visualize-plugin/skills/visualize/assets/vendor/lucide-1.17.0.js",
  "visualize-plugin/skills/visualize/assets/vendor/lucide-1.17.0.js.LICENSE",
  "visualize-plugin/skills/visualize/assets/vendor/d3-7.9.0.min.js",
  "visualize-plugin/skills/visualize/assets/vendor/d3-7.9.0.min.js.LICENSE",
  "visualize-plugin/skills/visualize/assets/standalone-host-bridge.js",
  "visualize-plugin/skills/visualize/assets/standalone-shell.js",
  "visualize-plugin/skills/visualize/widgets/calendar.md",
  "visualize-plugin/skills/visualize/examples/calendar.html",
  "browser-use-plugin/docs/api.json",
  "browser-use-plugin/docs/documents.json",
  "browser-use-plugin/docs/overview.md",
  // 远端缓存若缺少 recording 正文，documents.json 仍会错误宣告该 lookup 可用。
  "browser-use-plugin/docs/recording.md",
  "browser-use-plugin/docs/workflow.md",
  "browser-use-plugin/scripts/browser-client.mjs",
  "browser-use-plugin/skills/control-browser/SKILL.md",
  "browser-use-plugin/skills/web-gui-tester/SKILL.md",
  // 修复原因：仅校验 manifest 无法发现文档插件缺少技能正文。
  // 文档插件 0.2.0 起带查看面板，远端还必须有 office-runtime 构建出的 server 与面板资源；
  // 0.2.2/0.2.3 起随包分发 LibreOffice 统一启动器与隔离 profile，缺任一项远端转换都会静默失效。
  "image-search-plugin/.mcp.json",
  // 站点部署：远端同样需要整套脚本、模板与命令，否则远端会话里命令找不到实现。
  "quin-site-plugin/skills/site-deploy/SKILL.md",
  "quin-site-plugin/skills/site-deploy/scripts/quin-site.mjs",
  "quin-site-plugin/skills/site-deploy/scripts/stage.mjs",
  "quin-site-plugin/skills/site-deploy/scripts/errors.mjs",
  "quin-site-plugin/skills/site-deploy/templates/node.sh",
  "quin-site-plugin/skills/site-deploy/templates/python.sh",
  "quin-site-plugin/skills/site-deploy/templates/static.sh",
  "quin-site-plugin/skills/site-deploy/templates/static-server.mjs",
  "quin-site-plugin/commands/site-deploy.md",
  "quin-site-plugin/commands/site-status.md",
  "quin-site-plugin/commands/site-logs.md",
  "quin-site-plugin/commands/site-offline.md",
  "quin-site-plugin/commands/site-online.md",
  "quin-site-plugin/commands/site-analytics.md",
  "quin-site-plugin/commands/site-badge.md",
  "quin-site-plugin/commands/site-usage.md",
  // 设计插件：技能入口与脚本同样需要在远端缓存里齐全。
  "design-plugin/skills/design/SKILL.md",
  "design-plugin/skills/design/scripts/audit.mjs",
  "design-plugin/skills/design/scripts/audit-page.js",
  "design-plugin/skills/design/scripts/design-lint.mjs",
  "design-plugin/skills/design/scripts/build-catalog.mjs",
  "design-plugin/skills/design/scripts/design-tokens.mjs",
  "design-plugin/skills/design/scripts/frontmatter.mjs",
  "design-plugin/skills/design/scripts/import-design-system.mjs",
  "design-plugin/skills/design/scripts/adapt-canvas.mjs",
  "design-plugin/skills/design/references/catalog.md",
  "documents-plugin/skills/docx/SKILL.md",
  "documents-plugin/skills/docx-viewer/SKILL.md",
  "documents-plugin/scripts/quin_libreoffice.py",
  "documents-plugin/scripts/libreoffice-profile/user/registrymodifications.xcu",
  "documents-plugin/scripts/libreoffice-profile/user/basic/script.xlc",
  "documents-plugin/scripts/libreoffice-profile/user/basic/dialog.xlc",
  "documents-plugin/scripts/libreoffice-profile/user/basic/Standard/script.xlb",
  "documents-plugin/scripts/libreoffice-profile/user/basic/Standard/dialog.xlb",
  "documents-plugin/scripts/libreoffice-profile/user/basic/Standard/Quin.xba",
  "documents-plugin/dist/server.mjs",
  "documents-plugin/dist/ui/assets.json",
  "documents-plugin/dist/ui/panel.html",
  "pdf-plugin/skills/pdf/SKILL.md",
  "pdf-plugin/skills/pdf-viewer/SKILL.md",
  "pdf-plugin/scripts/quin_libreoffice.py",
  "pdf-plugin/scripts/libreoffice-profile/user/registrymodifications.xcu",
  "pdf-plugin/scripts/libreoffice-profile/user/basic/script.xlc",
  "pdf-plugin/scripts/libreoffice-profile/user/basic/dialog.xlc",
  "pdf-plugin/scripts/libreoffice-profile/user/basic/Standard/script.xlb",
  "pdf-plugin/scripts/libreoffice-profile/user/basic/Standard/dialog.xlb",
  "pdf-plugin/scripts/libreoffice-profile/user/basic/Standard/Quin.xba",
  "pdf-plugin/dist/server.mjs",
  "pdf-plugin/dist/ui/assets.json",
  "pdf-plugin/dist/ui/panel.html",
  "presentations-plugin/skills/pptx/SKILL.md",
  "presentations-plugin/skills/pptx-viewer/SKILL.md",
  "presentations-plugin/scripts/quin_libreoffice.py",
  "presentations-plugin/scripts/libreoffice-profile/user/registrymodifications.xcu",
  "presentations-plugin/scripts/libreoffice-profile/user/basic/script.xlc",
  "presentations-plugin/scripts/libreoffice-profile/user/basic/dialog.xlc",
  "presentations-plugin/scripts/libreoffice-profile/user/basic/Standard/script.xlb",
  "presentations-plugin/scripts/libreoffice-profile/user/basic/Standard/dialog.xlb",
  "presentations-plugin/scripts/libreoffice-profile/user/basic/Standard/Quin.xba",
  "presentations-plugin/dist/server.mjs",
  "presentations-plugin/dist/ui/assets.json",
  "presentations-plugin/dist/ui/panel.html",
  "spreadsheets-plugin/skills/xlsx/SKILL.md",
  "spreadsheets-plugin/skills/xlsx-viewer/SKILL.md",
  "spreadsheets-plugin/scripts/quin_libreoffice.py",
  "spreadsheets-plugin/scripts/libreoffice-profile/user/registrymodifications.xcu",
  "spreadsheets-plugin/scripts/libreoffice-profile/user/basic/script.xlc",
  "spreadsheets-plugin/scripts/libreoffice-profile/user/basic/dialog.xlc",
  "spreadsheets-plugin/scripts/libreoffice-profile/user/basic/Standard/script.xlb",
  "spreadsheets-plugin/scripts/libreoffice-profile/user/basic/Standard/dialog.xlb",
  "spreadsheets-plugin/scripts/libreoffice-profile/user/basic/Standard/Quin.xba",
  "spreadsheets-plugin/dist/server.mjs",
  "spreadsheets-plugin/dist/ui/assets.json",
  "spreadsheets-plugin/dist/ui/panel.html",
  "quin-cua-plugin/docs/computer-use.md",
  "quin-cua-plugin/scripts/computer-use-client.mjs",
  "quin-cua-plugin/skills/computer-use/SKILL.md",
] as const;

export function buildRemoteAgentOfficialPluginDir(
  remoteProviderDir: string,
): string {
  return posix.join(
    remoteProviderDir,
    REMOTE_AGENT_OFFICIAL_PLUGIN_DIR_NAME,
  );
}

export function buildRemoteAgentOfficialPluginSourceRelativePath(params: {
  runtimeResourceDir: string;
  platformArch: string;
}): string {
  return posix.join(
    params.runtimeResourceDir,
    params.platformArch,
    REMOTE_AGENT_OFFICIAL_PLUGIN_DIR_NAME,
  );
}

export function buildRemoteAgentOfficialPluginRequiredPaths(
  remoteProviderDir: string,
): string[] {
  const remoteOfficialPluginDir =
    buildRemoteAgentOfficialPluginDir(remoteProviderDir);
  return REMOTE_AGENT_OFFICIAL_PLUGIN_REQUIRED_RELATIVE_PATHS.map(
    (relativePath) => posix.join(remoteOfficialPluginDir, relativePath),
  );
}
