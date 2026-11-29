/**
 * MCP (Model Context Protocol) types for Quin
 * Based on the original Tauri implementation
 */

import type { SettingsDirectoryLocation } from "./settings-source.js";
import type { McpServerFailureKind } from "./quin-protocol/index.js";
import type { WorkspaceMcpTrustReview } from "./workspace-mcp-trust.js";

// CUA official plugin 身份常量（port 自 feat；UI 设置面板 + bootstrap 复用以避免字面量漂移）。
// @brand-check-exempt: 官方市场 id 与 ZCode 插件市场对齐（用户要求），见 contracts 同名常量。
export const QUIN_CUA_OFFICIAL_PLUGIN_ID = "computer-use@zcode-plugins-official";
// CUA server 身份串（port 自 feat mcp.ts）：server key = 模型可见工具前缀段（刻意不带 quin-）；
// namespace name = official plugin 运行时命名空间 plugin:<pluginId>:<serverKey>。
export const QUIN_CUA_OFFICIAL_MCP_NAMESPACE_NAME = "plugin:computer-use:computer-use";
// 插件身份 env key：resolver（adapters/src/plugins/mcp.ts）权威写入 loaded.id，manifest/user env 不可覆盖。
// bootstrap + cli/plugin-host-command.ts 复用此常量识别 official quin-cua plugin server，避免字面量漂移。
export const QUIN_PLUGIN_ID_ENV_KEY = "QUIN_PLUGIN_ID";

export type McpSource =
  | "mcp"
  | "quinagentmcp"
  | "claudeclimcp"
  | "geminiclimcp"
  | "codexclimcp"
  | "opencodemcp";
export type CliMcpSource = Exclude<McpSource, "mcp">;
export type McpScope = "common" | "user" | "workspace";
export type McpFileFormat = "json" | "toml";

// Single MCP server configuration
export interface McpServerConfig {
  type?: string; // Supports stdio, http, sse, streamableHttp, etc.
  url?: string; // HTTP/SSE server URL
  command?: string; // stdio server command
  args?: string[]; // stdio server arguments
  env?: Record<string, string>; // stdio server environment variables
  headers?: Record<string, string>; // HTTP/SSE server request headers
  http_headers?: Record<string, string>; // 兼容旧配置字段，历史 BigModel MCP 配置会把鉴权头写在这里
  oauth?: McpOAuthConfig; // HTTP/SSE OAuth 机器凭据配置
  // Linear specific fields
  apiKey?: string;
  projectId?: string;
  issueType?: string;
  // Figma specific fields
  personalAccessToken?: string;
  fileId?: string;
  nodeId?: string;
  // Sentry specific fields
  organizationName?: string;
  projectName?: string;
  dsn?: string;
  // Context7 specific fields
  apiEndpoint?: string;
  [key: string]: any;
}

/**
 * 设置页行状态。
 *
 * `untrusted` 是明确状态而非「未知」：工作区声明的当前摘要还没有持久授权，
 * 服务端根本不会去连接。它必须与 `unknown`（还等真实探测结果）分开，
 * 否则授权按钮与「待信任」文案没有可靠的落点。
 */
export type McpServerStatus =
  | "connected"
  | "disconnected"
  | "error"
  | "connecting"
  | "unknown"
  | "untrusted";

export interface CliMcpConfig {
  mcpServers: Record<string, McpServerConfig>;
  projects: Record<string, Record<string, McpServerConfig>>;
}

export interface SaveCliMcpToUserDirectoryRequest {
  action: "upsert" | "delete" | "set-enabled";
  source: CliMcpSource;
  name: string;
  config?: McpServerConfig;
  enabled?: boolean;
  projectPath?: string;
  location?: SettingsDirectoryLocation;
}

export interface NativeMcpFileReference {
  format: McpFileFormat;
  filePath: string;
}

export interface NativeMcpServerRecord {
  source: McpSource;
  scope: McpScope;
  name: string;
  config: McpServerConfig;
  enabled?: boolean;
  projectPath?: string;
  location?: SettingsDirectoryLocation;
  file?: NativeMcpFileReference;
}

export interface LoadCliMcpFromUserDirectoryRequest {
  workspacePath?: string;
}

