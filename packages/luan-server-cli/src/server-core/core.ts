import {
  createLocalServices,
  disposeServiceResourcesAndWait,
  materializeLuanBuiltinProviderConfig,
  getAppConfigDir,
  LUAN_BUILTIN_PROVIDER_CONFIG_FILE_ENV,
  createTopicResourcePeers,
} from "@luan/services/node";
import { join } from "node:path";
import { ILuanAgentService } from "@luan/services";
import { TRUSTED_PROXIES_ENV, TRUSTED_PROXY_HOPS_ENV, parseTrustedProxyConfig } from "@luan/services";
import { TLS_CERTIFICATE_ENV, TLS_PRIVATE_KEY_ENV, resolveServerTlsConfig } from "./tls.js";
import {
  AUDIT_LOG_DIRECTORY_NAME,
  ACCOUNTS_DATABASE_FILE_NAME,
  createAccountAuthService,
  createAccountsStore,
  createFileAuditLog,
  createServiceLogger,
} from "@luan/services/node";
import { LUAN_VERSION } from "@luan/shared";
import { createCoreHttpServer, isLoopbackHost } from "./http.js";
import {
  INITIAL_ADMIN_PASSWORD_FILE_NAME,
  resolveServerAdminCredential,
  writeOwnerOnlySecretFile,
  type ServerAdminCredential,
} from "./adminCredential.js";
import { createAuthAuditRecorder } from "./authAudit.js";
import { createShareAuditRecorder } from "./shareAudit.js";
import { createTeamAuditRecorder } from "./teamAudit.js";
import { createScimAuditRecorder } from "./scimAudit.js";
import { resolveScimCredential, SCIM_TOKEN_ENV } from "./scimToken.js";
import { createScimService } from "@luan/services/scim";
import { createOidcMetadataCache, resolveOidcConfig } from "@luan/services/sso";
import { createSsoAuditRecorder } from "./ssoAudit.js";
import { fetchOidcJson } from "./ssoRoutes.js";
import { installParentDisconnectHandler } from "./parentDisconnect.js";
import { resolveCoreServerId } from "./serverIdentity.js";
import { createTaskActivityTracker } from "./taskActivityTracker.js";
import { ISettingService } from "@luan/services";
import { IUsageStatsService } from "@luan/services";
import {
  budgetToEntitlementBudget,
  sumUsageMicroUnits,
  usageRangeForBudget,
} from "./entitlementUsage.js";

declare const __LUAN_BUILTIN_PROVIDER_CONFIG_JSON__: string | undefined;

const log = createServiceLogger("server-core");

/**
 * 监听端口（FR-4.11）。
 *
 * 默认随机端口是给本机桌面/Web 用的（消费方通过 ready 消息拿端口）；容器与 k8s 必须能**固定**
 * 端口，否则没法发布映射、也没法写探针。非法值一律让启动失败——一个写错的端口静默回落成随机端口，
 * 表现是「映射了却没服务」，排查成本远高于当场报错。
 */
export const SERVER_PORT_ENV = "LUAN_SERVER_PORT";

export function resolveServerPort(env: NodeJS.ProcessEnv = process.env): number | undefined {
  const raw = env[SERVER_PORT_ENV]?.trim();
  if (!raw) return undefined;
  // 只接受十进制整数文本：`1e3` / `0x10` / `8.5` 都能通过 `Number()`，但它们是笔误的信号，
  // 而「端口静默变成别的值」比启动失败难查得多。
  const parsed = /^\d+$/u.test(raw) ? Number(raw) : Number.NaN;
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65_535) {
    throw new Error(
      `Invalid ${SERVER_PORT_ENV}: ${raw}. Expected an integer between 1 and 65535.`,
    );
  }
  return parsed;
}

