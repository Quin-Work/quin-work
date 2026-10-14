import { readFile } from "node:fs/promises";
import { rootCertificates } from "node:tls";
import { Agent, ProxyAgent, fetch as undiciFetch, type Dispatcher } from "undici";
import {
  OfflineBlockedError,
  createNetworkPolicy,
  describeNetworkHost,
  getNetworkActivityLog,
  parseNetworkAllowlist,
  parseOfflineFlag,
  type HostApiNetworkPolicyOptions,
  type NetworkActivityReason,
  type NetworkPolicy,
} from "@luan/shared";

/**
 * 同一份出网策略只建一次：它无状态，但每请求重建会让 allowlist 的规范化反复发生。
 *
 * 键是**每次解析出来的 options 对象**（transport 只解析一次并复用），所以这里的缓存
 * 等价于"一次设置读取对应一个策略"——设置变了会得到新对象，也就得到新策略。
 */
const policyCache = new WeakMap<object, NetworkPolicy>();

function offlinePolicy(options: HostApiNetworkPolicyOptions): NetworkPolicy {
  const cached = policyCache.get(options);
  if (cached) return cached;
  const created = createNetworkPolicy({
    ...(options.networkAllowlist === undefined ? {} : { allowlist: options.networkAllowlist }),
    offline: options.offline === true,
  });
  policyCache.set(options, created);
  return created;
}

export interface HostApiNetworkOptions extends HostApiNetworkPolicyOptions {
  httpProxy?: string;
  noProxy?: string;
  caCertPath?: string;
}

/** 设置页里与出网策略相关的字段（只取需要的两个，避免把整个设置类型拖进来）。 */
export interface HostNetworkPolicySettings {
  networkAllowlist?: string | undefined;
  offlineMode?: boolean | undefined;
}

/**
 * 设置与环境合成出网策略（FR-3.5）。
 *
 * 语义：**任一来源打开就是打开**（用户设置或运维 env），白名单取并集。
 * 之所以不是"设置优先、env 兜底"：env 是运维在部署层面的硬开关（例如把实例放进隔离网），
 * 设置页的一次点击不该把它关掉——那会让"我明明配了离线"变成假象。
 */
export function resolveHostNetworkPolicyOptions(
  settings: HostNetworkPolicySettings | undefined,
  env: Record<string, string | undefined> = process.env,
): HostApiNetworkPolicyOptions {
  const offline = settings?.offlineMode === true || parseOfflineFlag(env["LUAN_OFFLINE"]);
  const allowlist = [
    ...parseNetworkAllowlist(settings?.networkAllowlist),
    ...parseNetworkAllowlist(env["LUAN_NETWORK_ALLOWLIST"]),
  ];
  return { ...(allowlist.length > 0 ? { networkAllowlist: allowlist } : {}), offline };
}

export interface HostApiNetworkTransport {
  fetch: typeof fetch;
  dispose(): void;
  disposeAndWait(): Promise<void>;
}

type HostProxyRoute =
  | { kind: "direct"; noProxyMatched?: boolean }
  | { kind: "proxy"; proxyUrl: string }
  | { kind: "invalid"; reason: string };

export function mergeHostApiCaCertificates(
  customCa: string,
  defaultCa: readonly string[] = rootCertificates,
): string[] {
  // Node 的 tls.ca 会替换而不是追加默认根证书。只传企业代理 CA 会让未被
  // 中间人重签的公网证书失去信任链，因此必须同时保留 Node 默认根证书。
  return [...defaultCa, customCa];
}

function normalizeProxyUrl(value: string): string | undefined {
  const candidate = /^\w[\w+.-]*:\/\//.test(value) ? value : `http://${value}`;
  try {
    const url = new URL(candidate);
    if (!url.hostname || !["http:", "https:"].includes(url.protocol)) {
      return undefined;
    }
    return url.href;
  } catch {
    return undefined;
  }
}

