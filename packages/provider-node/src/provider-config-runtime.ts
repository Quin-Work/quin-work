import {
  ProviderConfigService,
  type ProviderConfigLayerSnapshot,
  type ProviderConfigLayerUpdate,
} from "@luan/provider";
import { NodeLuanBuiltinProviderConfigSource } from "./luan-builtin-provider-config-source.js";
import {
  EndpointScopedLuanBuiltinSource,
  type EndpointScopedLuanBuiltinSourceOptions,
} from "./endpoint-scoped-luan-builtin-source.js";
import {
  LuanBuiltinRemoteSynchronizer,
  type LuanBuiltinRemoteSynchronizerOptions,
  type LuanBuiltinRefreshResult,
} from "./luan-builtin-remote-synchronizer.js";
import {
  NodePersonalProviderConfigRepository,
  type PersonalProviderConfigRecoveryEvent,
} from "./personal-provider-config-repository.js";

export interface NodeProviderConfigRuntimeOptions {
  readonly luanBuiltinFilePath: string;
  readonly luanBuiltinActiveFilePath?: string;
  readonly luanBuiltinRemote?: Omit<LuanBuiltinRemoteSynchronizerOptions, "source">;
  readonly luanBuiltinEnvironment?: Omit<EndpointScopedLuanBuiltinSourceOptions, "bundledFilePath">;
  readonly onLuanBuiltinRefreshError?: (error: unknown) => void;
  readonly onPersonalConfigRecovery?: (event: PersonalProviderConfigRecoveryEvent) => void;
  readonly onPersonalConfigPollingError?: (error: unknown) => void;
  readonly personalFilePath: string;
  readonly personalPollingIntervalMs?: number | false;
  readonly importLegacy?: (
    luanBuiltin: ProviderConfigLayerSnapshot,
  ) => Promise<ProviderConfigLayerUpdate | null>;
  readonly watch?: boolean;
}

/** 组装一个 Node.js 进程内共享的 Luan Built-in/Personal Config 运行边界。 */
export class NodeProviderConfigRuntime {
  readonly configService: ProviderConfigService;
  readonly #luanBuiltinSource:
    | NodeLuanBuiltinProviderConfigSource
    | EndpointScopedLuanBuiltinSource;
  readonly #personalRepository: NodePersonalProviderConfigRepository;
  readonly #remoteSynchronizer?: LuanBuiltinRemoteSynchronizer;
  readonly #onRemoteRefreshError?: (error: unknown) => void;
  #startPromise: Promise<void> | null = null;
  #disposed = false;
  readonly #checkListeners = new Set<() => Promise<void>>();
  #checkTimer: ReturnType<typeof setInterval> | null = null;
  #checkInFlight: Promise<void> | null = null;

  constructor(options: NodeProviderConfigRuntimeOptions) {
    this.#luanBuiltinSource = options.luanBuiltinEnvironment
      ? new EndpointScopedLuanBuiltinSource({
          bundledFilePath: options.luanBuiltinFilePath,
          ...options.luanBuiltinEnvironment,
        })
      : new NodeLuanBuiltinProviderConfigSource({
          bundledFilePath: options.luanBuiltinFilePath,
          activeFilePath: options.luanBuiltinActiveFilePath,
          watch: options.watch,
        });
    this.#remoteSynchronizer =
      options.luanBuiltinRemote &&
      this.#luanBuiltinSource instanceof NodeLuanBuiltinProviderConfigSource
        ? new LuanBuiltinRemoteSynchronizer({
            source: this.#luanBuiltinSource,
            ...options.luanBuiltinRemote,
          })
        : undefined;
    this.#onRemoteRefreshError = options.onLuanBuiltinRefreshError;
    this.#personalRepository = new NodePersonalProviderConfigRepository({
      filePath: options.personalFilePath,
      onRecovery: options.onPersonalConfigRecovery,
      onPollingError: options.onPersonalConfigPollingError,
      pollingIntervalMs: options.personalPollingIntervalMs,
      ...(options.importLegacy
        ? {
            importLegacy: async () => options.importLegacy!(await this.#luanBuiltinSource.read()),
          }
        : {}),
    });
    this.configService = new ProviderConfigService({
      luanBuiltinSource: this.#luanBuiltinSource,
      personalRepository: this.#personalRepository,
    });
  }

  resolveLuanBuiltinActiveFilePath(): Promise<string> {
    return this.#luanBuiltinSource instanceof NodeLuanBuiltinProviderConfigSource
      ? Promise.resolve(this.#luanBuiltinSource.activeFilePath)
      : this.#luanBuiltinSource.resolveActiveFilePath();
  }

  get personalRepository(): import("@luan/provider").PersonalProviderConfigRepository {
    return this.#personalRepository;
  }

  /** Environment 同一周期检查中恢复未对齐依赖，不被下载 TTL 或失败挡住。 */
  onDidCheckLuanBuiltin(listener: () => Promise<void>): () => void {
    this.#checkListeners.add(listener);
    return () => this.#checkListeners.delete(listener);
  }

  start(): Promise<void> {
    if (this.#disposed) throw new Error("NodeProviderConfigRuntime 已 dispose");
    if (this.#startPromise) return this.#startPromise;
    const startPromise = this.configService.read().then(() => {
      if (this.#disposed) return;
      void this.#checkBackground();
      // Managed Worker 无下载配置也无恢复 owner，不建立周期任务。
      if (
        this.#remoteSynchronizer ||
        this.#luanBuiltinSource instanceof EndpointScopedLuanBuiltinSource ||
        this.#checkListeners.size > 0
      ) {
        this.#checkTimer = setInterval(() => {
          void this.#checkBackground();
        }, 60_000);
        this.#checkTimer.unref?.();
      }
    });
    this.#startPromise = startPromise;
    void startPromise.catch(() => {
      if (this.#startPromise === startPromise) this.#startPromise = null;
    });
    return startPromise;
  }

  refreshLuanBuiltin(options?: { readonly force?: boolean }): Promise<LuanBuiltinRefreshResult> {
    if (this.#disposed) return Promise.resolve("disposed");
    if (this.#luanBuiltinSource instanceof EndpointScopedLuanBuiltinSource) {
      return this.#luanBuiltinSource.refresh(options);
    }
    return this.#remoteSynchronizer?.refresh(options) ?? Promise.resolve("skipped");
  }

  #checkBackground(): Promise<void> {
    if (this.#disposed) return Promise.resolve();
    if (this.#checkInFlight) return this.#checkInFlight;
    const check = Promise.allSettled([
      this.refreshLuanBuiltin(),
      ...[...this.#checkListeners].map((listener) => Promise.resolve().then(listener)),
    ])
      .then((results) => {
        if (this.#disposed) return;
        for (const result of results)
          if (result.status === "rejected") this.#onRemoteRefreshError?.(result.reason);
      })
      .finally(() => {
        if (this.#checkInFlight === check) this.#checkInFlight = null;
      });
    this.#checkInFlight = check;
    return check;
  }

  dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    if (this.#checkTimer) clearInterval(this.#checkTimer);
    this.#checkTimer = null;
    this.#checkListeners.clear();
    this.#remoteSynchronizer?.dispose();
    this.configService.dispose();
    this.#personalRepository.dispose();
    this.#luanBuiltinSource.dispose();
  }
}

export function createNodeProviderConfigRuntime(
  options: NodeProviderConfigRuntimeOptions,
): NodeProviderConfigRuntime {
  return new NodeProviderConfigRuntime(options);
}