export async function runServerCore(generation: number): Promise<void> {
  let shutdown: ((reason: string) => Promise<void>) | undefined;
  let parentDisconnected = false;
  let disposeParentDisconnectHandler = (): void => undefined;
  disposeParentDisconnectHandler = installParentDisconnectHandler(() => {
    if (shutdown) void shutdown("parent-disconnected");
    else parentDisconnected = true;
  });
  const topicResourcePeers = createTopicResourcePeers();
  const explicitLuanBuiltinProviderConfigFilePath =
    process.env[LUAN_BUILTIN_PROVIDER_CONFIG_FILE_ENV]?.trim();
  const luanBuiltinProviderConfigFilePath = explicitLuanBuiltinProviderConfigFilePath
    ? explicitLuanBuiltinProviderConfigFilePath
    : typeof __LUAN_BUILTIN_PROVIDER_CONFIG_JSON__ === "string"
      ? await materializeLuanBuiltinProviderConfig({
          environmentConfigRoot: getAppConfigDir(),
          content: __LUAN_BUILTIN_PROVIDER_CONFIG_JSON__,
        })
      : undefined;
  if (!luanBuiltinProviderConfigFilePath) {
    throw new Error(
      `当前构建未嵌入 Luan Built-in Provider Config，且未设置 ${LUAN_BUILTIN_PROVIDER_CONFIG_FILE_ENV}`,
    );
  }
  // FR-4.7：审计日志在 Core 启动时就绪，与是否开启鉴权无关——
  // 后续 destructive 工具、沙箱拒绝等生产者同样写进这份日志。
  // 必须在 createLocalServices 之前建好：旧数据导入（PRD 3.8）的生产者要经
  // createLocalServices 的 auditLog 注入进去。
  const auditLog = createFileAuditLog({
    directory: join(getAppConfigDir(), AUDIT_LOG_DIRECTORY_NAME),
  });
  const services = createLocalServices({
    luanBuiltinProviderConfigFilePath,
    serviceAuthorityMode: "standalone-server",
    auditLog,
    topicResourceRelayChannel: (request) => topicResourcePeers.getChannel(request),
  });
  const taskActivityTracker = createTaskActivityTracker(services.getOptional(ILuanAgentService));
  // FR-4.5：信任反代是**声明式**的——不声明就完全不看转发头（限流键退化为对端地址，
  // 反代场景下会变成全局限流）。解析失败必须让启动失败：一个写错的 CIDR 静默跳过，
  // 表现会是「照文档配了却不生效」且日志无痕。
  const trustedProxy = parseTrustedProxyConfig({
    trustedHops: process.env[TRUSTED_PROXY_HOPS_ENV],
    trustedProxies: process.env[TRUSTED_PROXIES_ENV],
  });
  if (trustedProxy) {
    log.info(
      undefined,
      "Trusting forwarded headers from: " +
        `${trustedProxy.trustedProxies?.join(", ") ?? ""}` +
        `${trustedProxy.trustedHops ? `${trustedProxy.trustedProxies?.length ? " + " : ""}${trustedProxy.trustedHops} hop(s)` : ""}`,
    );
  }
  // FR-4.1：绑定非回环地址时必须能拿出凭据。只在需要时才解析/生成，
  // 纯本机场景不会因此凭空多出一个文件。
  const requestedHost = process.env["LUAN_SERVER_HOST"]?.trim();
  // FR-4.11：固定端口同样只在显式声明时才生效；非法值在监听之前就抛错。
  const requestedPort = resolveServerPort(process.env);
  const adminCredential: ServerAdminCredential | undefined = requestedHost
    ? await resolveServerAdminCredential({ configDir: getAppConfigDir() })
    : undefined;
  if (adminCredential?.generatedTokenFilePath) {
    // 只提示「去哪拿」，绝不把凭据本身写进日志（AGENTS.md）。
    log.warn(
      "Generated a server admin credential for non-loopback listening. " +
        `Read it once from ${adminCredential.generatedTokenFilePath} and delete that file afterwards; ` +
        `only its sha256 is kept in ${adminCredential.credentialFilePath}.`,
    );
  }
  // FR-4.7：审计日志已在 createLocalServices 之前建好（见上方注释），这里只接鉴权记录器。
  const authAudit = createAuthAuditRecorder(auditLog);
  // FR-4.8 的分享是审计的第二个生产者：只记写侧成功与拒绝（口径见 shareAudit.ts）。
  const shareAudit = createShareAuditRecorder(auditLog);
  // FR-4.3/4.4 的团队与成员变更是第三个生产者（口径见 teamAudit.ts）。
  const teamAudit = createTeamAuditRecorder(auditLog);
  // FR-9.9：SCIM 是第四个生产者。它改的是账号本身，所以与团队变更同为 `member_change`，
  // 但主体固定为 `scim-directory`——审计要能回答"这是目录推来的，不是某个人点的"。
  const scimAudit = createScimAuditRecorder(auditLog);
  // FR-9.9：SCIM 用**独立**凭据（理由见 scimToken.ts）。未配置 = 未启用，
  // 相关的整组端点会回答 503（见 scimRoutes.ts），不会退化成"不校验"。
  // 长度不合规时这里直接抛：启动失败比"以为配好了"更容易查。
  const scimCredential = resolveScimCredential(process.env);
  // FR-9.8：SSO 未配置 = 未启用（`/status` 回 enabled:false）。半配置同样在这里抛错。
  const oidcConfig = resolveOidcConfig(process.env);
  const ssoAudit = createSsoAuditRecorder(auditLog);
  // 元数据缓存（发现文档 + JWKS）是整个进程共享的：它存在的主要目的就是**别每次登录都去拉**。
  const oidcMetadata = oidcConfig
    ? createOidcMetadataCache({
        fetch: fetchOidcJson,
        issuer: oidcConfig.issuer,
        onDiagnostic: (event) =>
          event.level === "warn"
            ? log.warn(undefined, event.message)
            : log.info(undefined, event.message),
      })
    : undefined;
  // FR-4.2：账号体系与共享凭据并存。共享凭据是**服务器级破窗凭据**，账号是用户身份，
  // 两者任一满足即可通过闸门（见 authRoutes.ts 的说明）。
  const accountsStore = createAccountsStore({
    path: join(getAppConfigDir(), ACCOUNTS_DATABASE_FILE_NAME),
  });
  const accountAuth = createAccountAuthService({
    appendAudit: (event) => auditLog.append(event),
    store: accountsStore,
  });
  const initialAdmin = await accountAuth.ensureInitialAdmin();
  if (initialAdmin.created) {
    // 与 FR-4.1 的共享凭据同一处置：明文只落一次盘（0600），日志只提示路径。
    const initialAdminPasswordPath = await writeOwnerOnlySecretFile(
      getAppConfigDir(),
      INITIAL_ADMIN_PASSWORD_FILE_NAME,
      initialAdmin.password,
    );
    log.warn(
      "Created the initial administrator account. " +
        `Read its one-time password from ${initialAdminPasswordPath} and delete that file afterwards.`,
    );
  }
  // FR-4.5：TLS 在监听之前解析——半配置（只给证书或只给私钥）会让启动直接失败，
  // 因为静默忽略会让人以为已经加密，实际仍在明文传输。
  const tls = await resolveServerTlsConfig(process.env);
  if (requestedHost && !isLoopbackHost(requestedHost) && !tls) {
    // 只告警不阻断：反代终止 TLS 是合法部署，强制 TLS 会让它起不来。
    // 但这种部署必须能被运维看见，否则「以为加密了」会一直没人纠正。
    log.warn(
      `Listening on ${requestedHost} without TLS. ` +
        `Configure ${TLS_CERTIFICATE_ENV} / ${TLS_PRIVATE_KEY_ENV}, ` +
        "or terminate TLS at a reverse proxy and declare it via " +
        `${TRUSTED_PROXIES_ENV}.`,
    );
  } else if (tls) {
    log.info(undefined, `TLS enabled with certificate ${tls.certificatePath}`);
  }

  const http = await createCoreHttpServer(services, {
    serverId: await resolveCoreServerId(),
    topicResourcePeers,
    ...(requestedHost ? { host: requestedHost } : {}),
    ...(requestedPort === undefined ? {} : { port: requestedPort }),
    ...(adminCredential ? { adminCredential } : {}),
    ...(trustedProxy ? { trustedProxy } : {}),
    ...(tls ? { tls } : {}),
    accountAuth,
    // FR-4.4：资源级授权需要角色判定；与 accountAuth 一起提供才会生效。
    teamRepository: accountsStore.teams,
    onAuthEvent: authAudit.record,
    onShareEvent: shareAudit.record,
    onTeamEvent: teamAudit.record,
    // FR-9.9 / FR-9.8：两组外部身份源端点。各自的缺项都表现为"整组拒绝"（503 / enabled:false），
    // 不是"半可用"——半可用的身份端点是最难查的一类故障。
    providers: {
      scim: {
        audit: { record: scimAudit.record },
        ...(scimCredential
          ? { credential: scimCredential, service: createScimService({ accounts: accountsStore }) }
          : {}),
      },
      ...(oidcConfig && oidcMetadata
        ? {
            sso: {
              audit: { record: ssoAudit.record },
              config: oidcConfig,
              fetch: fetchOidcJson,
              metadata: oidcMetadata,
            },
          }
        : {}),
    },
    // FR-9.10：导出入口读的就是这一份存储（只读，不另起实例）。
    auditLog,
    // FR-4.15 × FR-10.5/10.6：权益端点的两个读取端口。
    // 预算读设置里的 `usageBudget`（月档优先），已用金额读成本账本快照——
    // 口径换算（元 → 微单位、按档位选范围、未知当 null）都在 `entitlementUsage.ts` 里，
    // 由该模块的用例钉住；这里只做装配。
    readEntitlementBudget: async () => {
      const settings = await services.get(ISettingService).get();
      return budgetToEntitlementBudget(settings.usageBudget);
    },
    readEntitlementUsedMicroUnits: async () => {
      const settings = await services.get(ISettingService).get();
      const range = usageRangeForBudget(settings.usageBudget);
      const snapshot = await services
        .get(IUsageStatsService)
        .getAppUsageSnapshot({ range, timeZone: "UTC" });
      return sumUsageMicroUnits(snapshot);
    },
  });
  // 启用状态要能一眼看见（也只在日志里说"启用/未启用"，**凭据本身永不进日志**）。
  if (scimCredential) {
    log.info(undefined, `SCIM enabled at /scim/v2 (credential from ${SCIM_TOKEN_ENV})`);
  } else {
    log.info(undefined, `SCIM disabled (set ${SCIM_TOKEN_ENV} to enable user provisioning)`);
  }
  // 只报启用状态与 issuer（issuer 不是秘密，运维要用它核对配置）；客户端密钥永不进日志。
  if (oidcConfig) log.info(undefined, `SSO enabled via ${oidcConfig.issuer}`);
  else log.info(undefined, "SSO disabled (set LUAN_OIDC_ISSUER / LUAN_OIDC_CLIENT_ID to enable)");
  const send = (message: unknown): Promise<void> => {
    if (typeof process.send !== "function" || process.connected === false) return Promise.resolve();
    return new Promise((resolve) => {
      try {
        process.send?.(message, () => resolve());
      } catch {
        // 父进程断连后的最后一条生命周期消息不应阻塞资源释放。
        resolve();
      }
    });
  };
  // ready.version 的语义是 Core 版本；不能误发 Node runtime 版本常量
  // （22.16.0），否则消费方读取会拿到错误值。
  await send({
    type: "ready",
    host: http.host,
    port: http.port,
    version: LUAN_VERSION,
    generation,
  });
  let shutdownStarted = false;
  let lastRunningTaskCount = taskActivityTracker.readRunningTaskCount();
  const activitySubscription = taskActivityTracker.onDidChangeRunningTaskCount(
    (runningTaskCount) => {
      lastRunningTaskCount = runningTaskCount;
      void send({ type: "task-activity", runningTaskCount });
    },
  );
  let heartbeatInFlight: Promise<void> | undefined;
  const heartbeat = setInterval(() => {
    if (heartbeatInFlight) return;
    heartbeatInFlight = Promise.resolve(taskActivityTracker.readRunningTaskCount())
      .then((runningTaskCount) => {
        if (runningTaskCount !== lastRunningTaskCount) {
          lastRunningTaskCount = runningTaskCount;
          void send({ type: "task-activity", runningTaskCount });
        }
        void send({ type: "heartbeat", at: Date.now(), runningTaskCount });
      })
      .catch(() => {
        void send({ type: "heartbeat", at: Date.now(), runningTaskCount: lastRunningTaskCount });
      })
      .finally(() => {
        heartbeatInFlight = undefined;
      });
  }, 10_000);
  shutdown = async (reason: string): Promise<void> => {
    if (shutdownStarted) return;
    shutdownStarted = true;
    disposeParentDisconnectHandler();
    clearInterval(heartbeat);
    activitySubscription.dispose();
    taskActivityTracker.dispose();
    await http.close().catch(() => undefined);
    // 审计写入是异步的；不等它落盘就退出会丢掉最后几条事件——
    // 而最后几条往往正是「服务为什么关掉」最需要留下的记录。
    await authAudit.flush().catch(() => undefined);
    await shareAudit.flush().catch(() => undefined);
    await teamAudit.flush().catch(() => undefined);
    await scimAudit.flush().catch(() => undefined);
    await ssoAudit.flush().catch(() => undefined);
    await disposeServiceResourcesAndWait(services).catch(() => undefined);
    await send({ type: "shutdown-ack" });
    await send({ type: "exit", reason });
    try {
      process.disconnect?.();
    } catch {
      // 父进程已断连时 disconnect 可能报告 IPC_CHANNEL_CLOSED；不影响资源已释放后的退出。
    }
    // 仅设置 exitCode 无法关闭 Agent/SQLite 等仍持有的事件循环；Supervisor 的有界停止
    // 会因此等待到超时。资源释放完成后显式退出，确保 stop/restart/uninstall 真正收口。
    process.exit(0);
  };
  if (parentDisconnected) void shutdown("parent-disconnected");
  process.on("message", (message: unknown) => {
    if (
      typeof message === "object" &&
      message !== null &&
      "command" in message &&
      message.command === "shutdown"
    ) {
      void shutdown("requested");
    }
  });
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));
}