function matchesNoProxy(url: URL, value: string | undefined): boolean {
  const host = url.hostname.toLowerCase();
  const port = url.port || (url.protocol === "https:" ? "443" : "80");
  return (value ?? "").split(/[\s,]+/).some((rawRule) => {
    const rule = rawRule.trim().toLowerCase();
    if (!rule) return false;
    if (rule === "*") return true;

    const ruleWithoutScheme = rule.replace(/^[a-z][a-z\d+.-]*:\/\//, "");
    const [ruleHost = "", rulePort] = ruleWithoutScheme.split(":");
    const normalizedHost = ruleHost.replace(/^\*\.?/, "").replace(/^\./, "");
    if (!normalizedHost) return false;
    const hostMatches = host === normalizedHost || host.endsWith(`.${normalizedHost}`);
    return hostMatches && (!rulePort || rulePort === port);
  });
}

export function resolveHostProxyForUrl(
  requestUrl: string | URL,
  options: HostApiNetworkOptions,
): HostProxyRoute {
  let url: URL;
  try {
    url = typeof requestUrl === "string" ? new URL(requestUrl) : requestUrl;
  } catch {
    return { kind: "direct" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { kind: "direct" };
  }
  if (matchesNoProxy(url, options.noProxy)) {
    return { kind: "direct", noProxyMatched: true };
  }
  const configuredProxy = options.httpProxy?.trim();
  if (!configuredProxy) {
    return { kind: "direct" };
  }
  const proxyUrl = normalizeProxyUrl(configuredProxy);
  return proxyUrl
    ? { kind: "proxy", proxyUrl }
    : { kind: "invalid", reason: "Configured Host proxy URL is invalid" };
}

interface HostApiNetworkTransportDependencies {
  createDispatcher?: typeof createDispatcher;
  fetchWithDispatcher?: (
    input: string,
    init: Omit<RequestInit, "dispatcher"> & { dispatcher: Dispatcher },
  ) => Promise<Response>;
}

export function createHostApiNetworkTransport(
  resolveOptions: () => Promise<HostApiNetworkOptions>,
  dependencies: HostApiNetworkTransportDependencies = {},
): HostApiNetworkTransport {
  // Host 是独立 Node 进程，Electron Session.setProxy 不会影响它的 globalThis.fetch；
  // 在 NodeApiClient 出口按请求注入 dispatcher，避免把 telemetry 等其它裸 fetch 全局改道。
  let optionsPromise: Promise<HostApiNetworkOptions> | undefined;
  const dispatcherPromises = new Map<string, Promise<Dispatcher>>();
  let disposed = false;
  let generation = 0;
  let pendingDispatcherCreations = 0;
  let resolveDispatcherCreations: (() => void) | undefined;
  let dispatcherCreationsDone: Promise<void> | undefined;
  const lateDisposePromises: Promise<void>[] = [];
  let disposePromise: Promise<void> | undefined;
  let disposeMode: "close" | "destroy" | undefined;
  const dispatcherFactory = dependencies.createDispatcher ?? createDispatcher;
  const fetchWithDispatcher =
    dependencies.fetchWithDispatcher ??
    ((input, init) => undiciFetch(input, init as never) as unknown as Promise<Response>);

  const fetch: typeof globalThis.fetch = async (input, init) => {
    if (disposed) {
      throw new Error("Host API network transport has been disposed");
    }
    const requestGeneration = generation;
    if (!optionsPromise) {
      // 设置读取失败只影响当前请求；清掉 rejected promise，避免一次瞬时 IPC/启动竞态
      // 把 Host API 永久锁死，同时仍保持失败请求不回退到直连。
      optionsPromise = resolveOptions().catch((error: unknown) => {
        optionsPromise = undefined;
        throw error;
      });
    }
    const options = await optionsPromise;
    if (disposed || generation !== requestGeneration) {
      throw new Error("Host API network transport has been disposed");
    }
    const requestUrl = input instanceof Request ? input.url : String(input);
    const requestMethod = input instanceof Request ? input.method : (init?.method ?? "GET");
    // FR-3.9：出网记录挂在**同一个判定点**上——记录与拦截共用一次判定，
    // 两处各判一次迟早出现"拦了但没记"或反过来（那正是隐私仪表盘最不能出的错）。
    const recordActivity = (allowed: boolean, reason: NetworkActivityReason) => {
      const host = describeNetworkHost(requestUrl);
      // 非 http(s)（file: / data: / luan-artifact:）不出网，不记。
      if (!host) return;
      getNetworkActivityLog().record({
        atMs: Date.now(),
        decision: allowed ? "allowed" : "blocked",
        host,
        method: requestMethod,
        reason,
      });
    };
    // FR-3.5：离线模式在**这里**拦——它是 Host 侧统一的出网点（代理、CA、重试都在这条链上）。
    // 拦在更下游（undici 之前）会漏掉 `route.kind === "direct"` 那条直接走 globalThis.fetch 的分支。
    if (options.offline === true || (options.networkAllowlist?.length ?? 0) > 0) {
      const decision = offlinePolicy(options).decide(requestUrl);
      recordActivity(decision.allowed, decision.reason ?? "unrestricted");
      if (!decision.allowed) {
        throw new OfflineBlockedError(decision.message ?? "Offline mode blocked this request");
      }
    } else {
      // 没有策略约束也是"放行"，同样记一条：仪表盘要能回答"到底发出去过什么"，
      // 只记被拦的请求会给出"一切正常"的错觉。
      recordActivity(true, "unrestricted");
    }
    const route = resolveHostProxyForUrl(requestUrl, options);
    if (route.kind === "invalid") {
      throw new Error(route.reason);
    }
    if (route.kind === "direct" && !options.caCertPath) {
      return globalThis.fetch(input as Parameters<typeof fetch>[0], init);
    }

    const dispatcherKey = `${route.kind}:${route.kind === "proxy" ? route.proxyUrl : "direct"}:${options.caCertPath ?? ""}`;
    let dispatcherPromise = dispatcherPromises.get(dispatcherKey);
    if (!dispatcherPromise) {
      if (disposed) {
        throw new Error("Host API network transport has been disposed");
      }
      const dispatcherGeneration = generation;
      pendingDispatcherCreations += 1;
      dispatcherPromise = dispatcherFactory(route, options.caCertPath);
      dispatcherPromises.set(dispatcherKey, dispatcherPromise);
      void dispatcherPromise
        .then((dispatcher) => {
          if (
            (disposed || generation !== dispatcherGeneration) &&
            dispatcherPromises.get(dispatcherKey) === dispatcherPromise
          ) {
            dispatcherPromises.delete(dispatcherKey);
            const cleanupPromise = Promise.resolve(
              disposeMode === "close" ? dispatcher.close() : dispatcher.destroy(),
            ).catch(() => {});
            lateDisposePromises.push(cleanupPromise);
          }
        })
        .catch(() => {});
      const markDispatcherCreationDone = () => {
        pendingDispatcherCreations -= 1;
        if (pendingDispatcherCreations === 0) {
          resolveDispatcherCreations?.();
          resolveDispatcherCreations = undefined;
        }
      };
      void dispatcherPromise.then(markDispatcherCreationDone, markDispatcherCreationDone);
      dispatcherPromise.catch(() => {
        // 设置/CA 等临时 IO 失败只影响当前请求；清理 rejected dispatcher，避免一次启动竞态
        // 把同一路由永久锁死，同时仍保持失败请求 fail-closed、不回退到直连。
        if (dispatcherPromises.get(dispatcherKey) === dispatcherPromise) {
          dispatcherPromises.delete(dispatcherKey);
        }
      });
    }
    const dispatcher = await dispatcherPromise;
    if (disposed || generation !== requestGeneration) {
      throw new Error("Host API network transport has been disposed");
    }
    return fetchWithDispatcher(
      input as unknown as string,
      {
        ...init,
        dispatcher,
      } as Omit<RequestInit, "dispatcher"> & { dispatcher: Dispatcher },
    );
  };

  const startDispose = (mode: "close" | "destroy"): Promise<void> => {
    if (disposePromise) return disposePromise;
    disposed = true;
    generation += 1;
    disposeMode = mode;
    // dispatcher 不能只被闭包缓存、没有 Host owner：窗口/远端 Host 重建后连接池和
    // keep-alive socket 仍可能存活。释放时对当前单飞 Promise 做快照，确保初始化中的 dispatcher
    // 也会在完成后被收口；同步退出 destroy，等待式退出 close。
    const pendingDispatchers = [...dispatcherPromises.values()];
    dispatcherPromises.clear();
    if (pendingDispatcherCreations > 0) {
      dispatcherCreationsDone = new Promise<void>((resolve) => {
        resolveDispatcherCreations = resolve;
      });
    }
    disposePromise = (async () => {
      await Promise.allSettled(
        pendingDispatchers.map(async (dispatcherPromise) => {
          const dispatcher = await dispatcherPromise;
          if (mode === "close") {
            await dispatcher.close();
          } else {
            await dispatcher.destroy();
          }
        }),
      );
      await dispatcherCreationsDone;
      await Promise.all(lateDisposePromises);
    })();
    return disposePromise;
  };

  return {
    fetch,
    dispose() {
      void startDispose("destroy");
    },
    disposeAndWait() {
      return startDispose("close");
    },
  };
}

async function createDispatcher(
  route: Exclude<HostProxyRoute, { kind: "invalid" }>,
  caCertPath: string | undefined,
): Promise<Dispatcher> {
  const customCa = caCertPath ? await readFile(caCertPath, "utf8") : undefined;
  const ca = customCa ? mergeHostApiCaCertificates(customCa) : undefined;
  if (route.kind === "proxy") {
    return new ProxyAgent({
      uri: route.proxyUrl,
      proxyTls: ca ? { ca } : undefined,
      requestTls: ca ? { ca } : undefined,
    });
  }
  return new Agent({ connect: ca ? { ca } : undefined });
}