export interface LoadCliMcpFromUserDirectoryResult {
  servers: NativeMcpServerRecord[];
}

export interface MigrateLegacyCommonMcpRequest {
  legacyStorageDir?: string;
}

export interface MigrateLegacyCommonMcpResult {
  servers: Record<string, McpServerConfig>;
  sourcePath?: string;
  /** 旧数据中发现的 MCP 配置总数 */
  totalCount: number;
  /** 成功导入的数量 */
  importedCount: number;
  /** 因已存在而跳过的数量 */
  skippedCount: number;
}

export interface McpConfig {
  mcp: {
    mcpServers: Record<string, McpServerConfig>;
  };
  quinagentmcp: CliMcpConfig;
  claudeclimcp: CliMcpConfig;
  geminiclimcp: CliMcpConfig;
  codexclimcp: CliMcpConfig;
  opencodemcp: CliMcpConfig;
}

export interface QuinMcpServer {
  id: string;
  name: string;
  config: McpServerConfig;
  enabled: boolean;
  changed?: boolean;
  status?: McpServerStatus;
  lastConnected?: Date;
  error?: string;
  failureKind?: McpServerFailureKind;
  serverRequestId?: string;
  toolCount?: number;
  authorization?: {
    type: "oauth_authorization_code";
    authorizationUrl: string;
    startedAt: string;
  };
  source: McpSource;
  projectPath?: string;
  scope: McpScope;
  /**
   * 工作区声明的信任审核视图（仅 `scope === "workspace"` 的行有值）。
   *
   * 由 agent 侧 mcp/list 投影；设置页据此渲染「待信任 / 已信任」与授权按钮，
   * 并把 `declarationDigest` 原样回传给授权方法——摘要变了服务端会拒绝。
   */
  workspaceTrust?: WorkspaceMcpTrustReview;
  location?: SettingsDirectoryLocation;
  file?: NativeMcpFileReference;
}

/**
 * 工作区 MCP 授权请求：UI/服务层向 agent 提交的一次信任决定。
 *
 * `trusted=false` 即撤销（或显式拒绝），`declarationDigest` 必须是审核视图里的
 * 当前摘要；摘要不符会被服务端以 `workspace_mcp_declaration_changed` 拒绝。
 */
export interface WorkspaceMcpTrustDecision {
  workspacePath: string;
  workspaceIdentity?: string;
  serverName: string;
  declarationDigest: string;
  trusted: boolean;
}

export interface McpServerListItem {
  id: string;
  name: string;
  enabled: boolean;
  status: McpServerStatus;
  hasConfig: boolean;
  error?: string;
  toolCount?: number;
  source: McpSource;
  projectPath?: string;
  scope: McpScope;
  file?: NativeMcpFileReference;
}

export interface McpTestResult {
  success: boolean;
  error?: string;
  tools?: Array<{
    name: string;
    description?: string;
    input_schema?: any;
  }>;
  serverInfo?: {
    name: string;
    version: string;
  };
  response_time?: number;
}

export type QuinAgentMcpServer =
  | {
      name: string;
      command: string;
      args: string[];
      env: Array<{ name: string; value: string }>;
      isolation?: "session" | "workspace";
      protocolVersion?: "legacy" | "auto" | "2026-07-28";
      timeoutMs?: number;
    }
  | {
      name: string;
      type: "http" | "sse";
      url: string;
      isolation?: "session" | "workspace";
      protocolVersion?: "legacy" | "auto" | "2026-07-28";
      headers: Array<{ name: string; value: string }>;
      oauth?: McpOAuthConfig;
      timeoutMs?: number;
    };

export interface McpClientCredentialsOAuthConfig {
  type: "client_credentials";
  clientId: string;
  clientSecret: string;
  clientName?: string;
  scope?: string;
}

export interface McpAuthorizationCodeOAuthConfig {
  type: "authorization_code";
  clientId?: string;
  clientSecret?: string;
  clientName?: string;
  redirectPath?: string;
  scope?: string;
}

export type McpOAuthConfig = McpAuthorizationCodeOAuthConfig | McpClientCredentialsOAuthConfig;

export function getMcpServerRequestHeaders(
  config: McpServerConfig,
): Record<string, string> | undefined {
  return config.headers ?? config.http_headers;
}

// quin-cua MCP server 识别的单一事实源。desktop 产品 broker resolver（@quin/services 的
// mcpBrokerInjection）与 CLI bootstrap（apps/quin-cli 的 mcp-config）两条注入入口必须用
// 完全一致的判定；否则同一 MCP 配置在不同入口行为不同，可能漏注入 product broker，让
// Python/uvx 自己持有 macOS TCC 权限（违反 fail-closed 边界）。改这里即同时改两条链路。
function quinCuaArgLeaf(value: string): string {
  // 先去掉结尾的路径分隔符再取叶子：`.../quin-cua/` 直接 split 会得到空串叶子 → 漏判 → fail-open。
  return (
    value
      .replace(/[\\/]+$/, "")
      .split(/[\\/]/)
      .pop() ?? value
  );
}

// 单个候选串是否为 quin-cua 的包规格。PyPI 视 `_`/`-` 等价，故先把下划线归一成短横（quin_cua →
// quin-cua）；覆盖 uv/npm 的 `@version`、pip 的 `==version`、extras `[...]`、git 的 `.git`/`.git@`，
// 以及 `python -m quin_cua.server` 这种点号子模块（`quin-cua.<submodule>`）。fail-closed 边界宁可
// 过判也不漏判；仍不会误判 `quin-cua-proxy`（短横续接，不以 `.`/`@`/`[`/`==` 边界续接）。
function matchesQuinCuaSpec(candidate: string): boolean {
  const c = candidate.replace(/_/g, "-");
  return (
    c === "quin-cua" ||
    c.startsWith("quin-cua[") ||
    c.startsWith("quin-cua@") ||
    c.startsWith("quin-cua==") ||
    // `.` 分支同时覆盖 `quin-cua.git` / `quin-cua.git@v1` 与 `quin-cua.server` 等 python 子模块。
    c.startsWith("quin-cua.")
  );
}

/**
 * MCP server 的 command 是否指向 quin-cua。用与 args 相同的包规格判定（并比对路径叶子），
 * 覆盖 `command: "quin-cua"`、`/opt/bin/quin-cua`，以及把包规格直接当 command 的写法
 * （`quin-cua@1.2.3` 等）。对 fail-closed 边界宁可过判也不漏判。
 */
export function isQuinCuaMcpCommand(command: string): boolean {
  return matchesQuinCuaSpec(command) || matchesQuinCuaSpec(quinCuaArgLeaf(command));
}

/**
 * 单个 arg 是否为 quin-cua 的包规格。覆盖 `quin-cua`、`quin-cua[macos]`、`quin-cua@1.2.3`、
 * `quin-cua==1.2.3`、`quin_cua`，以及 git / 本地路径形态（`.../quin-cua`、`quin-cua.git`、
 * `git+https://.../quin-cua.git@v1`）。同时比对原始值与路径叶子，覆盖 `--from <path>`、`--from <git-url>`。
 */
export function isQuinCuaMcpPackageArg(value: string): boolean {
  return matchesQuinCuaSpec(value) || matchesQuinCuaSpec(quinCuaArgLeaf(value));
}

/** 审核摘要与 Host DTO 共用 Windows 命令归一化，避免批准 cmd /c 后执行 npx 被误拒绝。 */
export function normalizeMcpStdioCommand(command: string, args: string[] = []) {
  const isWin32 =
    (typeof process !== "undefined" && process.platform === "win32") ||
    (typeof navigator !== "undefined" && /win/i.test(navigator.platform));
  const lowerCmd = command.toLowerCase();
  const unwrappedCommand = args[1];
  if (
    isWin32 &&
    (lowerCmd === "cmd" || lowerCmd === "cmd.exe") &&
    args[0] === "/c" &&
    unwrappedCommand
  ) {
    return { command: unwrappedCommand, args: args.slice(2) };
  }
  return { command, args };
}

export function convertToQuinAgentMcpServer(
  name: string,
  config: McpServerConfig,
): QuinAgentMcpServer | null {
  let inferredType = config.type;
  if (!inferredType) {
    if (config.command) inferredType = "stdio";
    else if (config.url) inferredType = "http";
  }

  const isStdio = inferredType === "stdio";
  if (isStdio && config.command) {
    // Windows 上 agent 通常用 shell: true 启动子进程，
    // "cmd /c npx ..." 会被双重包裹成 "cmd.exe /c cmd /c npx ..." 导致连接失败。
    // 这里把 cmd /c 包衣拆掉，直接使用内部命令。
    let command = config.command;
    let args = config.args || [];
    // 自动检测平台：Node.js 用 process.platform，浏览器用 navigator.platform
    const isWin32 =
      (typeof process !== "undefined" && process.platform === "win32") ||
      (typeof navigator !== "undefined" && /win/i.test(navigator.platform));
    if (isWin32) {
      const lowerCmd = command.toLowerCase();
      const unwrappedCommand = args[1];
      if ((lowerCmd === "cmd" || lowerCmd === "cmd.exe") && args[0] === "/c" && unwrappedCommand) {
        // noUncheckedIndexedAccess 下 args[1] 即使经过 length 判断也仍是 string | undefined。
        // 先显式取值并判空，既满足类型收窄，也避免把空命令传给 Quin Agent。
        command = unwrappedCommand;
        args = args.slice(2);
      }
    }
    return {
      name,
      command,
      args,
      env: config.env
        ? Object.entries(config.env).map(([key, value]) => ({
            name: key,
            value,
          }))
        : [],
      // MCP 设置页会把 timeoutMs 写入 config；session/create 走协议 DTO 时
      // 只能透传正整数，否则 strict protocol schema 会把存量非法配置从“忽略”变成“创建失败”。
      ...(isValidMcpTimeoutMs(config.timeoutMs) ? { timeoutMs: config.timeoutMs } : {}),
      ...(isMcpIsolation(config.isolation) ? { isolation: config.isolation } : {}),
      ...(isMcpProtocolVersion(config.protocolVersion)
        ? { protocolVersion: config.protocolVersion }
        : {}),
    };
  } else if (config.url && inferredType) {
    const normalizedType: "http" | "sse" = inferredType === "sse" ? "sse" : "http";
    const headers = getMcpServerRequestHeaders(config);
    return {
      name,
      type: normalizedType,
      url: config.url,
      headers: headers
        ? Object.entries(headers).map(([key, value]) => ({
            name: key,
            value,
          }))
        : [],
      ...(isValidMcpOAuthConfig(config.oauth) ? { oauth: config.oauth } : {}),
      // HTTP/SSE MCP 与 stdio 一样需要保留超时配置，避免 UI 保存后真实 session 丢字段。
      ...(isValidMcpTimeoutMs(config.timeoutMs) ? { timeoutMs: config.timeoutMs } : {}),
      ...(isMcpIsolation(config.isolation) ? { isolation: config.isolation } : {}),
      ...(isMcpProtocolVersion(config.protocolVersion)
        ? { protocolVersion: config.protocolVersion }
        : {}),
    };
  }
  return null;
}

function isValidMcpTimeoutMs(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isMcpIsolation(value: unknown): value is "session" | "workspace" {
  return value === "session" || value === "workspace";
}

function isMcpProtocolVersion(value: unknown): value is "legacy" | "auto" | "2026-07-28" {
  return value === "legacy" || value === "auto" || value === "2026-07-28";
}

function isValidMcpOAuthConfig(value: unknown): value is McpOAuthConfig {
  if (!isRecord(value)) return false;
  if (
    value.type === "client_credentials" &&
    typeof value.clientId === "string" &&
    value.clientId.trim().length > 0 &&
    typeof value.clientSecret === "string" &&
    value.clientSecret.trim().length > 0
  ) {
    return (
      (value.clientName === undefined || typeof value.clientName === "string") &&
      (value.scope === undefined || typeof value.scope === "string")
    );
  }
  if (value.type === "authorization_code") {
    return (
      (value.clientId === undefined || typeof value.clientId === "string") &&
      (value.clientSecret === undefined || typeof value.clientSecret === "string") &&
      (value.clientName === undefined || typeof value.clientName === "string") &&
      (value.redirectPath === undefined || typeof value.redirectPath === "string") &&
      (value.scope === undefined || typeof value.scope === "string")
    );
  }
  return false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
